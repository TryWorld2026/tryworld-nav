#!/usr/bin/env node
/**
 * 全量外链健康巡检（只读，不改 data/）。
 *
 * 2026-12-01 的一次性脚本在 work/probe-all-links.mjs；这里把它变成可以每周
 * 在 GitHub Actions 里跑的正式工具。它只回答「现在每个官网链接是什么状态」，
 * **不自动隐藏入口、不自动判死** —— 死链处理需要人工确认，见
 * `scripts/apply-link-health.mjs` 与 docs/MAINTENANCE.md。
 *
 * 分类：
 *   ok            2xx/3xx 且最终主机与原始主机相同
 *   cross-host    最终跳到别的主机（可能是品牌迁移、短链、联盟）
 *   dead          404 / 410（连续两周才建议隐藏）
 *   parked        域名停放页（hugedomains / dan.com / afternic …）
 *   blocked       401/403/405/406/451（反爬，不判死）
 *   rate-limited  429（限流，不判死）
 *   server-error  5xx（不判死，重试一次）
 *   http-error    其它 4xx（记录，不判死）
 *   network       超时 / DNS / TLS / 连接失败（不判死）
 *
 * 用法：
 *   node scripts/check-links.mjs
 *   node scripts/check-links.mjs --limit 50
 *   node scripts/check-links.mjs --concurrency 8 --timeout 8000
 *   node scripts/check-links.mjs --out work/link-health.json
 *
 * 退出码默认 0（报告工具）。要让它作为门槛：
 *   node scripts/check-links.mjs --fail-on-dead 60
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
}
const LIMIT = Number(arg('limit', 0)) || 0;
const CONCURRENCY = Math.max(1, Number(arg('concurrency', 8)) || 8);
const TIMEOUT_MS = Math.max(1000, Number(arg('timeout', 8000)) || 8000);
const OUT = arg('out', join('work', 'link-health.json'));
const FAIL_ON_DEAD = Number(arg('fail-on-dead', 0)) || 0;

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const tools = JSON.parse(readFileSync(join(ROOT, 'data', 'tools.json'), 'utf8'));
const extras = JSON.parse(readFileSync(join(ROOT, 'data', 'tool-extras.json'), 'utf8'));

const jobs = tools
  .map((t) => ({
    slug: t.slug,
    name: t.name,
    url: extras[t.slug]?.external,
    status: extras[t.slug]?.status ?? 'active',
  }))
  .filter((x) => typeof x.url === 'string' && /^https?:\/\//i.test(x.url));

const limited = LIMIT > 0 ? jobs.slice(0, LIMIT) : jobs;

// 同一 URL 只请求一次：目录里有工具共用同一个官网（品牌站 / 多语言页），
// 去重能把 2250 次请求压到约 2100 次，也避免对同一站点连打。
const byUrl = new Map();
for (const job of limited) {
  const list = byUrl.get(job.url);
  if (list) list.push(job);
  else byUrl.set(job.url, [job]);
}
const unique = [...byUrl.entries()].map(([url, group]) => ({ url, group }));

const PARKED_HOST = /(hugedomains|sedoparking|dan\.com|afternic|parkingcrew|parklogic|bodis)/i;

function classify(res, originalUrl, error) {
  if (error) return { kind: 'network', error: String(error?.name ?? error).slice(0, 80) };
  const status = res.status;
  if (status === 404 || status === 410) return { kind: 'dead', status };
  if (status === 401 || status === 403 || status === 405 || status === 406 || status === 451) {
    return { kind: 'blocked', status };
  }
  if (status === 429) return { kind: 'rate-limited', status };
  if (status >= 500) return { kind: 'server-error', status };
  if (status >= 400) return { kind: 'http-error', status };
  let finalHost = '';
  try {
    finalHost = new URL(res.url).host.replace(/^www\./, '');
  } catch {
    return { kind: 'network', error: 'invalid-final-url' };
  }
  if (PARKED_HOST.test(finalHost)) return { kind: 'parked', status, finalHost };
  const origHost = new URL(originalUrl).host.replace(/^www\./, '');
  if (finalHost !== origHost) return { kind: 'cross-host', status, finalHost };
  return { kind: 'ok', status };
}

async function once(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: ctrl.signal,
      headers: {
        'user-agent': UA,
        accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
        'accept-language': 'zh-CN,zh;q=0.9,en;q=0.6',
      },
    });
    // 不下载正文；很多官网首页有几十 MB。
    res.body?.cancel?.();
    return { res };
  } finally {
    clearTimeout(timer);
  }
}

async function probe(url) {
  let lastError;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { res } = await once(url);
      const body = classify(res, url);
      if (body.kind === 'server-error' && attempt === 0) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
      return { ...body, finalUrl: res.url };
    } catch (err) {
      lastError = err;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 500));
    }
  }
  return classify(null, url, lastError);
}

const checked = [];
let cursor = 0;
const started = Date.now();
async function worker(id) {
  while (cursor < unique.length) {
    const i = cursor++;
    const { url } = unique[i];
    const result = await probe(url);
    checked[i] = { url, ...result };
    const done = checked.filter(Boolean).length;
    if (done % 100 === 0 || done === unique.length) {
      console.log(`  ${done}/${unique.length}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
    }
    // 对上游温柔一点：8 个并发每 150–300ms 一个请求，约 30–50 req/s 上限。
    await new Promise((r) => setTimeout(r, 150 + Math.floor(Math.random() * 150)));
  }
  void id;
}

await Promise.all(Array.from({ length: CONCURRENCY }, (_, i) => worker(i)));

const byOriginalUrl = new Map(checked.filter(Boolean).map((r) => [r.url, r]));
const results = limited.map((job) => {
  const r = byOriginalUrl.get(job.url) ?? { kind: 'network', error: 'not-checked', status: undefined };
  return {
    slug: job.slug,
    name: job.name,
    url: job.url,
    toolStatus: job.status,
    ...r,
  };
});

const summary = {};
for (const r of results) summary[r.kind] = (summary[r.kind] ?? 0) + 1;
const dead = results.filter((r) => r.kind === 'dead' || r.kind === 'parked');
const report = {
  checkedAt: new Date().toISOString(),
  scope: { tools: tools.length, urls: jobs.length, uniqueUrls: unique.length, limited: LIMIT || null },
  summary,
  dead,
  results,
};

const outPath = join(ROOT, OUT);
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');

console.log(`\nchecked ${results.length} tools / ${unique.length} unique URLs in ${((Date.now() - started) / 1000).toFixed(0)}s`);
console.log(JSON.stringify(summary, null, 2));
console.log(`dead/parked: ${dead.length}`);
for (const d of dead.slice(0, 30)) {
  console.log(`  ${d.slug}  ${d.status ?? '—'}  ${d.finalHost ?? d.url}`);
}
console.log(`\nwritten: ${OUT}`);

if (FAIL_ON_DEAD > 0 && dead.length > FAIL_ON_DEAD) {
  console.error(`::error::dead/parked ${dead.length} > --fail-on-dead ${FAIL_ON_DEAD}`);
  process.exit(1);
}
if (!existsSync(outPath)) process.exit(1);
