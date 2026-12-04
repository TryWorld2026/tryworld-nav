import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/app/globals.css', 'utf8');
const tw = readFileSync('tailwind.config.ts', 'utf8');
const layout = readFileSync('src/app/layout.tsx', 'utf8');
const header = readFileSync('src/components/header.tsx', 'utf8');

/**
 * 浅色极简主题的设计系统守卫（2026-11-30）。
 *
 * 上一版（2026-11-28 深色能量风）的断言在换肤后已全部失效，这里按当前的
 * token 与组件重写。守的是「换肤之后不该再回来的东西」：深色画布、旧侧栏、
 * 分类下拉、橙色实心小按钮。
 */

test('浅色主题 token 已落地', () => {
  for (const line of [
    '--background: 0 0% 100%;',
    '--foreground: 0 0% 4%;',
    '--card: 0 0% 100%;',
    '--muted: 60 5% 97%;',
    '--muted-foreground: 240 2% 42%;',
    '--accent: 162 63% 29%;',
    '--border: 60 5% 90%;',
    '--ring: 15 74% 42%;',
  ]) {
    assert.ok(css.includes(line), `缺少 ${line}`);
  }
  assert.doesNotMatch(css, /--background:\s*163 14% 10%;/);
  assert.doesNotMatch(css, /--card:\s*168 16% 13%;/);
});

test('gongke 文字色在浅底上可读', () => {
  assert.ok(css.includes('.text-gongke-muted { color: #6b6b70; }'));
  assert.ok(css.includes('.text-gongke-paper { color: #0b0b0c; }'));
  assert.ok(css.includes('.text-gongke-accent { color: #b8401c; }'));
  assert.ok(css.includes('.text-gongke-orange { color: #b8401c; }'));
  assert.match(tw, /orange:\s*'#F2693C'/);
  assert.match(tw, /research:\s*'#1C7A5E'/);
});

test('长正文按浅底规范覆盖链接、引用与代码', () => {
  assert.match(css, /:is\(\.tool-details, \.article-content\) a \{[^}]*color:\s*#b8401c;/s);
  assert.match(css, /blockquote \{[^}]*border-inline-start-color:\s*#f2693c;/s);
  assert.match(css, /code \{[^}]*background-color:\s*rgba\(242, 105, 60, 0\.08\);/s);
  assert.match(css, /figcaption \{[^}]*color:\s*#6b6b70;/s);
});

test('布局只保留页眉、主内容、页脚；不再挂侧栏与 Tab 栏', () => {
  assert.match(layout, /themeColor:\s*'#FFFFFF'/);
  assert.match(layout, /statusBarStyle:\s*'default'/);
  assert.doesNotMatch(layout, /SiteSidebar|MobileTabBar|ThemeBoundary/);
  assert.doesNotMatch(layout, /data-theme=|<script/);
  assert.match(layout, /<main id="main-content"/);
});

test('页眉六个一级入口，不再有分类下拉触发点', () => {
  for (const href of ['/tools', '/categories', '/decide', '/news', '/free-tokens', '/community']) {
    assert.ok(header.includes(`href="${href}"`) || header.includes(`'${href}'`), `页眉缺少 ${href}`);
  }
  assert.doesNotMatch(header, /tools-nav-trigger/);
  assert.doesNotMatch(header, /工具菜单/);
  assert.match(header, /aria-label="我的收藏"/);
  assert.match(header, /aria-label="打开导航菜单"/);
});

test('工具目录使用行式索引与顶部筛选下拉', () => {
  const tools = readFileSync('src/components/tools-explorer.tsx', 'utf8');
  assert.match(tools, /ToolRow/);
  assert.match(tools, /FilterMenus/);
  assert.doesNotMatch(tools, /FacetRail/);
  assert.doesNotMatch(tools, /TOOL_GRID/);
  const row = readFileSync('src/components/tool-row.tsx', 'utf8');
  assert.match(row, /export function ToolRow/);
  assert.match(row, /border-b border-border/);
});

test('图标、manifest 与离线兜底页使用浅色画布', () => {
  const icon = readFileSync('src/app/icon.svg', 'utf8');
  const publicIcon = readFileSync('public/assets/site/icon.svg', 'utf8');
  assert.equal(publicIcon, icon);
  assert.match(icon, /fill="#FFFFFF"/);
  assert.match(icon, /<image[^>]+href="data:image\/png;base64,/);
  assert.doesNotMatch(icon, /#161D1B|#F2EEE6/);

  for (const file of ['logo.png', 'logo-64.png', 'favicon-32.png', 'apple-touch-icon.png']) {
    const png = readFileSync(`public/assets/site/${file}`);
    assert.equal(png.subarray(1, 4).toString('ascii'), 'PNG', `${file} 不是 PNG`);
  }

  const sw = readFileSync('scripts/generate-sw.mjs', 'utf8');
  assert.match(sw, /background:#FFFFFF/);
  assert.match(sw, /color:#0B0B0C/);
  assert.match(sw, /background:#0B0B0C;color:#FFFFFF/);

  const manifest = readFileSync('src/app/manifest.ts', 'utf8');
  assert.match(manifest, /background_color:\s*'#FFFFFF'/);
  assert.match(manifest, /theme_color:\s*'#FFFFFF'/);

  const og = readFileSync('public/assets/site/og.png');
  assert.equal(og.subarray(1, 4).toString('ascii'), 'PNG');
  assert.equal(og.readUInt32BE(16), 1200);
  assert.equal(og.readUInt32BE(20), 630);
});

test('首页用行式索引而不是卡片墙，编辑判断在首屏之后', () => {
  const home = readFileSync('src/components/home-light.tsx', 'utf8');
  assert.match(home, /HomePicks/);
  assert.match(home, /HomeStatement/);
  assert.match(home, /HomeScenes/);
  assert.match(home, /HomeIndex/);
  assert.doesNotMatch(home, /ToolMiniCard/);
  assert.match(home, /不适合谁/);
  assert.match(home, /href="\/guides"/);
});
