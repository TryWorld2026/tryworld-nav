#!/usr/bin/env node
/**
 * 把 `work/link-health.json` 的巡检结果写回 `data/tool-extras.json`。
 *
 * **默认 dry-run**，必须显式 `--apply` 才落盘。原因：死链处理是不可逆的
 * 用户可见变化（隐藏「访问官网」）。2026-12-01 的一次性脚本直接写回，
 * 这次把它改成可审阅的两步：
 *
 *   node scripts/apply-link-health.mjs                 # 只打印将要发生什么
 *   node scripts/apply-link-health.mjs --apply         # 写入 data/tool-extras.json
 *   node scripts/apply-link-health.mjs --apply --date 2026-12-01
 *
 * 规则（与 2026-12-01 的人工结论一致）：
 *   - dead / parked：`external` 移到 `externalOriginal`，清空入口；
 *     **不改 `status`** —— 404 不等于停运，停运要人工确认；
 *   - cross-host：只记录 `externalFinalUrl`，不动 `external`（可能是短链/联盟）；
 *   - blocked / rate-limited / server-error / network / http-error：
 *     只记录 `linkStatus` 与日期，不动入口；
 *   - 之前已经隐藏、这次恢复 200 的：不自动恢复，打印出来等人工确认。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? fallback : process.argv[i + 1];
}
const APPLY = process.argv.includes('--apply');
const HEALTH = arg('health', join('work', 'link-health.json'));
const DATE = arg('date', beijingDate());

function beijingDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

const healthPath = join(ROOT, HEALTH);
const health = JSON.parse(readFileSync(healthPath, 'utf8'));
const bySlug = new Map((health.results ?? []).map((r) => [r.slug, r]));

const extrasPath = join(ROOT, 'data', 'tool-extras.json');
const extras = JSON.parse(readFileSync(extrasPath, 'utf8'));

const counts = {
  checked: 0,
  hidden: 0,
  alreadyHidden: 0,
  restored: 0,
  crossHost: 0,
  recorded: 0,
  unknownSlug: 0,
};

for (const [slug, e] of Object.entries(extras)) {
  const r = bySlug.get(slug);
  if (!r) continue;
  counts.checked++;
  e.linkStatus = r.kind;
  e.linkCheckedAt = DATE;

  if (r.kind === 'cross-host' && r.finalUrl) {
    e.externalFinalUrl = r.finalUrl;
    counts.crossHost++;
  }

  if (r.kind === 'dead' || r.kind === 'parked') {
    if (e.external) {
      if (!e.externalOriginal) e.externalOriginal = e.external;
      e.external = '';
      counts.hidden++;
      if (!e.status || e.status === 'active') {
        e.changeSummary =
          '官网链接返回 404/410 或域名停放，暂时隐藏访问入口；工具是否停运待人工确认';
      }
    } else {
      counts.alreadyHidden++;
    }
  } else if (r.kind === 'ok' && !e.external && e.externalOriginal) {
    // 之前因为 404 被隐藏，这次恢复 200：不要自动恢复，列出来。
    counts.restored++;
    console.log(`  [恢复待确认] ${slug} ${e.externalOriginal}`);
  } else {
    counts.recorded++;
  }
}

console.log(`health: ${HEALTH}  checkedAt=${health.checkedAt ?? '—'}  applyDate=${DATE}`);
console.log(JSON.stringify(counts, null, 2));

if (!APPLY) {
  console.log('\nDRY RUN：没有写入。确认后加 --apply。');
  process.exit(0);
}

writeFileSync(extrasPath, JSON.stringify(extras, null, 2), 'utf8');
console.log(`\nwritten: data/tool-extras.json`);
