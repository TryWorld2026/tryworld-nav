/**
 * 校验 `data/verdicts.json` 里的判断数据。
 *
 * 这些是**事实性主张**（缺点、对比、起价），写错比不写更伤信任，所以进 CI：
 *   - slug 必须真的在目录里（否则那一页永远不显示，等于白写）；
 *   - slug 不能重复（JSON 数组不像对象字面量，重复不会自动覆盖）；
 *   - `bestFor` 至少 1 条、每条不超过 40 字（超过就不是「场景」而是段落）；
 *   - `notFor` 若存在，不许为空数组（空数组说明作者想占位，占位就会渲染出空标题）；
 *   - `diff` 不超过 80 字，且 `vs` 若给出必须是存在的 slug；
 *   - `price.checkedAt` 必须是 `YYYY-MM-DD`，且不能是未来日期（抄错年份很常见）；
 *   - `confidence` 只能是 editor / sourced。
 *
 *   node scripts/check-verdicts.mjs   有错 exit 1
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const tools = JSON.parse(readFileSync(join(ROOT, 'data', 'tools.json'), 'utf8'));
const slugs = new Set(tools.map((t) => t.slug));
const verdicts = JSON.parse(readFileSync(join(ROOT, 'data', 'verdicts.json'), 'utf8'));

if (!Array.isArray(verdicts)) {
  console.error('data/verdicts.json 必须是一个数组（每条一行）');
  process.exit(1);
}

const errors = [];
const warnings = [];
const today = new Date().toISOString().slice(0, 10);
const seen = new Set();

const checkText = (slug, field, value, max) => {
  if (typeof value !== 'string' || !value.trim()) {
    errors.push(`${slug}.${field} 必须是非空字符串`);
    return;
  }
  if (value.length > max) {
    errors.push(`${slug}.${field} 太长（${value.length} > ${max} 字）：${value.slice(0, 30)}…`);
  }
};

for (const row of verdicts) {
  if (!row || typeof row !== 'object') {
    errors.push('存在不是对象的条目');
    continue;
  }
  const { slug, ...v } = row;
  if (typeof slug !== 'string' || !slug.trim()) {
    errors.push('存在缺少 slug 的条目');
    continue;
  }
  if (seen.has(slug)) {
    errors.push(`${slug} 重复（data/verdicts.json 里每个 slug 只能出现一次）`);
    continue;
  }
  seen.add(slug);

  if (!slugs.has(slug)) {
    errors.push(`${slug} 不在 data/tools.json 里（这一页永远不会显示这条判断）`);
    continue;
  }

  if (!Array.isArray(v.bestFor) || v.bestFor.length === 0) {
    errors.push(`${slug}.bestFor 必须是至少 1 条的数组`);
  } else {
    if (v.bestFor.length > 4) warnings.push(`${slug}.bestFor 有 ${v.bestFor.length} 条（建议 ≤4）`);
    v.bestFor.forEach((s, i) => checkText(slug, `bestFor[${i}]`, s, 40));
  }

  if (v.notFor !== undefined) {
    if (!Array.isArray(v.notFor) || v.notFor.length === 0) {
      errors.push(`${slug}.notFor 若写了就必须至少 1 条（空数组会渲染出空标题）`);
    } else {
      if (v.notFor.length > 3) warnings.push(`${slug}.notFor 有 ${v.notFor.length} 条（建议 ≤3）`);
      v.notFor.forEach((s, i) => checkText(slug, `notFor[${i}]`, s, 40));
    }
  }

  if (v.diff !== undefined) checkText(slug, 'diff', v.diff, 80);

  if (v.vs !== undefined) {
    if (!slugs.has(v.vs)) errors.push(`${slug}.vs 指向不存在的工具：${v.vs}`);
    if (!v.diff) warnings.push(`${slug} 有 vs 但没有 diff，对比会没有上下文`);
  }

  if (v.price !== undefined) {
    const p = v.price;
    if (p.checkedAt === undefined) {
      errors.push(`${slug}.price.checkedAt 必填（价格没有核对日期等于没有价格）`);
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.checkedAt))) {
      errors.push(`${slug}.price.checkedAt 不是 YYYY-MM-DD：${p.checkedAt}`);
    } else if (String(p.checkedAt) > today) {
      errors.push(`${slug}.price.checkedAt 是未来日期：${p.checkedAt}（今天 ${today}）`);
    }
    if (p.from !== undefined && (typeof p.from !== 'number' || p.from < 0)) {
      errors.push(`${slug}.price.from 必须是非负数字`);
    }
    if (p.currency !== undefined && !['CNY', 'USD'].includes(p.currency)) {
      errors.push(`${slug}.price.currency 只能是 CNY / USD：${p.currency}`);
    }
    if (p.period !== undefined && !['月', '年', '次'].includes(p.period)) {
      errors.push(`${slug}.price.period 只能是 月 / 年 / 次：${p.period}`);
    }
    if (p.from === undefined && !p.freeTier) {
      warnings.push(`${slug}.price 既没有起价也没有免费额度描述，渲染出来只有一行日期`);
    }
  }

  if (!['editor', 'sourced'].includes(v.confidence)) {
    errors.push(`${slug}.confidence 只能是 editor / sourced：${v.confidence}`);
  }
}

const count = verdicts.length;
console.log(`verdicts：${count} 条 / 目录 ${slugs.size} 个工具（覆盖 ${((count / slugs.size) * 100).toFixed(1)}%）`);

if (warnings.length) {
  console.log('\n提醒：');
  for (const w of warnings) console.log('  · ' + w);
}

if (errors.length) {
  console.error('\n错误：');
  for (const e of errors) console.error('  ✗ ' + e);
  process.exit(1);
}

console.log('\n全部通过。');