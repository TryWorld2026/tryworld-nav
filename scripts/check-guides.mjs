/**
 * 校验 `src/app/guides/` 下的场景指南页面：
 *   1. 每个子目录的 `page.tsx` 都已登记在 `/guides` 索引页与 `sitemap.ts`；
 *   2. 文中引用的工具 slug（`picks` 与 `/tools/<slug>`）在 `data/tools.json` 中存在；
 *   3. 文中引用的对比链接 `/compare/<slug>` 在 `comparePairs()` 生成的清单中存在。
 *
 *   node scripts/check-guides.mjs   有错 exit 1
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { comparePairs } from '../src/lib/compare.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const tools = JSON.parse(readFileSync(join(ROOT, 'data', 'tools.json'), 'utf8'));
const verdictIndex = JSON.parse(readFileSync(join(ROOT, 'data', 'verdict-index.json'), 'utf8'));

const toolSlugs = new Set(tools.map((t) => t.slug));
const order = new Map(tools.map((t, i) => [t.slug, i]));
const categories = new Map(tools.map((t) => [t.slug, (t.categories ?? []).map((c) => c.slug)]));
const names = new Map(tools.map((t) => [t.slug, t.name]));
const validCompares = new Set(
  comparePairs(verdictIndex.items, { order, categories, names }).map((p) => p.slug),
);

const guidesDir = join(ROOT, 'src', 'app', 'guides');
const subdirs = readdirSync(guidesDir)
  .filter((name) => statSync(join(guidesDir, name)).isDirectory())
  .sort();

const indexSrc = readFileSync(join(guidesDir, 'page.tsx'), 'utf8');
const sitemapSrc = readFileSync(join(ROOT, 'src', 'app', 'sitemap.ts'), 'utf8');

const errors = [];
let checkedTools = 0;
let checkedCompares = 0;

for (const slug of subdirs) {
  const route = `/guides/${slug}`;
  if (!indexSrc.includes(`'${route}'`)) {
    errors.push(`${route}: 未登记在 src/app/guides/page.tsx`);
  }
  if (!sitemapSrc.includes(`'${route}'`)) {
    errors.push(`${route}: 未登记在 src/app/sitemap.ts`);
  }

  const pageFile = join(guidesDir, slug, 'page.tsx');
  const src = readFileSync(pageFile, 'utf8');

  // picks 元组 ['显示名', 'slug', '说明']
  for (const m of src.matchAll(/\[\s*'[^']+',\s*'([a-z0-9-]+)',/g)) {
    checkedTools += 1;
    if (!toolSlugs.has(m[1])) {
      errors.push(`${route}: picks 引用的工具 "${m[1]}" 不在 data/tools.json`);
    }
  }

  // 直接写出的 /tools/<slug> 链接
  for (const m of src.matchAll(/\/tools\/([a-z0-9-]+)/g)) {
    checkedTools += 1;
    if (!toolSlugs.has(m[1])) {
      errors.push(`${route}: /tools/${m[1]} 不在 data/tools.json`);
    }
  }

  // 对比页链接 /compare/<slug>
  for (const m of src.matchAll(/\/compare\/([a-z0-9-]+-vs-[a-z0-9-]+)/g)) {
    checkedCompares += 1;
    if (!validCompares.has(m[1])) {
      errors.push(`${route}: /compare/${m[1]} 未在对比页清单中生成`);
    }
  }
}

console.log(
  `guides：${subdirs.length} 篇，校验工具引用 ${checkedTools} 处、对比链接 ${checkedCompares} 处`,
);

if (errors.length > 0) {
  console.error(`\n发现 ${errors.length} 个错误：`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log('全部通过。');
