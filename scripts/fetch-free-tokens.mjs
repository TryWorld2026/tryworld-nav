#!/usr/bin/env node
/**
 * 抓 AIHOT 的 Token 羊毛（`https://aihot.news/free-tokens.md`）并解析成结构化 JSON。
 *
 * 为什么用 `.md` 而不是网页：AIHOT 的公开规则明确把网页留给读者，程序请走
 * 开放入口；`free-tokens.md` 就是它给出的机读版本（网页版 /free-tokens 对
 * 程序返回 403）。抓取时保留 source / canonical，页面只做整理与呈现。
 *
 * 输出：`data/free-tokens.json`
 *   { source, sourceUrl, sourceMd, updatedAt, total, groups: [{ key, label, items }] }
 *
 * 抓取失败时：已有数据就警告后放行（exit 0），没有才报错。
 */
import { existsSync } from 'node:fs';
import { writeAtomicSync } from './atomic-write.mjs';
// 与浏览器端实时同步共用同一份解析器；Node 直接加载 .ts（与 tests 里的做法一致）。
import { parseFreeTokens } from '../src/lib/free-tokens-parse.ts';

const SOURCE_MD = 'https://aihot.news/free-tokens.md';
const OUT = 'data/free-tokens.json';
const UA = 'aihot-api/2.0.0 aihot-actor/tryworld-nav';

function degrade(message) {
  if (existsSync(OUT)) {
    console.warn(`⚠ Token 羊毛抓取失败：${message}`);
    console.warn('  保留现有 data/free-tokens.json 继续构建');
    process.exit(0);
  }
  console.error(`✗ Token 羊毛抓取失败且没有历史数据：${message}`);
  process.exit(1);
}

try {
  const res = await fetch(SOURCE_MD, {
    headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip, br' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) degrade(`接口返回 ${res.status}`);
  const md = await res.text();
  const data = parseFreeTokens(md);
  if (data.groups.length === 0) degrade('解析后 0 组（Markdown 结构可能变了）');

  writeAtomicSync(OUT, `${JSON.stringify(data, null, 2)}\n`);
  console.log(
    `Token 羊毛：${data.total} 条 / ${data.groups.length} 组 · 更新于 ${data.updatedAt ?? '未知'}`,
  );
  for (const g of data.groups) console.log(`  ${g.label}: ${g.items.length}`);
} catch (err) {
  degrade(err?.message ?? String(err));
}
