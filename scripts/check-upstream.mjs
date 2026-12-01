#!/usr/bin/env node
/**
 * 上游（gongke.net）目录差异检测 —— 只读，不写 data/。
 *
 * 2026-12-01 做过一次全量同步（2,253 个工具、新增 172 个）。全量同步不能
 * 每周重来：下次上游只动几条，应该只审「新增 / 消失 / 最近改过」。
 *
 * 输入：https://gongke.net/sitemap.xml（2,253 个 /tools/<slug>）
 * 输出：work/upstream-diff.json
 *       work/upstream-lastmod.json（下次比较的基线；CI 用 actions/cache 保存）
 *
 * 用法：
 *   node scripts/check-upstream.mjs
 *   node scripts/check-upstream.mjs --days 14 --out work/upstream-diff.json
 *
 * 说明：sitemap 的 <lastmod> 只能说明页面最近改过，不能说明改了哪个字段。
 * 2026-12-01 首次运行时，源站所有 lastmod 都在 30 天内（2,253 条），
 * 「最近改过」没有区分度；所以这里存一份上次的 slug→lastmod 基线，
 * 下次只报 **lastmod 比基线新** 的条目。真正的字段变更仍需抓详情页
 * （work/gongke-crawl.mjs），这一步负责「新增 / 消失 / 最近更新」。
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITEMAP = 'https://gongke.net/sitemap.xml';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0 Safari/537.36';

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
}
const DAYS = Math.max(1, Number(arg('days', 30)) || 30);
const OUT = arg('out', join('work', 'upstream-diff.json'));
const BASELINE = arg('baseline', join('work', 'upstream-lastmod.json'));

const local = JSON.parse(readFileSync(join(ROOT, 'data', 'tools.json'), 'utf8'));
const localSlugs = new Set(local.map((t) => t.slug));

async function fetchSitemap() {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(SITEMAP, {
        headers: { 'user-agent': UA, accept: 'application/xml,text/xml,*/*' },
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      if (!xml.includes('<urlset')) throw new Error('not a sitemap');
      return xml;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw lastErr;
}

const xml = await fetchSitemap();
const entries = [];
for (const m of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
  const block = m[1];
  const loc = block.match(/<loc>(.*?)<\/loc>/)?.[1] ?? '';
  const slug = loc.match(/\/tools\/([^/]+)$/)?.[1];
  if (!slug) continue;
  const lastmod = block.match(/<lastmod>(.*?)<\/lastmod>/)?.[1] ?? null;
  entries.push({ slug, lastmod });
}

const originSlugs = new Set(entries.map((e) => e.slug));
const newOnOrigin = entries
  .filter((e) => !localSlugs.has(e.slug))
  .sort((a, b) => (b.lastmod ?? '').localeCompare(a.lastmod ?? ''));
const removedOnOrigin = [...localSlugs]
  .filter((s) => !originSlugs.has(s))
  .sort();

const now = Date.now();
const windowStart = now - DAYS * 86_400_000;
const parse = (s) => {
  const t = Date.parse(s ?? '');
  return Number.isNaN(t) ? 0 : t;
};
const recent = entries
  .filter((e) => parse(e.lastmod) >= windowStart)
  .sort((a, b) => parse(b.lastmod) - parse(a.lastmod));

const baselinePath = join(ROOT, BASELINE);
let baseline = null;
if (existsSync(baselinePath)) {
  try {
    const saved = JSON.parse(readFileSync(baselinePath, 'utf8'));
    baseline = saved.lastmod ?? saved;
  } catch {
    baseline = null;
  }
}
const changed = baseline
  ? entries
      .filter((e) => baseline[e.slug] && e.lastmod && e.lastmod > baseline[e.slug])
      .sort((a, b) => parse(b.lastmod) - parse(a.lastmod))
  : [];

const buckets = { today: 0, d7: 0, d30: 0, older: 0, noDate: 0 };
for (const e of entries) {
  const t = parse(e.lastmod);
  if (!t) buckets.noDate++;
  else if (t >= now - 86_400_000) buckets.today++;
  else if (t >= now - 7 * 86_400_000) buckets.d7++;
  else if (t >= now - 30 * 86_400_000) buckets.d30++;
  else buckets.older++;
}

const report = {
  checkedAt: new Date().toISOString(),
  source: SITEMAP,
  windowDays: DAYS,
  originTools: entries.length,
  localTools: local.length,
  overlap: entries.length - newOnOrigin.length,
  newOnOrigin: newOnOrigin.slice(0, 200),
  removedOnOrigin: removedOnOrigin.slice(0, 200),
  recentOrigin: recent.slice(0, 200),
  changedSinceBaseline: changed.slice(0, 200),
  baseline: { path: BASELINE, existed: Boolean(baseline), changed: changed.length },
  counts: {
    newOnOrigin: newOnOrigin.length,
    removedOnOrigin: removedOnOrigin.length,
    recentOrigin: recent.length,
    changedSinceBaseline: changed.length,
  },
  buckets,
};

const outPath = join(ROOT, OUT);
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');

// 基线只在抓取成功后写：下次比较的是「这次看到的 lastmod」。
const baselineData = {
  checkedAt: report.checkedAt,
  source: SITEMAP,
  lastmod: Object.fromEntries(entries.map((e) => [e.slug, e.lastmod])),
};
writeFileSync(baselinePath, JSON.stringify(baselineData, null, 2), 'utf8');

console.log(
  JSON.stringify(
    {
      originTools: report.originTools,
      localTools: report.localTools,
      overlap: report.overlap,
      ...report.counts,
      baseline: report.baseline,
      buckets,
    },
    null,
    2,
  ),
);
if (!baseline) console.log('\nfirst run: baseline written; next run will show changedSinceBaseline');
if (newOnOrigin.length) {
  console.log('\nnew on origin:');
  for (const e of newOnOrigin.slice(0, 15)) console.log(`  ${e.lastmod?.slice(0, 10) ?? '—'}  ${e.slug}`);
}
if (removedOnOrigin.length) {
  console.log('\nremoved on origin (本地仍有):');
  for (const s of removedOnOrigin.slice(0, 15)) console.log(`  ${s}`);
}
if (changed.length) {
  console.log('\nlastmod 比上次基线新:');
  for (const e of changed.slice(0, 15)) console.log(`  ${e.lastmod?.slice(0, 10) ?? '—'}  ${e.slug}`);
}
console.log(`\nwritten: ${OUT}`);
console.log(`baseline: ${BASELINE}`);
