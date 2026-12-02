/**
 * Census over `data/`, printed as one `KEY=VALUE` per line.
 *
 * Several source comments quote per-field coverage counts (pricing tones,
 * `info` / `platforms` presence, dead references in `more`/`related`/`latest`)
 * that were true of an earlier 1150-slug harvest. Re-running this script after
 * every re-harvest keeps those comments honest instead of letting them drift
 * again — the numbers are copied from its output by hand.
 *
 * Usage: node scripts/census.mjs
 */
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootArg = process.argv.indexOf('--root');
const root = rootArg >= 0
  ? resolve(process.argv[rootArg + 1])
  : dirname(dirname(fileURLToPath(import.meta.url)));

function readJson(name) {
  return JSON.parse(readFileSync(join(root, 'data', name), 'utf8'));
}

const tools = readJson('tools.json');
const extras = readJson('tool-extras.json');
const slugs = new Set(tools.map((t) => t.slug));
const keys = Object.keys(extras);

const inCatalog = keys.filter((k) => slugs.has(k));
const count = (pred) => keys.filter(pred).length;
const present = (key) => count((k) => {
  const v = extras[k][key];
  return Array.isArray(v) ? v.length > 0 : typeof v === 'string' && v.length > 0;
});

const tones = {};
for (const k of keys) {
  const label = extras[k].pricing || '(none)';
  tones[label] = (tones[label] || 0) + 1;
}

// `more` / `related` / `latest` are provenance-only snapshots of the origin's
// own widgets. The number that matters is how many of their slugs this catalog
// cannot resolve, because that is what makes adopting them verbatim unsafe.
const deadRefs = {};
for (const field of ['more', 'related', 'latest']) {
  let refs = 0;
  let dead = 0;
  for (const k of keys) {
    const list = extras[k][field];
    if (!Array.isArray(list)) continue;
    refs += list.length;
    dead += list.filter((s) => !slugs.has(s)).length;
  }
  deadRefs[field] = { refs, dead, pct: refs ? Number(((dead / refs) * 100).toFixed(2)) : 0 };
}

const proseChars = keys.reduce((sum, k) => {
  const p = extras[k].prose;
  return typeof p === 'string' ? sum + p.length : sum;
}, 0);

const verdictIndex = readJson('verdict-index.json');
const verdictCount = verdictIndex.count;
const verdictShare = ((verdictCount / tools.length) * 100).toFixed(1);
const docCountDrift = [];

for (const file of ['README.md', 'AGENTS.md', 'CLAUDE.md', 'docs/MAINTENANCE.md']) {
  const text = readFileSync(join(root, file), 'utf8');
  const check = (kind, pattern, expected) => {
    for (const match of text.matchAll(pattern)) {
      const found = Number(match[1].replaceAll(',', ''));
      if (found !== expected) docCountDrift.push({ file, kind, found, expected });
    }
  };
  if (file !== 'docs/MAINTENANCE.md') {
    check('tools', /(?<![\d,–-])(\d[\d,]*)\s*个\s*(?:AI\s*)?工具/g, tools.length);
    check('verdicts', /(?<![\d,–-])(\d[\d,]*)\s*条[^，。；\n]{0,8}判断/g, verdictCount);
  }
  check('verdicts', /有判断的\s*(\d[\d,]*)\s*条/g, verdictCount);
  for (const match of text.matchAll(/当前\s+(\d[\d,]*)\s*\/\s*(\d[\d,]*)/g)) {
    const foundVerdicts = Number(match[1].replaceAll(',', ''));
    const foundTools = Number(match[2].replaceAll(',', ''));
    if (foundVerdicts !== verdictCount) {
      docCountDrift.push({ file, kind: 'verdicts', found: foundVerdicts, expected: verdictCount });
    }
    if (foundTools !== tools.length) {
      docCountDrift.push({ file, kind: 'tools', found: foundTools, expected: tools.length });
    }
  }
  if (file === 'README.md') {
    const row = text.match(/\*\*(\d[\d,]*)\*\*\s*条（([\d.]+)%）/);
    if (!row || Number(row[1].replaceAll(',', '')) !== verdictCount || row[2] !== verdictShare) {
      docCountDrift.push({ file, kind: 'verdictShare', found: row?.[2], expected: verdictShare });
    }
  }
}

const out = {
  tools: tools.length,
  verdicts: verdictCount,
  extras: keys.length,
  extrasInCatalog: inCatalog.length,
  catalogMissingExtras: [...slugs].filter((s) => !extras[s]).length,
  prose: present('prose'),
  external: present('external'),
  updated: present('updated'),
  description: present('description'),
  info: present('info'),
  platforms: present('platforms'),
  noProseSlugs: keys.filter((k) => typeof extras[k].prose !== 'string').join(','),
  noDescriptionSlugs: keys.filter((k) => !extras[k].description).join(','),
  unknownPricingSlugs: keys.filter((k) => extras[k].pricing === '未知').join(','),
  pricingTones: Object.entries(tones)
    .sort((a, b) => b[1] - a[1])
    .map(([label, n]) => `${label} ${n}`)
    .join(', '),
  deadRefs,
  proseChars,
  extrasBytes: readFileSync(join(root, 'data', 'tool-extras.json')).length,
  docCountDrift,
};

for (const [k, v] of Object.entries(out)) {
  console.log(`${k}=${typeof v === 'object' ? JSON.stringify(v) : v}`);
}

if (docCountDrift.length) {
  console.error('文档计数与数据源不一致：');
  for (const drift of docCountDrift) {
    console.error(`${drift.file}: ${drift.kind} 写的是 ${drift.found}，应为 ${drift.expected}`);
  }
  process.exitCode = 1;
}
