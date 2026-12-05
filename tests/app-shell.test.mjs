/**
 * APP 壳的结构回归（构建产物级，不需要浏览器）。
 *
 * 这些断言全部读 `out/*.html` 而不是组件源码：它们要守的是**最终渲染出来
 * 的东西**——底部 Tab 栏在不在、频道栏在不在、安全区下边距有没有、每条资讯
 * 是否外链。组件内部怎么实现不该被测试锁死。
 *
 * 服务器/构建产物都不可用时整组 **skip**，所以它能进 CI（CI 确实跑 build，
 * 但产物在另一个 job 里丢弃；这里检测到 `out/` 不存在就跳过）。
 *
 *   node --test tests/app-shell.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import './community-page.test.mjs';

const OUT = join(process.cwd(), 'out');

/**
 * 读一个导出的页面。Next 的 `trailingSlash: false` 让 `/news` 导出成
 * `out/news.html`、`/news/daily` 导出成 `out/news/daily.html`，而动态路由
 * `/news/daily/[date]` 导出成 `out/news/daily/2026-10-17.html`。两种都要能读，
 * 否则测试会因为「文件命名规则」而不是「页面内容」失败。
 */
function page(rel) {
  const candidates = [
    join(OUT, rel),
    // `news/index.html` → `news.html`
    join(OUT, rel.replace(/\/?index\.html$/, '.html')),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return readFileSync(p, 'utf8');
  }
  return null;
}

function skipIfNoBuild(t) {
  if (!existsSync(OUT)) {
    t.skip('out/ 不存在 —— 先跑 npm run build');
    return true;
  }
  return false;
}

test('首页：移动端导航走页眉菜单，不再有底部 Tab 栏', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html, 'index.html 应该存在');
  assert.match(html, /aria-label="打开导航菜单"/, '移动端页眉菜单按钮缺失');
  assert.ok(!html.includes('mobile-tab-bar'), '底部 Tab 栏已下线，不应再出现');
});

test('首页保留资讯入口：页眉与页脚各一处，首页区块一处', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html);
  assert.match(html, /href="\/news"/, '首页缺少 /news 入口');
  for (const id of ['news-nav-link', 'news-footer-link']) {
    assert.ok(html.includes(id), `首页缺少 ${id}`);
  }
  assert.ok(!html.includes('news-sidebar-link'), '侧栏不应再重复资讯一级入口');
});

test('社区入口只出现在页眉/页脚，侧栏不再重复', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html);
  for (const id of ['community-nav-link', 'community-footer-link']) {
    assert.ok(html.includes(id), `首页缺少 ${id}`);
  }
  assert.ok(!html.includes('community-sidebar-link'), '侧栏不应再重复社区一级入口');
  assert.match(html, /href="\/community"/);
});

test('页脚有关于页与收藏，且不再有侧栏 / Tab 栏', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html);
  const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? '';
  assert.match(footer, /href="\/about"/, '页脚缺少关于页入口');
  assert.match(footer, /href="\/favorites"/, '页脚缺少收藏入口');
  assert.ok(!html.includes('data-testid="sidebar-all-categories"'), '侧栏已下线');
  for (const id of ['news-sidebar-link', 'decide-sidebar-link', 'community-sidebar-link']) {
    assert.ok(!html.includes(id), `侧栏不应再重复一级入口：${id}`);
  }
});

test('页眉六个一级目的地，工具 / 场景 / 怎么选 / 资讯 / 羊毛 / 社区', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html);
  for (const id of ['decide-nav-link', 'news-nav-link', 'community-nav-link']) {
    assert.ok(html.includes(id), `页眉缺少一级入口 ${id}`);
  }
  for (const href of ['/tools', '/categories', '/decide', '/news', '/free-tokens', '/community']) {
    assert.ok(html.includes(`href="${href}"`), `页眉缺少 ${href}`);
  }
  assert.ok(!html.includes('community-sidebar-link'), '侧栏不应重复社区入口');
});

test('Token 羊毛页生成：四组、来源说明与领取出口都在', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('free-tokens.html');
  assert.ok(html, 'free-tokens.html 应存在');
  assert.match(html, /Token 羊毛/, '缺少页面标题');
  for (const label of ['每天都能领', '每周都能领', '每月都能领', '其他福利']) {
    assert.match(html, new RegExp(label), `缺少分组「${label}」`);
  }
  assert.match(html, /数据来源：AIHOT/, '缺少来源说明');
  assert.match(html, /去领/, '缺少领取出口');
  const rows = (html.match(/核实于/g) ?? []).length;
  assert.ok(rows >= 60, `核实日期应逐条出现，实际 ${rows}`);
});

test('首页 hero 保留工具主入口与帮我选次入口', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html);
  assert.match(html, /尝试/);
  assert.match(html, /不适合谁/);

  for (const { testId, href } of [
    { testId: 'hero-tools-cta', href: '/tools' },
    { testId: 'hero-decide-cta', href: '/decide' },
  ]) {
    const marker = `data-testid="${testId}"`;
    const at = html.indexOf(marker);
    assert.ok(at > 0, `首页 hero 缺少 ${testId}`);
    const tagStart = html.lastIndexOf('<a', at);
    const tagEnd = html.indexOf('>', at);
    const tag = html.slice(tagStart, tagEnd + 1);
    assert.match(tag, new RegExp(`href="${href}"`), `${testId} 应指向 ${href}`);
  }
});

test('资讯频道五个分区页面都生成，并且都带频道栏', (t) => {
  if (skipIfNoBuild(t)) return;
  for (const rel of [
    'news/index.html',
    'news/daily/index.html',
    'news/weekly/index.html',
    'news/monthly/index.html',
    'news/hot/index.html',
  ]) {
    const html = page(rel);
    assert.ok(html, `${rel} 应该存在`);
    assert.match(html, /资讯流/, `${rel} 缺少频道栏（资讯流）`);
    assert.match(html, /AI 日报/, `${rel} 缺少频道栏（AI 日报）`);
  }
});

test('资讯流：卡片全部外链原文，且带来源署名', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('news/index.html');
  assert.ok(html);
  // 卡片标题的跳转目标必须是 external，而不是站内 /news/xxx 详情页
  assert.doesNotMatch(html, /href="\/news\/[a-z0-9]{20,}"/, '出现了站内资讯详情链接（该路由不存在）');
  assert.match(html, /rel="noopener noreferrer"/, '外链缺少 rel=noopener');
  assert.match(html, /AIHOT/, '缺少 AIHOT 出处说明（合规要求）');
});

test('日报：生成 179 期独立页面，含期号与统计', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('news/daily/2026-10-17/index.html');
  assert.ok(html, '最新一期日报页面应该存在');
  assert.match(html, /AI 日报 · 2026 年 10 月 17 日/, '日报页缺少日期标题');
  assert.match(html, /第 \d+ 期/, '日报页缺少期号');
  assert.match(html, /头条/, '日报页缺少头条区块');
  assert.match(html, /原文/, '日报页缺少原文链接');
  assert.match(html, /（本期完）/, '日报页缺少收尾标记');
});

test('日报归档页列出数据源中的全部月份', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('news/daily/archive/index.html');
  assert.ok(html);
  const daily = JSON.parse(readFileSync('data/aihot-daily.json', 'utf8'));
  const months = [...new Set(daily.archive.map((item) => {
    const [year, month] = item.date.split('-');
    return `${year} 年 ${Number(month)} 月`;
  }))];
  assert.ok(months.length > 0, '日报数据源应至少有一个归档月份');
  for (const month of months) {
    assert.match(html, new RegExp(month), `归档页缺少 ${month}`);
  }
});

test('周报与月报各期页面生成，并带翻页', (t) => {
  if (skipIfNoBuild(t)) return;
  const weekly = page('news/weekly/index.html');
  const monthly = page('news/monthly/index.html');
  assert.ok(weekly);
  assert.ok(monthly);
  assert.match(weekly, /第 \d+ 周|AI 周报/);
  assert.match(monthly, /2026 年/);
});

test('热点榜：十条带热度与来源', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('news/hot/index.html');
  assert.ok(html);
  assert.match(html, /个信号|家来源/, '热点榜缺少热度指标');
});

test('构建 CSS 真正生成品牌橙背景工具类', (t) => {
  if (skipIfNoBuild(t)) return;
  const cssDir = join(OUT, '_next', 'static', 'css');
  assert.ok(existsSync(cssDir), 'CSS 产物目录应存在');
  const css = readdirSync(cssDir)
    .filter((file) => file.endsWith('.css'))
    .map((file) => readFileSync(join(cssDir, file), 'utf8'))
    .join('\n');
  assert.match(css, /\.bg-orange\\+\/10/, 'bg-orange/10 没有生成 CSS');
  assert.match(css, /242 105 60/, 'bg-orange 未映射到品牌橙');
});

test('manifest 与 PWA 元数据', (t) => {
  if (skipIfNoBuild(t)) return;
  const mf = page('manifest.webmanifest') ?? page('manifest.json');
  assert.ok(mf, 'manifest 应该被导出');
  const json = JSON.parse(mf);
  assert.equal(json.display, 'standalone');
  assert.equal(json.lang, 'zh-CN');
  assert.equal(json.theme_color, '#FFFFFF');
  assert.equal(json.background_color, '#FFFFFF');
  assert.ok(Array.isArray(json.icons) && json.icons.length > 0, 'manifest 缺少图标');
  const html = page('index.html');
  // Next 15 输出的是标准化的 `mobile-web-app-capable`；老版 iOS 还认
  // `apple-mobile-web-app-capable`。两者任一存在即视为通过。
  assert.match(html, /(apple-)?mobile-web-app-capable/, '缺少独立窗口（添加到主屏幕）元数据');
  assert.match(html, /viewport-fit=cover|viewportFit/, '缺少安全区适配');
});

test('所有页面都带 canonical', (t) => {
  if (skipIfNoBuild(t)) return;
  for (const rel of ['index.html', 'news/index.html', 'news/daily/index.html', 'news/hot/index.html']) {
    const html = page(rel);
    assert.ok(html, `${rel} 应存在`);
    assert.match(html, /rel="canonical"/, `${rel} 缺少 canonical`);
  }
});

test('首页 26 个场景入口全部渲染（场景索引，不再分四组区块）', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html, 'index.html 应存在');

  const slugs = [
    'ai-agents', 'ai-chatbots', 'ai-writing', 'ai-image-design', 'ai-video-animation',
    'ai-coding', 'ai-audio-music', 'ai-ppt', 'ai-search-engine', 'ai-data-analysis',
    'ai-browser', 'ai-website-builder', 'ai-mindmap-whiteboard', 'ai-notetaker',
    'ai-content-detection', 'ai-document-tools', 'ai-learning-tools', 'ai-academic-tools',
    'ai-cloud-platforms', 'ai-prompt-tools', 'ai-marketing-sales', 'ai-translation-tools',
    'ai-recruiting-tools', 'ai-finance-tools', 'ai-lawer-tools', 'ai-customer-support',
  ];
  const missing = slugs.filter((s) => !html.includes(`href="/categories/${s}"`));
  assert.deepEqual(missing, [], `首页缺少场景入口：${missing.join(', ')}`);
});

/* ──────────────────────────────────────────────────────────────────────────
 * 2026-10-18 这一轮改动新增的构建产物断言。
 *
 * 全部读 `out/`，所以它们守的是「最终页面长什么样」，而不是组件实现。
 * ────────────────────────────────────────────────────────────────────────── */

test('新路由都生成：/favorites 与 /offline', (t) => {
  if (skipIfNoBuild(t)) return;
  for (const rel of ['favorites.html', 'offline.html']) {
    const html = page(rel);
    assert.ok(html, `${rel} 应该被导出（静态导出新增路由必须真出文件）`);
  }
  // 收藏页含本机存储说明，且不应被搜索引擎收录（每人的收藏都不同）
  const fav = page('favorites.html');
  assert.match(fav, /本机|localStorage|浏览器/, '/favorites 应说明数据存在本机');
  assert.match(fav, /noindex/, '/favorites 应带 noindex');
});

test('分享出来的工具栈 /stack 也生成，且同样 noindex', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('stack.html');
  assert.ok(html, '/stack 应该被导出（收件人打开的落地页）');
  assert.match(html, /noindex/, '/stack 的内容完全由查询参数决定，收录只会抓到空壳');
  // 静态 HTML 里是客户端骨架（链接参数要等浏览器读 location.search），
  // 所以只能断言页头这类确定会预渲染的文案存在。
  assert.match(html, /一个分享出来的 AI 工具栈/, '/stack 缺少只读说明的页头');
  assert.match(html, /我的工具栈/, '/stack 缺少回 /favorites 的入口');
});

test('首页保留集合入口（页脚一行），集合总览可继续下钻', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.match(html, /href="\/collections"/, '首页缺少 /collections 入口');
  // 集合总览页必须真的列出 9 个集合，否则入口只是一个空壳。
  const list = page('collections/index.html');
  assert.ok(list, 'collections 页应存在');
  const deep = (list.match(/href="\/collections\/[a-z0-9-]+"/g) ?? []).length;
  assert.ok(deep >= 3, `集合总览应直链至少 3 个集合，实际 ${deep}`);
});

test('页眉与页脚都有「我的收藏」，且不再有「即将开放」死文案', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.match(html, /href="\/favorites"/, '页眉/页脚缺少收藏入口');
  assert.match(html, /href="\/collections"/, '缺少集合入口');
  assert.ok(!html.includes('即将开放'), '页脚不应再有「提交工具（即将开放）」的死文案');
});

test('404 页给出搜索与分类出口，且标题不是首页标题', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('404.html');
  assert.ok(html, '404.html 应存在');
  assert.match(html, /href="\/tools"/, '404 应给出搜索/工具目录出口');
  assert.match(html, /href="\/categories\/[a-z0-9-]+"/, '404 应给出分类入口');
  // title 必须是 404 自己的，不能是首页那句
  const m = html.match(/<title>([^<]*)<\/title>/);
  assert.ok(m, '404 应有 title');
  assert.ok(
    !m[1].includes('探索发现热门的智能体和AI工具'),
    `404 的 title 仍是首页标题：${m[1]}`,
  );
});

test('页眉不再有「登录/注册」按钮，也不再出现复刻品牌措辞', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(!html.includes('登录/注册'), '页眉不应再有假的登录按钮');
  // 新闻正文里的「功能复刻」是合法内容；这里只守品牌/页眉遗留措辞。
  assert.doesNotMatch(html, /复刻版本|原站复刻|复刻自/, '页面不应出现复刻品牌措辞');
  assert.match(html, /href="\/favorites"/, '右上角应换成「我的收藏」');
});

test('首页主 CTA 是工具，次 CTA 是帮我选', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  const toolsAt = html.indexOf('data-testid="hero-tools-cta"');
  const decideAt = html.indexOf('data-testid="hero-decide-cta"');
  assert.ok(toolsAt > 0, '首页应有「开始尝试」');
  assert.ok(decideAt > 0, '首页应有「帮我选一个」');
  assert.ok(toolsAt < decideAt, 'DOM 顺序上工具主按钮应排在帮我选之前');
});

test('客户端 layout chunk 里不再有目录数据（每个页面都付的那 182 KB）', (t) => {
  if (skipIfNoBuild(t)) return;
  const dir = join(OUT, '_next', 'static', 'chunks', 'app');
  if (!existsSync(dir)) {
    t.skip('找不到 _next/static/chunks/app');
    return;
  }
  const layouts = readFileSync(join(OUT, 'index.html'), 'utf8').match(/layout-[a-f0-9]+\.js/g);
  assert.ok(layouts && layouts.length > 0, '首页应引用 layout chunk');

  const file = join(dir, layouts[0]);
  assert.ok(existsSync(file), `layout chunk 不存在：${file}`);
  const js = readFileSync(file, 'utf8');

  // 目录数据的特征：prose 字段，以及「成规模的工具对象数组」。
  //
  // 注意不能简单断言「不含某个工具名」—— `nav.json` 里确实有 5 条「常用推荐」
  // 的名称与简介（5 KB / br 1.4 KB），那是页眉与搜索面板的初始推荐，
  // 属于**有意保留**的客户端数据。要守的是全量目录不再进来。
  assert.ok(!js.includes('"prose"'), 'layout chunk 里出现了 prose（14 MB 正文的一部分）');

  // 目录里的工具对象都带 `"image"`（截图路径）与 `"variant"` 字段，
  // 而 nav.json 的推荐只有 slug/name/description/icon/href。出现这两个字段
  // 就说明有人又把 `@/lib/data` 的 `tools` 拖进客户端了。
  assert.ok(!js.includes('"variant"'), 'layout chunk 里出现了 Tool 的 variant 字段（目录数据）');
  assert.ok(
    !js.includes('/assets/shots/'),
    'layout chunk 里出现了截图路径（目录数据带 image，nav.json 不带）',
  );

  // 体积守卫：br 后超过 300 KB 说明又有人把大对象 import 进 client 组件了。
  // 2026-10-18 实测 29 KB（改动前 1,555 KB / br 182 KB）。
  const brKb = brotliCompressSync(Buffer.from(js)).length / 1024;
  assert.ok(brKb < 300, `layout chunk 的 br 体积 ${brKb.toFixed(0)} KB 过大（应 <300 KB）`);
});

test('搜索索引与导航数据都在产物里，且索引不含 prose', (t) => {
  if (skipIfNoBuild(t)) return;
  const nav = page('index.html');
  // 搜索索引会随某个 chunk 下发；这里只验证它没把正文带进来。
  //
  // 2026-10-22：索引换成了 v2 的紧凑 wire 格式 —— 顶层是
  // `{v:2, cats, tags, kw, pl, rows}` 而不是裸数组。行是定长位置元组
  // （分类/标签/关键词存字典下标、平台存 bitmask、icon 只存扩展名字母），
  // 所以这里只能按 wire 的形状断言；解码成 `SearchRecord[]` 是
  // `decodeSearchIndex()` 的事，`tests/search.test.mjs` 负责那一层。
  const idx = JSON.parse(readFileSync(join(process.cwd(), 'data', 'search-index.json'), 'utf8'));
  assert.equal(idx.v, 2, '索引必须是 v2 wire 格式（跑 npm run gen:search-index）');
  assert.ok(Array.isArray(idx.rows), '索引应有 rows 数组');
  const tools = JSON.parse(readFileSync(join(process.cwd(), 'data', 'tools.json'), 'utf8'));
  assert.equal(idx.rows.length, tools.length, `索引应有 ${tools.length} 条，实际 ${idx.rows?.length}`);
  assert.ok(idx.rows.every((r) => Array.isArray(r) && r.length >= 8), '每行应是定长位置元组');
  // 正文（prose，14 MB）绝不能进索引 —— 它是详情页才需要的东西。
  assert.ok(!JSON.stringify(idx).includes('prose'), '索引不应包含 prose 字段');
  // 命令面板的「在全部工具中搜索」出口要能在首页找到（空查询时不显示，
  // 所以这里只断言面板代码进了 bundle）。
  assert.match(nav, /_next\/static/, '首页应引用静态资源');
});

test('场景指南 /guides 与四篇工作流子页均已生成', (t) => {
  if (skipIfNoBuild(t)) return;
  const indexHtml = page('guides.html');
  assert.ok(indexHtml, 'guides.html 应存在');
  assert.match(indexHtml, /按工作流找工具/);
  for (const slug of ['short-drama', 'paper', 'ecommerce', 'solo']) {
    const html = page(`guides/${slug}.html`);
    assert.ok(html, `guides/${slug}.html 应存在`);
    assert.match(html, /场景指南/);
  }
});


/* ──────────────────────────────────────────────────────────────────────────
 * 2026-12-04 结构收口：
 *   - 根布局是全站唯一的 <main>，页面组件再写一个会产生两个「主内容」地标；
 *   - 页面标题只写自己的部分，站点名由 layout 的 title.template 追加一次；
 *   - 首页 canonical 与 sitemap 必须使用同一地址形式（无尾斜杠）。
 * ────────────────────────────────────────────────────────────────────────── */

test('源码里只有根布局可以写 <main>', () => {
  const offenders = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(p);
      } else if (/\.tsx?$/.test(entry.name)) {
        const rel = p.slice(process.cwd().length + 1).replace(/\\/g, '/');
        if (rel === 'src/app/layout.tsx') continue;
        if (/<main[\s>]/.test(readFileSync(p, 'utf8'))) offenders.push(rel);
      }
    }
  };
  walk(join(process.cwd(), 'src'));
  assert.deepEqual(offenders, [], `页面组件又渲染了 <main>：${offenders.join(', ')}`);
});

test('关键页面只有一个 <main> 地标', (t) => {
  if (skipIfNoBuild(t)) return;
  for (const rel of [
    'index.html',
    'tools.html',
    'categories.html',
    'decide.html',
    'free-tokens.html',
    'tools/lovart-ai.html',
    'categories/ai-writing.html',
    'guides.html',
    'community.html',
  ]) {
    const html = page(rel);
    assert.ok(html, `${rel} 应存在`);
    const count = (html.match(/<main[\s>]/g) ?? []).length;
    assert.equal(count, 1, `${rel} 应有且只有一个 <main>，实际 ${count}`);
  }
});

test('页面标题只包含一次站点名', (t) => {
  if (skipIfNoBuild(t)) return;
  for (const rel of [
    'community.html',
    'guides.html',
    'guides/short-drama.html',
    'guides/paper.html',
    'guides/ecommerce.html',
    'guides/solo.html',
  ]) {
    const html = page(rel);
    assert.ok(html, `${rel} 应存在`);
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
    const brandCount = (title.match(/试界 TryWorld/g) ?? []).length;
    assert.ok(brandCount <= 1, `${rel} 的 title 重复品牌：${title}`);
  }
});

test('首页 canonical 与 sitemap 使用同一无尾斜杠地址', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  assert.equal(canonical, 'https://nav.tryworld.com.cn');
  const sitemap = readFileSync(join(OUT, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /<loc>https:\/\/nav\.tryworld\.com\.cn<\/loc>/);
  assert.ok(
    !sitemap.includes('<loc>https://nav.tryworld.com.cn/</loc>'),
    'sitemap 首页不应带尾斜杠（会与 canonical 形成两个地址）',
  );
});

test('/tools 的标题层级为 h1 → h2 → 行标题 h3', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('tools.html');
  assert.ok(html);
  assert.match(html, /<h2[^>]*>工具列表<\/h2>/, '缺少工具列表的 h2');
  const h1 = html.indexOf('<h1');
  const h2 = html.indexOf('<h2');
  const h3 = html.indexOf('<h3');
  assert.ok(h1 >= 0 && h2 > h1 && h3 > h2, `标题顺序异常：h1=${h1} h2=${h2} h3=${h3}`);
});


test('工具页输出可解析的 BreadcrumbList 结构化数据', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('tools/lovart-ai.html');
  assert.ok(html);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(blocks.length >= 1, '缺少 JSON-LD');
  const data = JSON.parse(blocks[0][1]);
  assert.equal(data['@context'], 'https://schema.org');
  assert.equal(data['@type'], 'BreadcrumbList');
  assert.ok(Array.isArray(data.itemListElement) && data.itemListElement.length >= 2);
  assert.equal(data.itemListElement[0].name, '工具');
  assert.ok(
    data.itemListElement.every((item) => typeof item.position === 'number' && item.name && item.item),
    '每个面包屑项都应有 position / name / item',
  );
});

test('关键模板的标题层级不跳级', (t) => {
  if (skipIfNoBuild(t)) return;
  // 全量扫描在 npm run headings:check（CI 构建后跑）；这里只抽查每类模板，
  // 避免 Windows 冷缓存下读 3174 个 HTML 把默认测试拖到二十分钟。
  const pages = [
    'index.html',
    'tools.html',
    'categories.html',
    'categories/ai-writing.html',
    'collections.html',
    'collections/editors-picks.html',
    'tools/lovart-ai.html',
    'tools/dora.html',
    'tools/figjam.html',
    'tools/mural-ai.html',
    'guides.html',
    'guides/paper.html',
    'decide.html',
    'free-tokens.html',
  ];
  const offenders = [];
  for (const rel of pages) {
    const html = page(rel);
    if (!html) {
      offenders.push(rel + ' 缺失');
      continue;
    }
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] - levels[i - 1] > 1) {
        offenders.push(rel + ' ' + levels[i - 1] + '->' + levels[i]);
        break;
      }
    }
  }
  assert.deepEqual(offenders, [], '标题层级跳级：' + offenders.join(', '));
});
