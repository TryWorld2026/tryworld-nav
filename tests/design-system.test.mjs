import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync('src/app/globals.css', 'utf8');
const tw = readFileSync('tailwind.config.ts', 'utf8');

test('深色主题 token 已按设计稿落地', () => {
  assert.match(css, /--background:\s*163 14% 10%;/);
  assert.match(css, /--foreground:\s*40 32% 93%;/);
  assert.match(css, /--card:\s*168 16% 13%;/);
  assert.match(css, /--primary:\s*15 87% 59%;/);
  assert.match(css, /--primary-foreground:\s*168 16% 13%;/);
  assert.match(css, /--accent:\s*159 43% 43%;/);
  assert.match(css, /--accent-foreground:\s*168 16% 13%;/);
  assert.match(css, /--muted-foreground:\s*147 10% 60%;/);
  assert.match(css, /--border:\s*166 10% 25%;/);
  assert.match(css, /--ring:\s*15 87% 59%;/);
});

test('黑客松工具类与深色 ink-band 已存在', () => {
  for (const name of ['grid-texture', 'glow-text', 'glow-box', 'sticker', 'mono-caption']) {
    assert.match(css, new RegExp(`\\.${name}\\s*\\{`), `缺少 .${name}`);
  }
  assert.match(css, /\.ink-band\s*\{[^}]*background-color:\s*#1b2523/s);
  assert.doesNotMatch(css, /\.ink-band\s*\{[^}]*background-color:\s*#f2eee6/s);
});

test('gongke 暗底映射与全部分类色已更新', () => {
  assert.match(tw, /muted:\s*'#8FA398'/);
  assert.match(tw, /gray:\s*'#3A4744'/);
  assert.match(tw, /dark:\s*'#1B2523'/);
  assert.match(tw, /accent:\s*'#F2693C'/);
  assert.match(tw, /glow:\s*'#F2693C'/);
  assert.match(tw, /^ {8}orange:\s*'#F2693C'/m);
  assert.match(tw, /create:\s*'#F2693C'/);
  assert.match(tw, /work:\s*'#F2EEE6'/);
  assert.match(tw, /research:\s*'#3E9B7A'/);
  assert.match(tw, /business:\s*'#F2A07F'/);

  const expected = new Map([
    ['text-category-create', '242 105 60'],
    ['text-category-research', '62 155 122'],
    ['text-category-work', '242 238 230'],
    ['text-category-business', '242 160 127'],
  ]);
  const categories = JSON.parse(readFileSync('data/categories.json', 'utf8'));
  for (const category of categories) {
    if (expected.has(category.tailwind)) {
      assert.equal(category.color, expected.get(category.tailwind), `${category.slug} 的分类色未同步`);
    }
  }
  for (const group of expected.keys()) {
    assert.ok(categories.some((category) => category.tailwind === group), `数据源缺少 ${group}`);
  }
});

test('深色画布移除纸噪点并统一标题与焦点环', () => {
  const body = css.match(/\bbody\s*\{([^}]*)\}/s)?.[1] ?? '';
  assert.doesNotMatch(body, /feTurbulence|background-attachment:\s*fixed/);
  assert.match(css, /h1,\s*h2\s*\{[^}]*font-weight:\s*750;/s);
  assert.match(
    css,
    /\.ink-band :focus-visible,[\s\S]*?outline-color:\s*hsl\(var\(--ring\)\);/,
  );
});

test('viewport 与跳转链接使用深色主题', () => {
  const layout = readFileSync('src/app/layout.tsx', 'utf8');
  assert.match(layout, /themeColor:\s*'#161D1B'/);
  assert.match(layout, /focus:bg-orange/);
  assert.match(layout, /focus:text-gongke-dark/);
});

test('橙底控件不再使用白字', () => {
  const files = [
    'src/components/decide-flow.tsx',
    'src/components/favorites-list.tsx',
    'src/components/mobile-tab-bar.tsx',
    'src/components/news-daily-archive.tsx',
    'src/components/news-feed.tsx',
    'src/components/news-tabs.tsx',
    'src/components/prose-page.tsx',
    'src/components/shared-stack.tsx',
    'src/app/news/hot/page.tsx',
  ];
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    const orangeLines = source
      .split(/\r?\n/)
      .filter((line) => /bg-(?:gongke-accent|gongke-orange|orange)(?!\/|\[)/.test(line));
    assert.ok(orangeLines.some((line) => line.includes('text-gongke-dark')), `${file} 的橙底控件缺少墨色文字`);
    assert.ok(orangeLines.every((line) => !line.includes('text-white')), `${file} 仍有橙底白字`);
  }
  const newsFeed = readFileSync('src/components/news-feed.tsx', 'utf8');
  assert.match(
    newsFeed,
    /\$\{on \? 'text-gongke-dark' : 'text-muted-foreground'\}/,
    '资讯选中态计数必须使用不透明墨色文字',
  );
  const mobileTabBar = readFileSync('src/components/mobile-tab-bar.tsx', 'utf8');
  assert.match(mobileTabBar, /ring-background/);
  assert.match(mobileTabBar, /sm:ring-4/);
});

test('实心主操作按钮 hover 保持不透明且使用墨色文字', () => {
  const files = [
    'src/components/favorites-list.tsx',
    'src/components/news-feed.tsx',
    'src/components/prose-page.tsx',
    'src/components/shared-stack.tsx',
  ];
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(
      source,
      /hover:bg-(?:gongke-accent|orange)\/90/,
      `${file} 的实心主操作按钮 hover 不得降低底色透明度`,
    );
    const solidLines = source
      .split(/\r?\n/)
      .filter((line) => /bg-(?:gongke-accent|orange) /.test(line));
    assert.ok(solidLines.length > 0, `${file} 应保留实心主操作控件`);
    assert.ok(
      solidLines.every(
        (line) => line.includes('text-gongke-dark') && !line.includes('text-gongke-dark/'),
      ),
      `${file} 的实心主操作控件必须使用不透明墨色文字`,
    );
  }
});

test('品牌标志在深色表面使用可见的橙色或前景色', () => {
  for (const file of [
    'src/components/header.tsx',
    'src/components/site-sidebar.tsx',
    'src/components/site-footer.tsx',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.match(
      source,
      /<NavMark[^>]*(?:text-foreground|text-gongke-orange)/,
      `${file} 的标志不可见`,
    );
    assert.doesNotMatch(source, /<NavMark[^>]*text-gongke-dark/, `${file} 仍用浅底墨字`);
  }
});

test('长正文不再依赖浅色主题专用文字与分隔线', () => {
  const prose = css.slice(css.indexOf('@layer components {'));
  assert.doesNotMatch(prose, /color:\s*#(?:1c1917|24564e|b54826|78716c);/);
  assert.doesNotMatch(
    prose,
    /border(?:-color|-top-color|-bottom-color)?:\s*#(?:d6d3d1|e7e5e4);/,
  );
});

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(?:ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

test('组件源码不得出现重复拼接的 gongke 色类', () => {
  const offenders = sourceFiles('src/components')
    .filter((file) => readFileSync(file, 'utf8').includes('gongke-gongke-orange'))
    .map((file) => file.replaceAll('\\', '/'));
  assert.deepEqual(offenders, []);
});

test('工具卡与命令面板不再使用绿色主强调', () => {
  const card = readFileSync('src/components/tool-card.tsx', 'utf8');
  const dialog = readFileSync('src/components/command-dialog.tsx', 'utf8');
  assert.match(card, /hover:border-gongke-orange/);
  assert.match(card, /group-hover:text-gongke-orange/);
  assert.match(dialog, /aria-selected:bg-orange/);
  assert.equal(dialog.match(/aria-selected:bg-orange\/10/g)?.length, 4);
  assert.doesNotMatch(dialog, /aria-selected:bg-accent\/10/);
});

test('工具卡徽章区分付费与免费/开源的暗底文字色', () => {
  const card = readFileSync('src/components/tool-card.tsx', 'utf8');
  assert.match(card, /text-gongke-onInk/);
  assert.match(card, /text-gongke-orange/);
  assert.doesNotMatch(card, /text-gongke-earth/);
});

test('目录筛选与排序激活态统一品牌橙', () => {
  for (const file of [
    'src/components/tools-explorer.tsx',
    'src/components/facet-rail.tsx',
    'src/components/category-grid.tsx',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /bg-orange\/10/, `${file} 缺少橙色激活底`);
    assert.doesNotMatch(source, /bg-gongke-accent\/10/, `${file} 仍用绿色激活底`);
  }
});

test('筛选浮层保留暗色 popover token', () => {
  const sheet = readFileSync('src/components/filter-sheet.tsx', 'utf8');
  assert.match(sheet, /bg-popover text-popover-foreground/);
});

test('详情页动作与判断徽章使用品牌橙和墨色文字', () => {
  const actions = readFileSync('src/components/tool-actions.tsx', 'utf8');
  assert.match(actions, /bg-gongke-orange/);
  assert.match(actions, /text-gongke-dark/);
  assert.match(actions, /border border-border bg-card text-foreground/);

  const verdict = readFileSync('src/components/tool-verdict.tsx', 'utf8');
  assert.match(verdict, /sticker[^"]*text-gongke-orange/);
  assert.match(verdict, /sticker[^"]*text-gongke-onInk/);

  const info = readFileSync('src/components/tool-info-panel.tsx', 'utf8');
  assert.match(info, /const PLATFORM_DOT = '#F2693C'/);
});

test('决策、收藏与分享工具栈使用品牌橙主操作', () => {
  const decide = readFileSync('src/components/decide-flow.tsx', 'utf8');
  const favorites = readFileSync('src/components/favorites-list.tsx', 'utf8');
  const shared = readFileSync('src/components/shared-stack.tsx', 'utf8');
  for (const [file, source] of [
    ['decide-flow.tsx', decide],
    ['favorites-list.tsx', favorites],
    ['shared-stack.tsx', shared],
  ]) {
    assert.doesNotMatch(source, /bg-gongke-accent(?:\/|\[|\s)/, `${file} 仍用绿色语义底`);
    assert.doesNotMatch(source, /hover:bg-gongke-accent\/90/, `${file} 的 hover 降低了底色透明度`);
  }
  assert.match(decide, /bg-orange\/10/);
  for (const [file, source] of [
    ['favorites-list.tsx', favorites],
    ['shared-stack.tsx', shared],
  ]) {
    const solidLines = source.split(/\r?\n/).filter((line) => /bg-orange /.test(line));
    assert.ok(solidLines.length > 0, `${file} 缺少橙色实心主操作`);
    assert.ok(
      solidLines.every((line) => line.includes('text-gongke-dark')),
      `${file} 的橙色实心主操作必须使用墨色文字`,
    );
  }

  const compare = readFileSync('src/components/stack-compare-table.tsx', 'utf8');
  assert.match(compare, /border-border/);
  assert.match(compare, /<thead className="bg-foreground\/\[0\.03\]">/);
  assert.doesNotMatch(compare, /border-foreground\/10/);
});

test('资讯与价格色使用深墨底可读档', () => {
  const news = readFileSync('src/lib/news.ts', 'utf8');
  const pricing = readFileSync('src/lib/pricing.ts', 'utf8');
  assert.doesNotMatch(news, /'ai-models':\s*\{\s*bar:\s*'#1B2523',\s*text:\s*'#1B2523'/);
  assert.doesNotMatch(pricing, /text-\[#9C3D1F\]/);
  assert.match(news, /'ai-models':\s*\{\s*bar:\s*'#F2EEE6',\s*text:\s*'#F2EEE6'/);
  assert.match(news, /industry:\s*\{\s*bar:\s*'#B54826',\s*text:\s*'#F2A07F'/);
  assert.match(news, /tip:\s*\{\s*bar:\s*'#F2693C',\s*text:\s*'#F2A07F'/);
  assert.match(pricing, /bg-orange\/10[^']*text-gongke-onInk[^']*ring-gongke-orange\/25/);
  assert.doesNotMatch(pricing, /text-gongke-earth/);
});

test('资讯选中态与频道页主操作统一品牌橙', () => {
  for (const file of [
    'src/components/news-feed.tsx',
    'src/components/news-tabs.tsx',
    'src/components/news-daily-archive.tsx',
    'src/app/news/hot/page.tsx',
  ]) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /bg-gongke-accent/, `${file} 仍用绿色语义底`);
    assert.match(source, /bg-orange/, `${file} 缺少品牌橙主操作`);
  }
  const prose = readFileSync('src/components/prose-page.tsx', 'utf8');
  assert.doesNotMatch(prose, /bg-gongke-accent/);
  assert.match(prose, /bg-orange/);
  assert.match(prose, /marker:text-gongke-orange/);
});

test('资讯报头与通用区块强调色使用品牌橙', () => {
  const masthead = readFileSync('src/components/news-masthead.tsx', 'utf8');
  assert.match(masthead, /border-orange\/20/);
  assert.match(masthead, /group-hover:text-gongke-orange/);
  for (const file of ['src/components/page-header.tsx', 'src/components/section-header.tsx']) {
    const source = readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /text-gongke-accent/);
    assert.match(source, /text-gongke-orange/);
  }
});

test('站点图标、离线兜底与 PWA 元数据使用深色主题', () => {
  const icon = readFileSync('src/app/icon.svg', 'utf8');
  const publicIcon = readFileSync('public/assets/site/icon.svg', 'utf8');
  assert.equal(publicIcon, icon);
  assert.match(icon, /fill="#161D1B"/);
  assert.match(icon, /stroke="#F2693C"/);
  assert.match(icon, /fill="#F2693C"/);
  assert.doesNotMatch(icon, /#F2EEE6|#24564E/);

  const sw = readFileSync('scripts/generate-sw.mjs', 'utf8');
  assert.match(sw, /background:#161D1B/);
  assert.match(sw, /color:#F2EEE6/);
  assert.match(sw, /background:#F2693C;color:#1B2523/);
  assert.doesNotMatch(sw, /background:#F2EEE6/);

  const manifest = readFileSync('src/app/manifest.ts', 'utf8');
  assert.match(manifest, /background_color:\s*'#161D1B'/);
  assert.match(manifest, /theme_color:\s*'#161D1B'/);
  const layout = readFileSync('src/app/layout.tsx', 'utf8');
  assert.match(layout, /statusBarStyle:\s*'black-translucent'/);
  assert.match(layout, /url:\s*'\/assets\/site\/apple-touch-icon\.png',[\s\S]*?sizes:\s*'180x180'/);

  const og = readFileSync('public/assets/site/og.png');
  assert.equal(og.subarray(1, 4).toString('ascii'), 'PNG');
  assert.equal(og.readUInt32BE(16), 1200);
  assert.equal(og.readUInt32BE(20), 630);
});

test('导航职责分离：页眉一级、侧栏上下文、抽屉不重复 Tab', () => {
  const header = readFileSync('src/components/header.tsx', 'utf8');
  const sidebar = readFileSync('src/components/site-sidebar.tsx', 'utf8');
  const layout = readFileSync('src/app/layout.tsx', 'utf8');
  const mobile = readFileSync('src/components/mobile-nav.tsx', 'utf8');

  assert.match(header, /data-testid="tools-nav-trigger"/);
  assert.match(header, /工具菜单/);
  for (const href of ['/tools', '/categories', '/collections', '/compare']) {
    assert.ok(header.includes(`href="${href}"`), `工具菜单缺少 ${href}`);
  }
  assert.match(header, /const NAV_ITEM_CLASS =[\s\S]*?h-9/);
  assert.match(header, /const FAVORITES_BUTTON_CLASS =[\s\S]*?border-border[\s\S]*?bg-card/);
  assert.doesNotMatch(header, /const FAVORITES_BUTTON_CLASS =[\s\S]*?bg-gongke-orange/);
  assert.doesNotMatch(sidebar, /news-sidebar-link|decide-sidebar-link|community-sidebar-link/);
  assert.match(sidebar, /hidden xl:block/);
  assert.match(layout, /xl:ml-48/);
  assert.doesNotMatch(layout, /lg:ml-48/);
  assert.doesNotMatch(mobile, /decide-drawer-link|community-drawer-link|const LINKS =/);
  assert.match(mobile, /drawer-categories-link/);
  assert.match(mobile, /drawer-collections-link/);
  assert.match(mobile, /drawer-compare-link/);
});

test('目录筛选改为顶部下拉，不再有常驻左栏或内层滚动', () => {
  const tools = readFileSync('src/components/tools-explorer.tsx', 'utf8');
  const menus = readFileSync('src/components/filter-menus.tsx', 'utf8');
  assert.doesNotMatch(tools, /FacetRail/, '工具目录不应再渲染常驻筛选左栏');
  assert.match(tools, /FilterMenus/, '工具目录应使用顶部筛选下拉');
  assert.match(menus, /data-testid="filter-menu-cats"/);
  assert.match(menus, /data-testid="filter-menu-tags"/);
  assert.match(menus, /data-testid="filter-menu-price"/);
  assert.match(menus, /data-testid="filter-menu-plats"/);
  assert.doesNotMatch(menus, /overflow-y-auto/, '筛选下拉不应产生内层滚动');
});

test('工具正文按暗底规范覆盖链接、引用、表格与代码', () => {
  assert.match(css, /ul > li::marker \{[^}]*color:\s*#8fa398;/s);
  assert.match(css, /ol > li::marker \{[^}]*color:\s*#f2a07f;/s);
  assert.match(css, /:is\(\.tool-details, \.article-content\) a \{[^}]*color:\s*#3e9b7a;/s);
  assert.match(css, /a:hover \{[^}]*color:\s*#f2693c;/s);
  assert.match(css, /blockquote \{[^}]*border-inline-start-color:\s*#f2693c;/s);
  assert.match(css, /thead \{[^}]*border-bottom-color:\s*#3a4744;/s);
  assert.match(css, /tbody tr \{[^}]*border-bottom-color:\s*#3a4744;/s);
  assert.match(css, /figcaption \{[^}]*color:\s*#8fa398;/s);

  const pre = css.match(/:is\(\.tool-details, \.article-content\) pre \{([^}]*)\}/s)?.[1] ?? '';
  assert.match(pre, /background-color:\s*#0f1413;/);
  assert.match(pre, /color:\s*#f2eee6;/);

  const code = css.match(/:is\(\.tool-details, \.article-content\) code \{([^}]*)\}/s)?.[1] ?? '';
  assert.match(code, /background-color:\s*rgb\(242 105 60 \/ 0\.12\);/);
  assert.match(code, /color:\s*#f2a07f;/);
});
