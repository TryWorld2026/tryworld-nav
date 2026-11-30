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
import { existsSync, readFileSync } from 'node:fs';
import { writeAtomicSync } from './atomic-write.mjs';

const SOURCE_URL = 'https://aihot.news/free-tokens';
const SOURCE_MD = 'https://aihot.news/free-tokens.md';
const OUT = 'data/free-tokens.json';
const UA = 'aihot-api/2.0.0 aihot-actor/tryworld-nav';

const FIELD_KEYS = {
  提供方: 'provider',
  能领多少: 'amount',
  怎么领: 'how',
  能用在: 'usable',
  门槛: 'threshold',
  有效期: 'validity',
  截止: 'deadline',
  核实: 'verifiedRaw',
  去领: 'url',
};

function groupKey(label) {
  if (label.includes('每天')) return 'daily';
  if (label.includes('每周')) return 'weekly';
  if (label.includes('每月')) return 'monthly';
  return 'other';
}

function parse(md) {
  const lines = md.split(/\r?\n/);
  const updatedLine = lines.find((l) => /^-\s*更新[：:]/.test(l));
  const updatedAt = updatedLine
    ? updatedLine.replace(/^-\s*更新[：:]?\s*/, '').replace(/（北京时间）\s*$/, '').trim()
    : null;

  const groups = [];
  let group = null;
  let item = null;

  const flush = () => {
    if (group && item && item.title) group.items.push(item);
    item = null;
  };

  for (const raw of lines) {
    const line = raw.trim();

    const h2 = line.match(/^##\s+(.+?)（(\d+)\s*个）/);
    if (h2) {
      flush();
      const label = h2[1].trim();
      if (label.includes('回答提示')) {
        group = null;
        continue;
      }
      group = { key: groupKey(label), label, items: [] };
      groups.push(group);
      continue;
    }
    if (line.startsWith('## ')) {
      flush();
      group = null;
      continue;
    }

    const h3 = line.match(/^###\s+(.+)/);
    if (h3) {
      flush();
      if (group) item = { title: h3[1].trim() };
      continue;
    }

    const field = line.match(/^-\s+([^：:]{1,10})[：:]\s*(.*)$/);
    if (!field || !item) continue;
    const key = FIELD_KEYS[field[1].trim()];
    if (!key) continue;
    item[key] = field[2].trim();
  }
  flush();

  const cleanGroups = groups
    .map((g) => ({
      ...g,
      items: g.items.map((it) => {
        const verifiedAt = (it.verifiedRaw ?? '').match(/\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?/)?.[0] ?? null;
        const { verifiedRaw, ...rest } = it;
        return {
          ...rest,
          provider: rest.provider ?? '',
          amount: rest.amount ?? '',
          how: rest.how ?? '',
          usable: rest.usable ?? '',
          threshold: rest.threshold ?? '',
          validity: rest.validity ?? '',
          deadline: rest.deadline ?? null,
          verifiedAt,
          url: rest.url ?? null,
        };
      }),
    }))
    .filter((g) => g.items.length > 0);

  return {
    source: 'AIHOT',
    sourceUrl: SOURCE_URL,
    sourceMd: SOURCE_MD,
    updatedAt,
    total: cleanGroups.reduce((n, g) => n + g.items.length, 0),
    groups: cleanGroups,
  };
}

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
  const data = parse(md);
  if (data.groups.length === 0) degrade('解析后 0 组（Markdown 结构可能变了）');

  writeAtomicSync(OUT, `${JSON.stringify(data, null, 2)}\n`);
  console.log(
    `Token 羊毛：${data.total} 条 / ${data.groups.length} 组 · 更新于 ${data.updatedAt ?? '未知'}`,
  );
  for (const g of data.groups) console.log(`  ${g.label}: ${g.items.length}`);
} catch (err) {
  degrade(err?.message ?? String(err));
}
