/**
 * Repository architecture guards.
 *
 * These replace prose in AGENTS.md that described rules the compiler, the
 * static export, or a test can check directly. If a rule can fail here, it does
 * not need to occupy an agent's context window.
 *
 *   node --test tests/architecture.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');
const APP = join(SRC, 'app');

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function rel(p) {
  return relative(ROOT, p).replaceAll('\\', '/');
}

function codeOnly(text) {
  // Strip block and line comments so examples in comments do not trip guards.
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

const SOURCE_FILES = walk(SRC).filter((p) => /\.(ts|tsx)$/.test(p));
const PAGE_FILES = walk(APP).filter((p) => /[\\/]page\.tsx$/.test(p));

test('client components never import server-only data modules', () => {
  const banned = new Set([
    'data.ts',
    'daily-data.ts',
    'tool-verdicts.ts',
    'card-server.ts',
    'compare-server.ts',
  ]);
  const offenders = [];
  for (const file of SOURCE_FILES) {
    const text = codeOnly(readFileSync(file, 'utf8'));
    if (!/^['"]use client['"]/m.test(text.slice(0, 400))) continue;
    for (const match of text.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      const spec = match[1];
      const target = spec.startsWith('@/')
        ? join(SRC, spec.slice(2))
        : spec.startsWith('.')
          ? resolve(dirname(file), spec)
          : '';
      const base = target.replace(/\\/g, '/').split('/').pop() ?? '';
      const normalized = base.replace(/\.(ts|tsx|js|mjs)$/, '');
      if (banned.has(base) || banned.has(`${normalized}.ts`)) {
        offenders.push(`${rel(file)} -> ${spec}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `客户端组件不能引用服务端取数模块：\n${offenders.join('\n')}`);
});

test('the pure modules tested by node --test stay import-free', () => {
  for (const file of ['search.ts', 'card-sort.ts', 'compare.ts', 'stack-share.ts']) {
    const text = codeOnly(readFileSync(join(SRC, 'lib', file), 'utf8'));
    assert.doesNotMatch(
      text,
      /^\s*(import|export\s+[^;]*\s+from)\s/m,
      `${file} 必须保持零 import（node 原生 TS 解析与 TSC 的扩展名规则冲突）`,
    );
  }
});

test('generated client data is part of the build id', () => {
  const config = readFileSync(join(ROOT, 'next.config.mjs'), 'utf8');
  for (const file of ['nav.json', 'search-index.json', 'verdict-index.json']) {
    assert.ok(config.includes(file), `contentBuildId() 的输入清单缺少 data/${file}`);
  }
});

test('every page has metadata, canonical, and a font group', () => {
  const offenders = [];
  for (const file of PAGE_FILES) {
    const text = readFileSync(file, 'utf8');
    if (!/export\s+(const\s+metadata|async\s+function\s+generateMetadata|function\s+generateMetadata)/.test(text)) {
      offenders.push(`${rel(file)}: no metadata export`);
    }
    if (!/canonical\(/.test(text)) {
      offenders.push(`${rel(file)}: no canonical()`);
    }
    if (!/data-font=/.test(text)) {
      offenders.push(`${rel(file)}: no data-font (page would download core instead of its group)`);
    }
  }
  assert.deepEqual(offenders, [], offenders.join('\n'));
});

test('static data-font values have a generated font group', () => {
  const css = readFileSync(join(APP, 'fonts.css'), 'utf8');
  const known = new Set([...css.matchAll(/data-font="([^"]+)"/g)].map((m) => m[1]));
  const offenders = [];
  for (const file of PAGE_FILES) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/data-font="([^"]+)"/g)) {
      if (match[1] !== 'core' && !known.has(match[1])) offenders.push(`${rel(file)}: ${match[1]}`);
    }
  }
  assert.deepEqual(offenders, [], `data-font 指向未生成的字体组（会退回 core）：\n${offenders.join('\n')}`);
});

test('font-ignore is reserved for live/AIHOT-derived regions', () => {
  const allowed = [
    'src/app/tools/[slug]/page.tsx',
    'src/app/free-tokens/page.tsx',
    'src/app/news/',
    'src/components/home-light.tsx',
    'src/components/news-live.tsx',
    'src/components/news-feed.tsx',
    'src/components/news-masthead.tsx',
    'src/components/free-tokens-view.tsx',
    'src/components/tool-news-panel.tsx',
    'src/types/jsx.d.ts',
  ];
  const offenders = [];
  for (const file of SOURCE_FILES) {
    if (!readFileSync(file, 'utf8').includes('<font-ignore')) continue;
    const relPath = rel(file);
    if (!allowed.some((a) => relPath === a || relPath.startsWith(a))) offenders.push(relPath);
  }
  assert.deepEqual(offenders, [], `font-ignore 只给动态区域用；静态内容应进字体组：\n${offenders.join('\n')}`);
});

test('page titles do not repeat the site name (layout template adds it once)', () => {
  const offenders = [];
  for (const file of PAGE_FILES) {
    if (rel(file) === 'src/app/page.tsx') continue; // home uses SITE.title
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/title:\s*['"`]([^'"`]+)['"`]/g)) {
      if (match[1].includes('试界 TryWorld') || match[1].includes('TryWorld')) {
        offenders.push(`${rel(file)}: ${match[1]}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `页面 title 不要再拼站点名：\n${offenders.join('\n')}`);
});

test('only the root layout renders a <main> landmark', () => {
  const offenders = [];
  for (const file of SOURCE_FILES) {
    if (rel(file) === 'src/app/layout.tsx') continue;
    if (/<main[\s>]/.test(readFileSync(file, 'utf8'))) offenders.push(rel(file));
  }
  assert.deepEqual(offenders, [], `页面组件只能写 <div>，<main> 只在根布局：\n${offenders.join('\n')}`);
});

test('every public static route is in the sitemap, and vice versa', () => {
  const sitemap = readFileSync(join(APP, 'sitemap.ts'), 'utf8');
  const routes = (sitemap.match(/STATIC_ROUTES\s*=\s*\[([\s\S]*?)\]/)?.[1] ?? '')
    .match(/'[^']+'/g)
    ?.map((s) => s.slice(1, -1)) ?? [];
  const excluded = new Set(['/favorites', '/stack', '/offline']); // query-state or no-index
  const pageRoutes = PAGE_FILES
    .filter((p) => !/[\\/]\[[^\]]+\][\\/]/.test(p)) // dynamic routes are generated separately
    .map((p) => {
      const d = relative(APP, dirname(p)).replaceAll('\\', '/');
      return d ? `/${d}` : '/';
    })
    .filter((r) => !excluded.has(r));
  const missing = pageRoutes.filter((r) => !routes.includes(r));
  const stale = routes.filter((r) => !pageRoutes.includes(r) && r !== '/');
  assert.deepEqual(missing, [], `新页面没有进 sitemap：${missing.join(', ')}`);
  assert.deepEqual(stale, [], `sitemap 里有不存在的页面：${stale.join(', ')}`);
});

test('dynamic app routes export generateStaticParams', () => {
  const offenders = [];
  for (const file of PAGE_FILES) {
    if (!/[\\/]\[[^\]]+\][\\/]/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    if (!/generateStaticParams/.test(text)) offenders.push(rel(file));
  }
  assert.deepEqual(offenders, [], `静态导出要求动态路由提供 generateStaticParams：${offenders.join(', ')}`);
});

test('pages do not opt out of static rendering', () => {
  const offenders = [];
  for (const file of [...PAGE_FILES, join(APP, 'layout.tsx')]) {
    const text = codeOnly(readFileSync(file, 'utf8'));
    if (/export\s+const\s+dynamic\s*=\s*['"](force-dynamic|error)['"]/.test(text)) {
      offenders.push(rel(file));
    }
    if (/\b(cookies|headers)\s*\(/.test(text) || /\bsearchParams\b/.test(text)) {
      offenders.push(rel(file));
    }
  }
  assert.deepEqual(offenders, [], `output: 'export' 下不能有请求期 API：${offenders.join(', ')}`);
});

test('the generated symbol map is consumed through the decoder, not as raw JSON', () => {
  const offenders = [];
  for (const file of SOURCE_FILES) {
    const text = readFileSync(file, 'utf8');
    if (!/search-index\.json/.test(text)) continue;
    if (/^\s*import\s+.*search-index\.json/m.test(text) && !/decodeSearchIndex/.test(text)) {
      offenders.push(rel(file));
    }
  }
  assert.deepEqual(offenders, [], `请通过 decodeSearchIndex() 读取搜索索引：${offenders.join(', ')}`);
});

test('deploy keeps RSC payloads so in-site navigation stays client-side', () => {
  const deploy = readFileSync(join(ROOT, 'scripts', 'deploy.ps1'), 'utf8');
  assert.ok(
    !/prune-out\.mjs\s+--lean/.test(deploy),
    '部署不能裁掉 RSC payload：没有 .txt 时点链接只能整页重载（线上实测 1.0–1.4 s）',
  );
});

test('only persistent navigation prefetches; card grids stay opt-out', () => {
  const header = codeOnly(readFileSync(join(SRC, 'components', 'header.tsx'), 'utf8'));
  const desktopStart = header.indexOf('aria-label="主导航"');
  const desktopEnd = header.indexOf('</nav>', desktopStart);
  assert.ok(desktopStart > 0 && desktopEnd > desktopStart, '找不到页眉导航块');
  const desktopNav = header.slice(desktopStart, desktopEnd);
  assert.ok(
    !desktopNav.includes('prefetch={false}'),
    '页眉主导航在每页视口内，应保留默认预取（切换 <100 ms）',
  );

  for (const file of ['tool-card.tsx', 'site-footer.tsx']) {
    const text = readFileSync(join(SRC, 'components', file), 'utf8');
    assert.ok(
      /prefetch={false}/.test(text),
      `${file} 一屏几十上百条链接，必须写 prefetch={false}，否则会成片预取 payload`,
    );
  }
});

test('the home marquee loads its screenshots after load, not before first paint', () => {
  const home = codeOnly(readFileSync(join(SRC, 'components', 'home-light.tsx'), 'utf8'));
  assert.ok(
    /data-wall-img=""/.test(home) && /loading="lazy"/.test(home),
    '跑马灯截图必须是 lazy + data-wall-img：eager 会生成 28 条 <link rel=preload>（约 600 KB）抢首屏带宽',
  );
  assert.ok(/<WallLoader \/>/.test(home), '缺少 WallLoader，lazy 截图永远不会被翻回 eager');
  assert.ok(
    existsSync(join(SRC, 'components', 'wall-loader.tsx')),
    '缺少 components/wall-loader.tsx',
  );
});

test('home marquee stays within its image budget and keeps a constant scroll speed', () => {
  const home = readFileSync(join(SRC, 'components', 'home-light.tsx'), 'utf8');
  const size = Number(home.match(/const WALL_SIZE = (\d+);/)?.[1]);
  assert.ok(size > 0, '找不到 WALL_SIZE');

  const css = readFileSync(join(APP, 'globals.css'), 'utf8');
  const seconds = Number(css.match(/wall-marquee (\d+)s linear/)?.[1]);
  assert.ok(seconds > 0, '找不到 wall-marquee 时长');

  // 每张 800w webp 平均 22.8 KB：28 张是 640 KB，手机首屏外最贵的一笔。
  assert.ok(size <= 16, `工具墙最多 16 张（当前 ${size}）：每张约 22.8 KB，会跟 RSC payload 抢带宽`);

  // 47s / 12 张 = 3.9s/张。改张数不改时长，滚动速度就会跟着变。
  const perImage = seconds / size;
  assert.ok(
    Math.abs(perImage - 3.9) < 0.2,
    `滚动速度变了：${seconds}s / ${size} 张 = ${perImage.toFixed(2)}s 每张，应为 3.9s`,
  );
});
