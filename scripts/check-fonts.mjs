#!/usr/bin/env node
/**
 * 字体覆盖校验（CI 在 next build 之后运行，不需要 Python）。
 *
 * 读 data/font-unicode-ranges.json（生成脚本写出的每组精确 unicode-range），
 * 逐页检查 out/**\/*.html 的可见文字：
 *   - 带 data-font 的页面，文字必须在自己的组字体里（不回退 core，避免第二个
 *     字体请求）；
 *   - 没有 data-font 的页面（404/500）才用 core；
 *   - `<font-ignore>` 里的动态/实时区域不参与检查（生成与检查共用同一个
 *     extractText()），它们本来就会回退到系统 CJK；
 *   - 源字体本身没有的字符（emoji 等）在 unsupported 清单里，也交给系统字体。
 *
 * 静态字符覆盖不到时 exit 1。这不是因为会出豆腐块——浏览器会回退到系统 CJK——
 * 而是因为页面字体与 Noto Sans SC 不一致；重跑两遍构建即可把新字纳入。
 */
import fs from 'node:fs';
import path from 'node:path';
import { expandRanges, textCodepoints, walkHtml } from './font-groups-lib.mjs';

const OUT_DIR = process.argv[2] ?? 'out';
const COVERAGE_FILE = 'data/font-unicode-ranges.json';
const CSS_FILE = 'src/app/fonts.css';
const FONT_DIR = 'public/fonts';

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

if (!fs.existsSync(OUT_DIR)) fail(`缺少 ${OUT_DIR}/，先运行 npx next build`);
if (!fs.existsSync(COVERAGE_FILE)) fail(`缺少 ${COVERAGE_FILE}，先运行 node scripts/generate-font-groups.mjs`);

const coverage = JSON.parse(fs.readFileSync(COVERAGE_FILE, 'utf8'));
const groupSets = new Map(
  Object.entries(coverage.groups ?? {}).map(([group, ranges]) => [group, expandRanges(ranges)]),
);
const unsupported = new Set(
  (coverage.unsupported ?? []).map((value) => {
    const match = /^U\+([0-9A-F]+)$/.exec(value);
    if (!match) throw new Error(`非法 unsupported 条目：${value}`);
    return parseInt(match[1], 16);
  }),
);
const coreSet = groupSets.get('core');
if (!coreSet) fail('覆盖清单里没有 core 组');

const css = fs.readFileSync(CSS_FILE, 'utf8');
const layout = fs.readFileSync('src/app/layout.tsx', 'utf8');
const globals = fs.readFileSync('src/app/globals.css', 'utf8');
if (!/import\s+['"]\.\/fonts\.css['"]/.test(layout)) {
  fail("src/app/layout.tsx 没有 import './fonts.css'，字体组不会被页面加载");
}
if (!/font-ignore\s*\{\s*display:\s*contents;?\s*\}/.test(globals)) {
  fail('globals.css 缺少 `font-ignore { display: contents; }`（动态区域会产生空盒子）');
}
// 注释里也写了 selector 示例，解析前先剥掉，否则会把示例当成真规则。
const cssRules = css.replace(/\/\*[\s\S]*?\*\//g, '');
const faceFiles = new Map();
for (const match of cssRules.matchAll(
  /@font-face\s*\{[^}]*font-family: 'Noto Sans SC ([^']+)';[^}]*src: url\(\/fonts\/([^)]+)\)/g,
)) {
  faceFiles.set(match[1], match[2]);
}
const faces = new Set(faceFiles.keys());
const mappings = new Set(
  [...cssRules.matchAll(/body:has\(\[data-font="([^"]+)"\]\)/g)].map((match) => match[1]),
);
if (!/body\s*\{[^}]*--font-sans:\s*'Noto Sans SC core'/.test(cssRules)) {
  fail('fonts.css 缺少 core 兜底的 body --font-sans 规则');
}
if (mappings.size !== groupSets.size - 1 || mappings.has('core')) {
  fail(
    `fonts.css 的 data-font 映射数不对：${mappings.size} 条，应为 ${groupSets.size - 1} 条（不含 core）`,
  );
}

for (const group of groupSets.keys()) {
  if (group !== 'core' && !mappings.has(group)) fail(`fonts.css 缺少 data-font="${group}" 的映射`);
  if (!faces.has(group)) fail(`fonts.css 缺少 ${group} 组的 @font-face`);
  const file = coverage.files?.[group];
  if (!file) fail(`覆盖清单缺少 ${group} 组的字体文件名`);
  if (faceFiles.get(group) !== file) {
    fail(`fonts.css 的 ${group} 组指向 ${faceFiles.get(group)}，清单是 ${file}（忘跑 fonts:generate？）`);
  }
  const fontFile = path.join(FONT_DIR, file);
  if (!fs.existsSync(fontFile)) fail(`缺少字体文件 ${fontFile}`);
  if (fs.statSync(fontFile).size < 1024) fail(`字体文件过小：${fontFile}`);
}
for (const group of mappings) {
  if (!groupSets.has(group)) fail(`fonts.css 映射了未知字体组：${group}`);
}

const pages = [...walkHtml(OUT_DIR)];
const pageCounts = new Map();
const missingByChar = new Map();
let checkedChars = 0;
let scanned = 0;
let nextPage = 0;
const scanConcurrency = 16;

async function checkWorker() {
  while (true) {
    const index = nextPage++;
    if (index >= pages.length) return;
    const file = pages[index];
    const html = await fs.promises.readFile(file, 'utf8');
    const matches = [...html.matchAll(/data-font="([^"]+)"/g)];
    const names = new Set(matches.map((match) => match[1]));
    if (names.size > 1) fail(`${file} 有多个不同的 data-font：${[...names].join(', ')}`);
    const group = [...names][0] ?? 'core';
    const groupSet = groupSets.get(group);
    if (!groupSet) fail(`${file} 使用了未定义的字体组：${group}`);

    pageCounts.set(group, (pageCounts.get(group) ?? 0) + 1);
    const points = textCodepoints(html);
    for (const cp of points) {
      checkedChars++;
      if (groupSet.has(cp) || unsupported.has(cp)) continue;
      let entry = missingByChar.get(cp);
      if (!entry) missingByChar.set(cp, (entry = { pages: [] }));
      if (entry.pages.length < 3) entry.pages.push(file);
    }
    scanned++;
    if (scanned % 400 === 0) console.log(`  已检查 ${scanned}/${pages.length} 页…`);
  }
}
await Promise.all(Array.from({ length: scanConcurrency }, () => checkWorker()));

if (missingByChar.size > 0) {
  console.error(`\n以下字符不在页面组字体或 unsupported 清单里（会回退到系统 CJK，不是豆腐块）：`);
  for (const [cp, entry] of [...missingByChar.entries()].sort((a, b) => a[0] - b[0])) {
    console.error(`  U+${cp.toString(16).toUpperCase()} ${String.fromCodePoint(cp)}  ${entry.pages.join(', ')}`);
  }
  fail(
    `${missingByChar.size} 个静态字符未被组字体覆盖，页面字体将与 Noto Sans SC 不一致` +
      `（共检查 ${pages.length} 页、${checkedChars} 字次）。重新生成：` +
      `npx next build && npm run fonts:generate && npx next build`,
  );
}

const usedGroups = [...pageCounts.entries()].sort((a, b) => b[1] - a[1]);
console.log(`✓ 字体覆盖通过：${pages.length} 页 / ${usedGroups.length} 个组 / ${checkedChars} 字次`);
for (const [group, count] of usedGroups) {
  console.log(`  ${group.padEnd(24)} ${String(count).padStart(4)} 页`);
}
console.log(`  core 兜底范围 ${coreSet.size} 字；系统字体回退 ${unsupported.size} 字`);
