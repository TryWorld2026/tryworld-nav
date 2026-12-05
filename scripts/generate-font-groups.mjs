#!/usr/bin/env node
/**
 * 按页面字体组生成 Noto Sans SC 子集（两遍构建的第二遍之前运行）。
 *
 * 用法：
 *   1. npx next build                     // 第一遍：页面已带 data-font，但仍是旧字体
 *   2. node scripts/generate-font-groups.mjs
 *   3. npx next build                     // 第二遍：字体与 fonts.css 生效
 *
 * 为什么不是全局频率分档：一次实验把全站字符按频率切成 4 档，结果每页都
 * 命中 4 档（一个生僻字就会触发一整档），工具页从 663 KiB 涨到 835 KiB。
 * 这里按「页面模板 + 主分类」分组：一个组一个 woff2，页面只下载自己那组。
 *
 * 本脚本需要 Python + fontTools；只有重新生成字体时需要。普通
 * `npm run build` 不调用它，仓库里直接提交生成好的 woff2 与 fonts.css。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import os from 'node:os';
import { rangesOf, textCodepoints, walkHtml } from './font-groups-lib.mjs';

const OUT_DIR = 'out';
const FONT_DIR = 'public/fonts';
const WORK_DIR = 'work/font-groups';
const SOURCE_FONT = process.env.FONT_SOURCE ?? 'work/fonts/NotoSansSC-VF.ttf';
const COVERAGE_FILE = 'data/font-unicode-ranges.json';
const CSS_FILE = 'src/app/fonts.css';
const FAMILY_PREFIX = 'Noto Sans SC';
const FALLBACK_STACK = "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif";

/** 每个组都带上的公共 UI 字符：CSS 伪元素、客户端按钮、标点。 */
const UI_CHARS =
  ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~' +
  '，。！？：；、（）【】《》“”‘’—…·「」『』〈〉〔〕％＋－×÷＝≤≥≠→←↑↓↔↗↙↖↘¥$€£©®™°±' +
  '　';

function sourceCmap(file) {
  const script =
    'import json,sys\n' +
    'from fontTools.ttLib import TTFont\n' +
    'f=TTFont(sys.argv[1])\n' +
    'print(json.dumps(sorted(f.getBestCmap().keys())))\n';
  const raw = execFileSync('python', ['-c', script, file], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return new Set(JSON.parse(raw));
}

function subsetOne(source, textFile, outputFile) {
  return new Promise((resolve, reject) => {
    const args = [
      '-m', 'fontTools.subset', source,
      `--text-file=${textFile}`,
      `--output-file=${outputFile}`,
      '--flavor=woff2',
      '--layout-features=*',
      '--symbol-cmap',
      '--legacy-cmap',
      '--notdef-outline',
      '--recommended-glyphs',
      '--name-IDs=*',
      '--name-languages=*',
      '--no-ignore-missing-unicodes',
    ];
    const child = spawn('python', args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let stderr = '';
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`pyftsubset failed (${outputFile}):\n${stderr}`));
    });
  });
}

async function runPool(tasks, concurrency) {
  const queue = [...tasks];
  const workers = Array.from({ length: concurrency }, async () => {
    while (queue.length > 0) {
      const task = queue.shift();
      if (task) await task();
    }
  });
  await Promise.all(workers);
}

async function main() {
  if (!fs.existsSync(SOURCE_FONT)) {
    throw new Error(
      `缺少源字体 ${SOURCE_FONT}。可从 https://raw.githubusercontent.com/googlefonts/noto-cjk/main/Sans/Variable/TTF/Subset/NotoSansSC-VF.ttf 下载。`,
    );
  }
  if (!fs.existsSync(OUT_DIR)) {
    throw new Error('缺少 out/。先生成一次页面：npx next build');
  }

  const pages = [...walkHtml(OUT_DIR)];
  const groups = new Map();
  let scanned = 0;
  const scanStarted = Date.now();
  for (const file of pages) {
    const html = fs.readFileSync(file, 'utf8');
    const matches = [...html.matchAll(/data-font="([^"]+)"/g)];
    const names = new Set(matches.map((m) => m[1]));
    if (names.size > 1) throw new Error(`${file} 有多个不同的 data-font：${[...names].join(', ')}`);
    const group = [...names][0] ?? 'core';
    let set = groups.get(group);
    if (!set) groups.set(group, (set = new Set()));
    for (const cp of textCodepoints(html)) set.add(cp);
    scanned++;
    if (scanned % 400 === 0) {
      console.log(`  已扫描 ${scanned}/${pages.length} 页（${((Date.now() - scanStarted) / 1000).toFixed(1)}s）`);
    }
  }
  console.log(`扫描完成：${pages.length} 页，${groups.size} 个字体组，${((Date.now() - scanStarted) / 1000).toFixed(1)}s`);

  const cmap = sourceCmap(SOURCE_FONT);
  const uiPoints = [...UI_CHARS].map((ch) => ch.codePointAt(0));
  const unsupported = new Set();
  const supportedGroups = new Map();

  for (const [group, set] of groups) {
    for (const cp of uiPoints) set.add(cp);
    const supported = new Set();
    for (const cp of set) {
      if (cmap.has(cp)) supported.add(cp);
      else unsupported.add(cp);
    }
    supportedGroups.set(group, supported);
  }
  // core 始终存在：没有 data-font 的页面（404/500）兜底。
  if (!supportedGroups.has('core')) {
    const core = new Set(uiPoints.filter((cp) => cmap.has(cp)));
    supportedGroups.set('core', core);
  }

  fs.rmSync(WORK_DIR, { recursive: true, force: true });
  fs.mkdirSync(WORK_DIR, { recursive: true });
  fs.mkdirSync(FONT_DIR, { recursive: true });

  const order = [...supportedGroups.keys()].sort((a, b) => {
    if (a === 'core') return -1;
    if (b === 'core') return 1;
    return a.localeCompare(b);
  });

  const tasks = [];
  const report = {};
  for (const group of order) {
    const chars = supportedGroups.get(group);
    const textFile = path.join(WORK_DIR, `${group}.txt`);
    fs.writeFileSync(
      textFile,
      [...chars]
        .sort((a, b) => a - b)
        .map((cp) => String.fromCodePoint(cp))
        .join(''),
      'utf8',
    );
    const outputFile = path.join(WORK_DIR, `${group}.woff2`);
    tasks.push(async () => {
      await subsetOne(SOURCE_FONT, textFile, outputFile);
      const bytes = fs.readFileSync(outputFile);
      const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 10);
      const file = `noto-sans-sc-${group}-${hash}.woff2`;
      fs.writeFileSync(path.join(FONT_DIR, file), bytes);
      report[group] = {
        chars: chars.size,
        ranges: rangesOf(chars),
        bytes: bytes.length,
        file,
      };
    });
  }

  const concurrency = Math.min(4, Math.max(1, os.cpus().length));
  console.log(`字体组 ${order.length} 个，页面 ${pages.length} 张，开始子集化（并发 ${concurrency}）…`);
  await runPool(tasks, concurrency);

  for (const group of order) {
    console.log(
      `  ${group.padEnd(24)} ${String(report[group].chars).padStart(5)} 字  ${String(
        Math.round(report[group].bytes / 1024),
      ).padStart(5)} KiB  ${report[group].ranges.length} ranges`,
    );
  }

  const coverage = {
    note:
      '由 scripts/generate-font-groups.mjs 从 out/ 的 data-font 与可见文字生成。' +
      '<font-ignore> 标记的动态/实时区域不参与子集。分组字体按页面加载；这里是每组精确的 ' +
      'unicode-range（CSS 不再重复，避免把数百 KiB 的范围写进首屏阻塞的 fonts.css）。' +
      '组字体缺字时直接落系统字体，不再回退 core（否则客户端实时文字会拉第二个字体）。' +
      'unsupported 是源字体本身没有的字符。',
    unsupported: [...unsupported].sort((a, b) => a - b).map((cp) => `U+${cp.toString(16).toUpperCase()}`),
    files: Object.fromEntries(order.map((group) => [group, report[group].file])),
    groups: Object.fromEntries(order.map((group) => [group, report[group].ranges])),
  };

  const face = (group) => `@font-face {
  font-family: '${FAMILY_PREFIX} ${group}';
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url(/fonts/${report[group].file}) format('woff2');
}`;

  const lines = [
    '/*',
    ' * 由 scripts/generate-font-groups.mjs 生成，不要手改。',
    ' *',
    ' * 一个页面只加载一个字体组：body:has([data-font="…"]) 把整页（含页眉页脚）',
    ' * 的 --font-sans 换成该组的独立 family，因此不会同时下载 core + 组字体。',
    ' * 组字体缺字时直接落到系统字体（PingFang / 微软雅黑），不再拉 core —— 客户端',
    ' * 实时写入的资讯文字无法预先子集化，回退 core 会变成第二个字体请求。',
    ' * core 只给没有 data-font 的页面（404/500）使用。',
    ' *',
    ' * <font-ignore> 标记的动态/实时区域不参与子集：资讯流、首页资讯、工具相关资讯、',
    ' * Token 羊毛、日报/周报/月报/热点，以及各索引里由 AIHOT 数据生成的预览块。',
    ' * news-index 组只覆盖资讯频道页的静态频道壳（报头、筛选说明、页脚）；SSR 首屏',
    ' * 资讯卡与「加载更多」/实时同步条目都走系统 CJK 回退，因此每日抓取新字不会',
    ' * 把 fonts:check 变成 CI 红灯。',
    ' *',
    ' * 旧的 101 个 Unicode-block 切片已删除；曾经的 4 档全局频率实验会让每页都',
    ' * 下载全部 4 档（835 KiB），不要退回那种做法。',
    ' *',
    ' * 精确的每组 unicode-range 在 data/font-unicode-ranges.json，供 check-fonts',
    ' * 做覆盖校验；不写进这里是为了避免 fonts.css 变成数百 KiB 的阻塞样式。',
    ' */',
    '',
  ];
  for (const group of order) lines.push(face(group), '');
  lines.push(`body {
  --font-sans: '${FAMILY_PREFIX} core', ${FALLBACK_STACK};
  font-family: var(--font-sans);
}`);
  for (const group of order) {
    if (group === 'core') continue;
    lines.push(`body:has([data-font="${group}"]) {
  --font-sans: '${FAMILY_PREFIX} ${group}', ${FALLBACK_STACK};
  font-family: var(--font-sans);
}`);
  }

  // 先写临时文件再 rename：CSS 是「切换开关」，它最后落盘。这样中途崩溃时
  // 旧 CSS 仍指向仍然存在的旧字体，不会留下 CSS → 已删除字体的半成品。
  const suffix = `.tmp-${process.pid}`;
  const coverageTmp = `${COVERAGE_FILE}${suffix}`;
  const cssTmp = `${CSS_FILE}${suffix}`;
  fs.writeFileSync(coverageTmp, `${JSON.stringify(coverage, null, 2)}\n`, 'utf8');
  fs.writeFileSync(cssTmp, `${lines.join('\n')}\n`, 'utf8');
  fs.renameSync(coverageTmp, COVERAGE_FILE);
  fs.renameSync(cssTmp, CSS_FILE);

  // 清理旧分组字体必须放在 CSS/清单落盘之后：即使删到一半崩溃，线上的 CSS
  // 也只会引用已经存在的新文件；旧文件最多多留一会儿。
  const currentFiles = new Set(order.map((group) => report[group].file));
  for (const name of fs.readdirSync(FONT_DIR)) {
    if (/^noto-sans-sc-.*\.woff2$/.test(name) && !currentFiles.has(name)) {
      fs.unlinkSync(path.join(FONT_DIR, name));
    }
  }

  const total = Object.values(report).reduce((sum, item) => sum + item.bytes, 0);
  console.log(`\nfonts.css：${(fs.statSync(CSS_FILE).size / 1024).toFixed(1)} KiB`);
  console.log(`woff2 合计：${(total / 1024 / 1024).toFixed(2)} MiB / ${order.length} 个文件`);
  console.log(`覆盖清单：${COVERAGE_FILE}`);
  console.log(`不支持字符：${unsupported.size} 个（系统字体回退）`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
