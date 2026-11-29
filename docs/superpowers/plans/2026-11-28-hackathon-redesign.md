# 试界导航 · 黑客松能量风全站重设计 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将试界导航从暖纸墨视觉体系完整切换为深墨底、橙绿撞色、终端/贴纸语言的黑客松能量风，并新增与试界 TryWorld 社区理念一致的 `/community` 页面。

**Architecture:** 保留 Next.js 15 静态导出、全部路由、工具/判断/收藏数据层、生成物格式与客户端/服务端数据边界；只反转主题 token、重写视觉层 className，新增一个静态社区页。唯一数据源变更是 `data/categories.json` 的四组分类色（暗底对比度需要），改后重跑生成物。所有既有行为约束（`prefetch={false}`、收藏 v1/v2、`.content-container`、卡片数据转换、零 import 文件）原样保留。

**Tech Stack:** Next.js 15.5 App Router、React 19、Tailwind CSS 3.4、TypeScript、Node.js 原生 `node --test`、Playwright、Cloudflare Workers Static Assets。

**Spec:** `docs/superpowers/specs/2026-11-28-hackathon-redesign-design.md`

## Global Constraints

- 静态导出行为不变：`output: 'export'`、`generateStaticParams`、sitemap/robots/manifest、`force-static` 全部保持；唯一新增公开路由是 `/community`。
- 三份生成物契约不变：`nav.json` / `search-index.json` v2 / `verdict-index.json`；`npm run gen:check` 必须绿。
- 工具、人工判断、收藏与分享数据层不动；仅 `data/categories.json` 的四组分类色按暗底对比度更新，改后跑 `npm run gen:all` / `npm run gen:check`。
- 客户端组件只 import `catalog-index` / `verdict-index` / `nav.json`，不得 import `data.ts` / `tool-verdicts.ts` / `daily-data.ts`。
- `search.ts` / `card-sort.ts` / `compare.ts` / `stack-export.ts` / `stack-share.ts` 保持零 import，不修改。
- 收藏键 `tryworld:favorites`，v1 `string[]` 兼容路径必须保留；`mergeFavorites` 只加不删。
- 所有新增 `<Link>` 必须写 `prefetch={false}`；既有 `prefetch={false}` 不删除。
- `.content-container` 是唯一版心；新页面不得自造宽度容器。
- 工具卡片数据必须继续经过 `cardFromTool()` / `cardFromRecord()`；不改数据转换逻辑。
- 渲染不读 `Date.now()`；时间继续走 `Asia/Shanghai` 的 `Intl`。
- 品牌四色不变：纸 `#F2EEE6` / 墨 `#1B2523` / 绿 `#24564E` / 橙 `#F2693C`；禁止紫色；透明度修饰符只用 5 的倍数。
- 分类色 safelist（4 个 `text-category-*`）保留；深色卡片上分类色改为：`create=#F2693C`、`research=#3E9B7A`、`work=#F2EEE6`、`business=#F2A07F`，均为品牌色或暗底派生档。
- 动效尊重 `prefers-reduced-motion`；滚动入场继续使用 `<Reveal>`。
- 不引入新依赖、不引入新字体文件、不做深/浅主题切换。
- 不自动创建 git 提交；每项任务完成后进入审查检查点，只有用户明确要求提交时才执行 `git commit`。
- 本机 Git Bash 若 `npm`/`npx` 不在 PATH，使用 `"/d/npm.cmd"` / `"/d/npx.cmd"`；不要静默安装系统依赖。

---

## File Structure

### 主题与全局样式

- Modify: `src/app/globals.css` — 深色 token、body 纹理、`.ink-band` 能量舞台、`.grid-texture` / `.glow-*` / `.sticker` / `.mono-caption`、prose 暗底样式。
- Modify: `tailwind.config.ts` — `gongke` 暗底映射、`glow`、四组分类色。
- Modify: `src/app/layout.tsx` — 深色 viewport/PWA 状态栏与跳转链接对比度。

### 站点壳与导航

- Modify: `src/components/header.tsx` — 社区入口、橙色收藏 CTA/焦点态、罗盘反白。
- Modify: `src/components/site-sidebar.tsx` — 社区入口、罗盘反白、橙色强调。
- Modify: `src/components/site-footer.tsx` — 社区入口、罗盘反白、深色卡片。
- Modify: `src/components/mobile-nav.tsx` — 抽屉社区入口、橙色决策块。
- Modify: `src/components/mobile-tab-bar.tsx` — 第六个社区槽位、搜索钮橙底墨字。

### 首页与目录

- Modify: `src/components/hero.tsx` — 「尝试，即世界」叙事、贴纸徽章、终端卡、橙色 CTA。
- Modify: `src/components/hero-search.tsx` — 深色搜索框与橙色焦点环。
- Modify: `src/components/home-decide-strip.tsx` / `home-stats.tsx` / `home-news.tsx` / `home-collections.tsx` / `src/app/page.tsx` — 首页各区块暗底适配。
- Modify: `src/app/not-found.tsx` — 主按钮改橙色。
- Modify: `src/app/collections/[slug]/page.tsx` — 集合页主按钮改橙色。
- Modify: `src/components/tool-card.tsx` / `tools-explorer.tsx` / `facet-rail.tsx` / `filter-sheet.tsx` / `command-dialog.tsx` / `category-grid.tsx` / `category-icon.tsx` — 卡片、筛选、命令面板暗底适配。
- Modify: `src/components/tool-details.tsx` / `tool-info-panel.tsx` / `tool-verdict.tsx` / `tool-actions.tsx` / `tool-news-panel.tsx` — 详情与判断徽章。

### 决策、收藏与对比

- Modify: `src/components/decide-flow.tsx` / `favorites-list.tsx` / `shared-stack.tsx` / `stack-compare-table.tsx` — 激活态橙底墨字、深色对比表；逻辑不动。

### 资讯、正文与静态页

- Modify: `src/lib/news.ts` — 资讯分类色按暗底重算。
- Modify: `src/lib/pricing.ts` — 付费徽章文字改为暗底可读暖砂色。
- Modify: `src/components/news-masthead.tsx` / `news-feed.tsx` / `news-daily-page.tsx` / `news-period-page.tsx` / `issue-contents.tsx` / `news-tabs.tsx` / `news-daily-archive.tsx` — 资讯频道暗底适配。
- Modify: `src/components/prose-page.tsx` / `page-header.tsx` / `section-header.tsx` / `not-found-art.tsx` / `ad-slot.tsx` — 阅读页与通用区块。
- Modify: `src/app/news/daily/page.tsx` / `news/weekly/page.tsx` / `news/monthly/page.tsx` / `news/hot/page.tsx` — 页面级橙色激活/徽章。

### 社区与文案

- Create: `src/app/community/page.tsx` — 社区理念、诚实边界、共建者入口占位。
- Modify: `src/lib/site.ts` — SEO 描述与社区关键词。
- Modify: `src/app/about/page.tsx` — 社区身份与 `/community` 链接。
- Modify: `src/app/sitemap.ts` — 登记 `/community`。

### 图标、PWA 与社交预览

- Modify: `src/app/icon.svg` / `public/assets/site/icon.svg` — 墨底橙罗盘。
- Modify: `work/gen-favicons.mjs` — favicon/apple-touch 颜色与母版输出。
- Modify: `scripts/gen-pwa-icons.mjs` — maskable 安全边改墨底。
- Modify: `src/app/manifest.ts` — `theme_color` / `background_color` 改 `#161D1B`。
- Modify: `scripts/generate-sw.mjs` — 内联离线兜底 HTML 改深色。
- Regenerate: `public/assets/site/favicon.ico` / `favicon-32.png` / `apple-touch-icon.png` / `icon-192.png` / `icon-512.png` / `icon-maskable-512.png` / `public/sw.js`。
- Replace: `public/assets/site/og.png` — 1200×630 深色社交分享图。

### 测试与文档

- Create: `tests/design-system.test.mjs` — token/工具类/分类色契约。
- Create: `tests/community-page.test.mjs` — 社区页构建产物、canonical、sitemap、诚实口径。
- Modify: `tests/app-shell.test.mjs` — 社区导航 testid、hero 文案、manifest 深色。
- Modify: `tests/interaction.test.mjs` — 桌面/移动社区入口、Tab 激活、暗底计算样式、横向溢出。
- Modify: `AGENTS.md` — 主题与品牌章节更新为新深色体系，登记 `/community`。
- Modify: `docs/superpowers/plans/2026-10-26-full-frontend-redesign.md` — 标记「已废弃，从未实施」。

---

## Task 1: 深色主题地基与全局对比度安全

**Files:**

- Modify: `src/app/globals.css:12-177,390-566`
- Modify: `tailwind.config.ts:36-100`
- Modify: `data/categories.json` — 四组 RGB 三元组同步暗底分类色。
- Regenerate: `data/nav.json` / `data/search-index.json` / `data/verdict-index.json`（`npm run gen:all`）
- Modify: `src/app/layout.tsx:82-87,103-106`
- Create: `tests/design-system.test.mjs`
- Modify: `src/components/decide-flow.tsx:193`
- Modify: `src/components/favorites-list.tsx:313,465`
- Modify: `src/components/mobile-tab-bar.tsx:75`
- Modify: `src/components/news-daily-archive.tsx:187`
- Modify: `src/components/news-feed.tsx:359,489,497,537`
- Modify: `src/components/news-tabs.tsx:128`
- Modify: `src/components/prose-page.tsx:58`
- Modify: `src/components/shared-stack.tsx:231,269,330,496`
- Modify: `src/components/site-sidebar.tsx:103`
- Modify: `src/app/news/hot/page.tsx:110`

**Interfaces:**

- Consumes: 既有 HSL token 与 `gongke` 语义色。
- Produces: 后续所有任务依赖的 `--background` / `--foreground` / `--primary` / `--accent` / `--border` / `--ring`，以及 `.grid-texture` / `.glow-text` / `.glow-box` / `.sticker` / `.mono-caption`。

- [ ] **Step 1: 写失败测试**

创建 `tests/design-system.test.mjs`：

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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

test('gongke 暗底映射与分类 work 色已更新', () => {
  assert.match(tw, /muted:\s*'#8FA398'/);
  assert.match(tw, /gray:\s*'#3A4744'/);
  assert.match(tw, /dark:\s*'#1B2523'/);
  assert.match(tw, /accent:\s*'#F2693C'/);
  assert.match(tw, /glow:\s*'#F2693C'/);
  assert.match(tw, /work:\s*'#F2EEE6'/);
  assert.match(tw, /research:\s*'#3E9B7A'/);
  assert.match(tw, /business:\s*'#F2A07F'/);

  const categories = JSON.parse(readFileSync('data/categories.json', 'utf8'));
  const byGroup = new Map();
  for (const category of categories) {
    byGroup.set(category.tailwind, category.color);
  }
  assert.equal(byGroup.get('text-category-create'), '242 105 60');
  assert.equal(byGroup.get('text-category-research'), '62 155 122');
  assert.equal(byGroup.get('text-category-work'), '242 238 230');
  assert.equal(byGroup.get('text-category-business'), '242 160 127');
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/design-system.test.mjs
```

Expected: FAIL，当前仍是纸色 token 且没有新工具类。

- [ ] **Step 3: 替换 `:root` token**

把 `src/app/globals.css:33-52` 替换为：

```css
    --background: 163 14% 10%;
    --foreground: 40 32% 93%;
    --card: 168 16% 13%;
    --card-foreground: 40 32% 93%;
    --popover: 168 16% 13%;
    --popover-foreground: 40 32% 93%;
    --primary: 15 87% 59%;
    --primary-foreground: 168 16% 13%;
    --secondary: 171 15% 17%;
    --secondary-foreground: 40 32% 93%;
    --muted: 168 14% 14%;
    --muted-foreground: 147 10% 60%;
    --accent: 159 43% 43%;
    --accent-foreground: 168 16% 13%;
    --destructive: 12 89% 59%;
    --destructive-foreground: 40 32% 93%;
    --border: 166 10% 25%;
    --input: 166 10% 25%;
    --ring: 15 87% 59%;
    --radius: 0.5rem;
```

- [ ] **Step 4: 删除纸噪点并调整标题/焦点环**

- 删除 `body` 的 SVG `feTurbulence` 噪点 `background-image` 与 `background-attachment: fixed`，保留纯深色画布。
- 把 `src/app/globals.css:30-32` 的「paper/ink/green/orange 浅色映射」注释改为深色主题说明：画布 `#161D1B`、卡片 `#1B2523`、纸白文字、橙色主强调。
- 把 `h1, h2` 的字重从 `650` 改为 `750`。
- 把 `.ink-band :focus-visible` 的 `outline-color` 改为 `hsl(var(--ring))`。

- [ ] **Step 5: 重写 `.ink-band` 与新增工具类**

把 `.ink-band` 块替换为：

```css
  .ink-band {
    background-color: #1b2523;
    background-image:
      radial-gradient(120% 120% at 85% -20%, rgba(242, 105, 60, 0.2), transparent 55%),
      radial-gradient(90% 90% at 0% 110%, rgba(62, 155, 122, 0.2), transparent 60%),
      linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px);
    background-size: auto, auto, 36px 36px, 36px 36px;
    border-bottom: 1px solid rgba(242, 105, 60, 0.35);
    color: #f2eee6;
  }

  .grid-texture {
    background-image:
      linear-gradient(rgba(242, 238, 230, 0.035) 1px, transparent 1px),
      linear-gradient(90deg, rgba(242, 238, 230, 0.035) 1px, transparent 1px);
    background-size: 36px 36px;
  }

  .glow-text {
    text-shadow: 0 0 24px rgba(242, 105, 60, 0.35);
  }

  .glow-box {
    box-shadow: 0 0 24px rgba(242, 105, 60, 0.22);
  }

  .sticker {
    display: inline-flex;
    align-items: center;
    border: 2px solid currentColor;
    box-shadow: 3px 3px 0 hsl(var(--primary));
    padding: 0.1rem 0.65rem;
    font-weight: 700;
    line-height: 1.2;
    transition: transform 160ms ease, box-shadow 160ms ease;
  }

  .sticker:hover {
    transform: translate(-1px, -1px);
    box-shadow: 4px 4px 0 hsl(var(--primary));
  }

  .mono-caption {
    font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }
```

- [ ] **Step 6: 更新 Tailwind 语义色**

在 `tailwind.config.ts` 的 `gongke` 中替换：

```ts
        gongke: {
          muted: '#8FA398',
          gray: '#3A4744',
          dark: '#1B2523',
          accent: '#F2693C',
          paper: '#F2EEE6',
          onInk: '#F2A07F',
          darkHover: '#253230',
          earth: '#B54826',
          orange: '#F2693C',
          glow: '#F2693C',
        },
```

并把分类色改为：

```ts
        category: {
          create: '#F2693C',
          research: '#3E9B7A',
          work: '#F2EEE6',
          business: '#F2A07F',
        },
```

同步更新 `tailwind.config.ts:70-99` 的注释：这些键仍是原调用点名字，值已按深色主题重映射；分类色是暗底派生档，不是「四色不变」的旧说明。

- [ ] **Step 6b: 同步数据源分类色并重生成**

`data/categories.json` 中按 `tailwind` 分组替换 `color`：

| `tailwind` | 旧 RGB | 新 RGB |
|---|---|---|
| `text-category-create` | `242 105 60` | `242 105 60` |
| `text-category-research` | `36 86 78` | `62 155 122` |
| `text-category-work` | `27 37 35` | `242 238 230` |
| `text-category-business` | `181 72 38` | `242 160 127` |

然后运行：

```bash
npm run gen:all
npm run gen:check
```

Expected: 三份生成物与数据源一致，`nav.json` 的分类色已更新。

- [ ] **Step 7: 修复所有橙底白字**

逐文件把下列 class 中的 `text-white` 改为 `text-gongke-dark`；`mobile-tab-bar.tsx` 的 `ring-white` 改为 `ring-background`：

| 文件 | 旧片段 | 新片段 |
|---|---|---|
| `decide-flow.tsx` | `bg-gongke-accent text-white` | `bg-gongke-accent text-gongke-dark` |
| `favorites-list.tsx` | `bg-gongke-accent px-4 text-sm font-medium text-white` | `bg-gongke-accent px-4 text-sm font-medium text-gongke-dark` |
| `favorites-list.tsx` | `border-gongke-accent bg-gongke-accent text-white` | `border-gongke-accent bg-gongke-accent text-gongke-dark` |
| `mobile-tab-bar.tsx` | `bg-gongke-accent text-white` | `bg-gongke-accent text-gongke-dark` |
| `news-daily-archive.tsx` | `bg-gongke-accent font-semibold text-white` | `bg-gongke-accent font-semibold text-gongke-dark` |
| `news-feed.tsx` | `bg-gongke-accent px-1 text-2xs font-bold text-white` | `bg-gongke-accent px-1 text-2xs font-bold text-gongke-dark` |
| `news-feed.tsx` | `border-gongke-accent bg-gongke-accent text-white` | `border-gongke-accent bg-gongke-accent text-gongke-dark` |
| `news-feed.tsx` | `text-white/80`（选中态计数） | `text-gongke-dark/80` |
| `news-feed.tsx` | `bg-gongke-accent px-4 py-1.5 text-xs font-medium text-white` | `bg-gongke-accent px-4 py-1.5 text-xs font-medium text-gongke-dark` |
| `news-tabs.tsx` | `bg-gongke-accent text-white` | `bg-gongke-accent text-gongke-dark` |
| `prose-page.tsx` | `bg-gongke-accent px-4 py-2 text-sm font-medium text-white` | `bg-gongke-accent px-4 py-2 text-sm font-medium text-gongke-dark` |
| `shared-stack.tsx` | 四处实心按钮 class 中的 `text-white`（行 231/269/330/496） | 同串改 `text-gongke-dark` |
| `site-sidebar.tsx` | `NEWS_BLOCK_CLASS` 内 `text-white` | `text-gongke-dark` |
| `src/app/news/hot/page.tsx` | `bg-gongke-accent text-white shadow-sm shadow-gongke-accent/25` | `bg-gongke-accent text-gongke-dark shadow-sm shadow-gongke-accent/25` |

- [ ] **Step 8: 更新 viewport 与跳转链接**

`src/app/layout.tsx`：

```ts
export const viewport: Viewport = {
  themeColor: '#161D1B',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};
```

跳转链接 class 改为：

```tsx
className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:inline-flex focus:h-10 focus:items-center focus:rounded-md focus:bg-gongke-gongke-orange focus:px-4 focus:text-sm focus:font-medium focus:text-gongke-dark focus:shadow-lg"
```

同时把 `layout.tsx:70-73` 的「单主题站点…只验收了明亮骨白底」注释改为深色主题说明。

- [ ] **Step 9: 运行测试与静态检查**

```bash
node --test tests/design-system.test.mjs
npm run lint
npx tsc --noEmit
```

Expected: 全部 PASS。

- [ ] **Step 10: 浏览器检查深色地基**

启动 `npm run dev`，用 390 与 1440 查看首页、`/tools`、`/news`：body 为深墨底、文字为纸白、橙色按钮为墨字、焦点环为橙色。关闭 dev server 后再进入后续构建阶段。

- [ ] **Step 11: 审查检查点**

确认没有修改工具/判断/收藏数据层（仅 `data/categories.json` 分类色除外）、收藏逻辑、生成物格式；确认 `gongke.dark` 仍为墨色，所有原 `text-gongke-dark` 浅底文字调用点已改为 `text-foreground` 或保留在纸色按钮上。**不提交 git。**

---

## Task 2: 新增 `/community` 社区页与 SEO/关于页

**Files:**

- Create: `src/app/community/page.tsx`
- Modify: `src/lib/site.ts:23-38`
- Modify: `src/app/about/page.tsx:35-53`
- Modify: `src/app/sitemap.ts:10-28`
- Create: `tests/community-page.test.mjs`

**Interfaces:**

- Consumes: Task 1 的 `.grid-texture` / `.glow-text` / `.sticker` / `.mono-caption` 与深色 token。
- Produces: 稳定路由 `/community`，供 Task 3 的页眉/侧栏/抽屉/Tab/页脚链接使用；sitemap 增加一条静态 URL。

- [ ] **Step 1: 写失败测试**

创建 `tests/community-page.test.mjs`：

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(process.cwd(), 'out');

function page(rel) {
  const candidates = [
    join(OUT, rel),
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

test('/community 静态页包含社区理念与诚实边界', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('community.html');
  assert.ok(html, 'community.html 应存在');
  assert.match(html, /尝试，即世界/);
  assert.match(html, /EXPLORE BY TRYING/i);
  assert.match(html, /宁夏青年 AI 共创社区/);
  assert.match(html, /筹备推进中/);
  assert.match(html, /不承诺就业、实习或录用结果/);
  assert.match(html, /共建者入口即将开放/);
  assert.match(html, /rel="canonical"/);
});

test('/community 已登记 sitemap', (t) => {
  if (skipIfNoBuild(t)) return;
  const xml = page('sitemap.xml');
  assert.ok(xml, 'sitemap.xml 应存在');
  assert.match(xml, /https:\/\/nav\.tryworld\.com\.cn\/community<\/loc>/);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/community-page.test.mjs
```

Expected: FAIL，`/community` 尚不存在。

- [ ] **Step 3: 创建社区页**

创建 `src/app/community/page.tsx`：

```tsx
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Code2, Users, Wrench } from 'lucide-react';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/community'),
    title: '试界 TryWorld 社区',
    description:
      '尝试，即世界。试界 TryWorld 是一个宁夏青年 AI 共创社区，从高校黑客松、项目组队与活动共创开始，让想法变成作品。',
  },
  '/community',
);

const PILLARS = [
  {
    no: '01',
    icon: Wrench,
    title: '项目实践与作品积累',
    body: '在组队共创和黑客松中完成 Demo、小应用或原型作品，把动手能力沉淀成可展示的项目经历。',
  },
  {
    no: '02',
    icon: Code2,
    title: '从入门到实战的技能训练',
    body: '从 AI 工具与提示词实践，到智能体和 AI 应用原型，再到需求梳理、原型搭建与 Demo 展示。',
  },
  {
    no: '03',
    icon: Users,
    title: '伙伴、信息与行业渠道',
    body: '认识本地学生青年和 AI 实践者，交流学习路径与项目想法，在协作中积累长期伙伴关系。',
  },
] as const;

export default function CommunityPage() {
  return (
    <div className="pb-16">
      <section className="ink-band grid-texture" aria-labelledby="community-heading">
        <div className="content-container py-14 md:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className="min-w-0">
              <p className="mono-caption text-gongke-onInk">EXPLORE BY TRYING</p>
              <h1
                id="community-heading"
                className="mt-4 font-display text-4xl font-extrabold leading-none tracking-tight text-gongke-paper glow-text sm:text-6xl lg:text-7xl"
              >
                尝试，即世界
              </h1>
              <p className="mt-5 max-w-[36rem] text-balance text-lg leading-relaxed text-gongke-paper/80">
                试界 TryWorld 是一个宁夏青年 AI 共创社区。我们从高校黑客松、项目组队和活动共创开始，
                让更多本地青年有机会接触 AI、上手实践，在共创中积累能力、作品和伙伴。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <span className="sticker text-gongke-orange">黑客松</span>
                <span className="sticker text-gongke-paper">组队</span>
                <span className="sticker text-gongke-onInk">共创</span>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  prefetch={false}
                  href="/tools"
                  className="inline-flex items-center gap-2 rounded-full bg-gongke-gongke-orange px-5 py-2.5 text-sm font-semibold text-gongke-dark transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gongke-orange focus-visible:ring-offset-2 focus-visible:ring-offset-gongke-dark"
                >
                  先从一个工具开始
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <span className="text-sm text-gongke-paper/60">共建者入口即将开放</span>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="rounded-xl border border-gongke-orange/40 bg-background p-5 shadow-[8px_8px_0_rgba(242,105,60,0.18)]"
            >
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <span className="h-2.5 w-2.5 rounded-full bg-gongke-gongke-orange" />
                <span className="h-2.5 w-2.5 rounded-full bg-gongke-onInk" />
                <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                <span className="ml-auto font-mono text-2xs text-white/50">tryworld.community</span>
              </div>
              <pre className="mt-4 overflow-x-auto font-mono text-sm leading-7 text-gongke-paper/90">
                <code>{`if (you.try) {\n  create();\n  better_together();\n}`}</code>
              </pre>
              <p className="mt-4 border-t border-white/10 pt-3 font-mono text-2xs text-gongke-onInk">
                // 被帮助过的人，也想成为帮助别人的人
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="content-container py-12 md:py-16">
        <section aria-labelledby="why-heading" className="grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div>
            <p className="mono-caption text-gongke-orange">01 / WHY</p>
            <h2 id="why-heading" className="mt-3 font-display text-3xl font-bold text-foreground">
              为什么做这件事
            </h2>
          </div>
          <div className="max-w-[48rem] space-y-5 text-base leading-loose text-foreground/75">
            <p>
              高二起，我开始自学 AI。一路上得到过不少人的帮助——前辈愿意交流、引荐机会，让我有机会参加黑客松、
              走进真实的项目实践。这份经历一直记着：被帮助过的人，也想成为帮助别人的人。
            </p>
            <p>
              回到家乡后，我发现身边缺少一个把 AI 同好聚到一起、把想法变成作品的本地场域。于是有了试界 TryWorld，
              希望把曾经收到的帮助继续传递下去。
            </p>
          </div>
        </section>

        <section aria-labelledby="doing-heading" className="mt-14 border-t border-border pt-10">
          <p className="mono-caption text-gongke-orange">02 / DOING</p>
          <h2 id="doing-heading" className="mt-3 font-display text-3xl font-bold text-foreground">
            我们在做什么
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {['高校 AI 黑客松', '项目组队实践', '活动共创'].map((title, i) => (
              <div key={title} className="rounded-xl border border-border bg-card p-5">
                <span className="mono-caption text-gongke-orange">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  从真实任务出发，一起动手、一起打磨作品，而不是只围观和接收通知。
                </p>
              </div>
            ))}
          </div>
          <p className="mt-5 rounded-lg border border-gongke-orange/30 bg-gongke-gongke-orange/[0.06] px-4 py-3 text-sm leading-relaxed text-gongke-onInk">
            现阶段活动与合作均在筹备推进中，具体形式、嘉宾、场地与支持资源以后续正式公告为准。
          </p>
        </section>

        <section aria-labelledby="gain-heading" className="mt-14 border-t border-border pt-10">
          <p className="mono-caption text-gongke-orange">03 / GAIN</p>
          <h2 id="gain-heading" className="mt-3 font-display text-3xl font-bold text-foreground">
            加入后能获得什么
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {PILLARS.map(({ no, icon: Icon, title, body }) => (
              <div key={no} className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                  <span className="mono-caption text-gongke-orange">{no}</span>
                  <Icon className="h-5 w-5 text-gongke-onInk" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            关于就业与实习：社区不承诺就业、实习或录用结果。我们能提供的是项目实战机会、作品与经历积累、
            伙伴协作和行业交流渠道。
          </p>
        </section>

        <section aria-labelledby="who-heading" className="mt-14 border-t border-border pt-10">
          <p className="mono-caption text-gongke-orange">04 / WHO</p>
          <h2 id="who-heading" className="mt-3 font-display text-3xl font-bold text-foreground">
            谁适合加入
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ['对 AI 有热情的人', '无论刚接触 AI 工具，还是已经做过小项目、有开发或技术经验。'],
              ['有一技之长的人', '设计、摄影、绘画、写作、组织、外联等不同特长都能在共创中找到位置。'],
              ['保持热爱的人', '暂时没有专长也没关系，从入门分享和组队实践开始，逐步积累技能和经验。'],
            ].map(([title, body]) => (
              <li key={title} className="rounded-xl border border-border bg-card p-5">
                <h3 className="text-lg font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14 rounded-xl border border-gongke-orange/40 bg-card p-6 md:p-8">
          <p className="mono-caption text-gongke-orange">OPENING SOON</p>
          <h2 className="mt-3 font-display text-2xl font-bold text-foreground">共建者入口即将开放</h2>
          <p className="mt-3 max-w-[42rem] text-sm leading-relaxed text-muted-foreground">
            社区还处在起步阶段，流程、活动形式和氛围都在摸索和完善之中。我们更希望成员真正参与进来——一起办活动、
            做项目、打磨作品，在共建中让社区越来越好。正式入口开放后会在本页与页脚同时上线。
          </p>
        </section>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: 更新 SEO 与关于页**

`src/lib/site.ts` 的 `description` 改为：

```ts
  description:
    '试界导航是试界 TryWorld 社区的工具底座，收录智能体与 AI 工具，帮助青年与所有用户快速找到适合自己的学习、工作和生活 AI 利器。我们相信：尝试，即世界。',
```

`keywords` 追加：

```ts
    '试界TryWorld社区',
    'AI共创社区',
    '宁夏AI社区',
```

`src/app/about/page.tsx` 在「我们是谁」后插入：

```tsx
      <h2>试界 TryWorld 社区</h2>
      <p>
        试界导航是试界 TryWorld 社区的工具底座。TryWorld 是一个宁夏青年 AI 共创社区，
        座右铭是「尝试，即世界。Explore by Trying.」。我们从高校 AI 黑客松、项目组队和活动共创开始，
        让更多本地青年有机会接触 AI、上手实践，在共创中积累能力、作品和伙伴。
      </p>
      <p>
        <Link prefetch={false} href="/community" className="text-gongke-accent underline underline-offset-4">
          了解试界 TryWorld 社区
        </Link>
      </p>
```

确保 `about/page.tsx` 顶部已 `import Link from 'next/link';`。

`src/app/sitemap.ts` 的 `STATIC_ROUTES` 在 `/about` 前加：

```ts
  '/community',
```

- [ ] **Step 5: 构建并运行社区页测试**

```bash
npm run build
node --test tests/community-page.test.mjs
```

Expected: PASS；`out/community.html` 与 `out/sitemap.xml` 均存在。

- [ ] **Step 6: 浏览器检查社区页**

用 390 / 768 / 1440 查看 `/community`：无横向滚动、终端卡在移动端不溢出、贴纸徽章可读、所有链接 `prefetch={false}`、无假表单。

- [ ] **Step 7: 审查检查点**

确认文案严格来自公众号文章，保留「筹备推进中」「不承诺就业」两处边界；确认没有添加招募问卷链接。**不提交 git。**

---

## Task 3: 站点壳与五处社区入口

**Files:**

- Modify: `src/components/header.tsx:5,285-375`
- Modify: `src/components/site-sidebar.tsx:149-184`
- Modify: `src/components/site-footer.tsx:50-112`
- Modify: `src/components/mobile-nav.tsx:13-18`
- Modify: `src/components/mobile-tab-bar.tsx:5,26-52,63-95`
- Modify: `tests/app-shell.test.mjs:47-73`
- Modify: `tests/interaction.test.mjs`

**Interfaces:**

- Consumes: Task 2 的 `/community` 路由。
- Produces: `community-nav-link` / `community-sidebar-link` / `community-drawer-link` / `community-footer-link` / `tab-community` 五个稳定 testid。

- [ ] **Step 1: 写失败测试**

在 `tests/app-shell.test.mjs` 新增：

```js
test('首页页眉/侧栏/页脚/Tab 社区入口都存在', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html);
  for (const id of [
    'community-nav-link',
    'community-sidebar-link',
    'community-footer-link',
    'tab-community',
  ]) {
    assert.ok(html.includes(id), `首页缺少 ${id}`);
  }
  assert.match(html, /href="\/community"/);
});
```

在 `tests/interaction.test.mjs` 新增两条：

```js
test('桌面页眉社区入口可到达 /community', async (t) => {
  if (!ready(t)) return;
  const { browser, page } = await openPage({ width: 1440, height: 900 }, false);
  try {
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await waitHydrated(page);
    const link = page.getByTestId('community-nav-link');
    assert.ok(await link.isVisible(), '桌面页眉应显示社区入口');
    await link.click();
    await page.waitForURL('**/community');
    assert.match(page.url(), /\/community$/);
  } finally {
    await browser.close();
  }
});

test('移动抽屉与底部 Tab 都有社区入口', async (t) => {
  if (!ready(t)) return;
  const { browser, page } = await openPage({ width: 390, height: 844 }, true);
  try {
    await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await waitHydrated(page);
    await page.locator(MENU_BUTTON).click();
    const drawer = page.getByTestId('community-drawer-link');
    assert.ok(await drawer.isVisible(), '移动抽屉应显示社区入口');
    await drawer.click();
    await page.waitForURL('**/community');
    const tab = page.getByTestId('tab-community');
    assert.equal(await tab.getAttribute('aria-current'), 'page', '社区 Tab 应处于激活态');
  } finally {
    await browser.close();
  }
});
```

- [ ] **Step 2: 运行测试确认失败**

先确保 Task 2 的构建产物存在，然后：

```bash
node --test tests/app-shell.test.mjs
```

Expected: FAIL，首页尚无社区 testid。

- [ ] **Step 3: 页眉替换「关于我们」为「社区」**

`header.tsx` import 增加 `Users`。把原 `/about` 导航项替换为：

```tsx
                <Link prefetch={false} href="/community" className={NAV_ITEM_CLASS} data-testid="community-nav-link">
                  <Users className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                  社区
                </Link>
```

保留 `/about` 在页脚的可达入口；页眉项数不变，避免 1024px 导航溢出。

- [ ] **Step 4: 侧栏新增社区块**

在 `site-sidebar.tsx` 的 `/decide` 块之后插入：

```tsx
        <Link
          prefetch={false}
          href="/community"
          data-testid="community-sidebar-link"
          className="group mb-3 flex items-center rounded-lg border border-gongke-orange/25 bg-gongke-gongke-orange/[0.06] px-3 py-2.5 text-gongke-orange transition-colors duration-200 hover:border-gongke-orange/45 hover:bg-gongke-gongke-orange/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gongke-orange focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          <Users className="mr-2.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-sm font-medium">试界社区</span>
          <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 opacity-50" aria-hidden="true" />
        </Link>
```

确保顶部 import 已有 `Users`，否则补上。

- [ ] **Step 5: 页脚新增社区链接**

在 `site-footer.tsx` 的链接列表中加入：

```tsx
                <li>
                  <Link prefetch={false}
                    className="inline-flex min-h-6 items-center text-sm text-foreground hover:text-gongke-accent"
                    href="/community"
                    data-testid="community-footer-link"
                  >
                    试界社区
                  </Link>
                </li>
```

- [ ] **Step 6: 移动抽屉替换关于入口**

`mobile-nav.tsx` 的 `LINKS` 改为：

```ts
const LINKS = [
  { href: '/tools', label: '查看全部' },
  { href: '/categories', label: '所有分类' },
  { href: '/news', label: 'AI 资讯' },
  { href: '/community', label: '社区' },
];
```

给抽屉社区项加 `data-testid`：

```tsx
              className="rounded-md border border-border px-3 py-2 text-center text-sm text-foreground/80 transition-colors hover:bg-foreground/5"
              data-testid={l.href === '/community' ? 'community-drawer-link' : undefined}
```

- [ ] **Step 7: 底部 Tab 增加第六槽**

`mobile-tab-bar.tsx` import 增加 `Users`，`TABS` 改为：

```ts
const TABS = [
  { href: '/', label: '首页', icon: Home, match: (p: string) => p === '/' },
  {
    href: '/tools',
    label: '工具',
    icon: LayoutGrid,
    match: (p: string) =>
      p.startsWith('/tools') || p.startsWith('/categories') || p.startsWith('/collections'),
  },
  { href: '', label: '', icon: Search, match: () => false },
  {
    href: '/community',
    label: '社区',
    icon: Users,
    match: (p: string) => p.startsWith('/community'),
  },
  {
    href: '/decide',
    label: '帮我选',
    icon: Compass,
    match: (p: string) => p.startsWith('/decide'),
  },
  {
    href: '/news',
    label: '资讯',
    icon: Newspaper,
    match: (p: string) => p.startsWith('/news'),
  },
] as const;
```

把 `<ul className="grid grid-cols-5 items-end px-1">` 改为 `<ul className="grid grid-cols-6 items-end px-1">`。搜索仍由 `i === 2` 渲染，`tab-community` 由现有动态 testid 自动产生。

- [ ] **Step 7b: 壳层主操作改橙、罗盘反白**

- `header.tsx` 的 `FAVORITES_BUTTON_CLASS`：把底色 `bg-gongke-dark` 改为 `bg-gongke-gongke-orange`，文字 `text-gongke-paper` 改为 `text-gongke-dark`，hover 底色改为 `hover:bg-gongke-gongke-orange/90`，阴影改 `hover:shadow-gongke-orange/25`。
- `header.tsx:275`、`site-sidebar.tsx:142`、`site-footer.tsx:34` 的 `NavMark`：`text-gongke-dark` 改为 `text-gongke-orange`（深底上必须反白，否则墨色罗盘不可见）。
- `mobile-nav.tsx:178` 的决策块：底色 `bg-gongke-dark` 改为 `bg-gongke-gongke-orange`，主文字 `text-white` 改为 `text-gongke-dark`，副文字 `text-white/70` 改为 `text-gongke-dark/70`，箭头 `text-white/60` 改为 `text-gongke-dark/60`，hover 改 `hover:bg-gongke-gongke-orange/90`。
- `mobile-tab-bar.tsx` 的搜索圆钮：底色 `bg-gongke-accent`（绿色语义色）改为 `bg-gongke-gongke-orange`，文字已是 `text-gongke-dark`，阴影改 `shadow-gongke-orange/25`；尺寸改成 `h-11 w-11 ring-2 sm:h-12 sm:w-12 sm:ring-4`，保证 320px 六列时不挤出单元格。
- 同步更新 `mobile-tab-bar.tsx` 顶部注释：四个一级栏目 + 搜索 → 五个栏目 + 搜索，共六个槽位。

- [ ] **Step 8: 构建并运行导航测试**

```bash
npm run build
node --test tests/app-shell.test.mjs
npm run preview
npm run test:interaction
```

Expected: 全部 PASS；320/390 宽度底部 Tab 无横向溢出。

- [ ] **Step 9: 审查检查点**

确认 `/about` 仍可从页脚到达；确认新增 Link 全部 `prefetch={false}`；确认移动抽屉关闭逻辑与焦点陷阱未改。**不提交 git。**

---

## Task 4: 首页 Hero 与首页区块黑客松化

**Files:**

- Modify: `src/components/hero.tsx:48-168,250-278`
- Modify: `src/components/hero-search.tsx:37-46`
- Modify: `src/components/home-decide-strip.tsx`
- Modify: `src/components/home-stats.tsx`
- Modify: `src/components/home-news.tsx`
- Modify: `src/components/home-collections.tsx`
- Modify: `src/app/page.tsx`
- Modify: `src/app/not-found.tsx`
- Modify: `src/app/collections/[slug]/page.tsx`
- Modify: `tests/app-shell.test.mjs`

**Interfaces:**

- Consumes: Task 1 的深色 token 与工具类、Task 2 的 `/community`、Task 3 的导航入口。
- Produces: 首页首屏出现「尝试，即世界 / EXPLORE BY TRYING」、社区 CTA、终端式「下一步」卡；既有 `news-hero-cta` testid 保留。

- [ ] **Step 1: 写失败测试**

在 `tests/app-shell.test.mjs` 新增：

```js
test('首页 hero 对齐社区座右铭并保留工具入口', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('index.html');
  assert.ok(html);
  assert.match(html, /尝试，即世界/);
  assert.match(html, /EXPLORE BY TRYING/i);
  assert.match(html, /href="\/community"/);
  assert.match(html, /href="\/tools"/);
  assert.match(html, /news-hero-cta/);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/app-shell.test.mjs
```

Expected: FAIL，当前 hero 仍是「试界导航 / 工欲善其事」。

- [ ] **Step 3: 替换 Hero CTA 常量**

```ts
const CTA_PRIMARY =
  'group inline-flex items-center gap-2 rounded-full bg-gongke-gongke-orange px-5 py-2.5 text-sm font-semibold text-gongke-dark shadow-[0_0_24px_rgba(242,105,60,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-gongke-gongke-orange/90 active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gongke-orange focus-visible:ring-offset-2 focus-visible:ring-offset-gongke-dark';

const CTA_SECONDARY =
  'group inline-flex items-center gap-2 rounded-full border border-gongke-orange/30 bg-gongke-gongke-orange/[0.06] px-5 py-2.5 text-sm font-medium text-gongke-paper transition-all duration-200 hover:-translate-y-0.5 hover:border-gongke-orange/50 hover:bg-gongke-gongke-orange/[0.12] active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gongke-orange focus-visible:ring-offset-2 focus-visible:ring-offset-gongke-dark';
```

- [ ] **Step 4: 重写 Hero 左栏定位**

把 `hero.tsx` 左栏从 `<h1>` 到 CTA 的区块替换为：

```tsx
            <p className="mono-caption text-gongke-onInk">EXPLORE BY TRYING</p>
            <h1
              id="hero-heading"
              className="mt-3 flex items-center gap-3 font-display text-4xl font-extrabold leading-none tracking-tight text-gongke-paper glow-text sm:text-6xl lg:text-7xl 4xl:text-8xl 5xl:text-9xl"
            >
              <NavMark className="h-7 w-7 shrink-0 text-gongke-orange sm:h-9 sm:w-9 lg:h-[42px] lg:w-[42px] 4xl:h-12 4xl:w-12 5xl:h-[54px] 5xl:w-[54px]" />
              <span>尝试，即世界</span>
            </h1>
            <p className="mt-4 text-balance font-display text-2xl font-semibold leading-snug text-gongke-paper/90 sm:text-3xl 5xl:text-4xl">
              试界 TryWorld · 宁夏青年 AI 共创社区
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <span className="sticker text-gongke-orange">黑客松</span>
              <span className="sticker text-gongke-paper">组队</span>
              <span className="sticker text-gongke-onInk">共创</span>
            </div>
            <p className="mt-4 text-balance text-base leading-relaxed text-gongke-paper/65">
              <span className="whitespace-nowrap">{tools.length} 个</span> AI 工具与智能体，按
              <span className="whitespace-nowrap">「你想做什么」</span>分成{' '}
              <span className="whitespace-nowrap">{allCategories.length} 个场景</span>。先选一个，动手做点东西。
            </p>

            <HeroSearch className="mt-5" />

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Link prefetch={false} href="/tools" className={CTA_PRIMARY}>
                <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                开始尝试
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link prefetch={false} href="/community" className={CTA_SECONDARY}>
                <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                了解社区
              </Link>
              <Link prefetch={false} href="/news" className="inline-flex min-h-10 items-center gap-1.5 text-sm text-gongke-paper/65 transition-colors hover:text-gongke-paper" data-testid="news-hero-cta">
                <Newspaper className="h-4 w-4" aria-hidden="true" />
                AI 资讯
              </Link>
            </div>
```

`hero.tsx` 的 lucide import 增加 `Users`，删除不再使用的 `Layers2`；`@/lib/data` import 删除不再使用的 `SITE`。

- [ ] **Step 5: 把右侧「按场景找」卡改成终端式下一步卡**

保留今日日报与此刻最热卡；把 `/categories` 小卡替换为：

```tsx
                <Link prefetch={false} href="/decide" className={BRIEF_CARD}>
                  <span className="mono-caption text-gongke-onInk">// NEXT</span>
                  <span className="mt-1.5 block font-mono text-xs leading-5 text-gongke-paper/90">
                    {'if (try) { create(); }'}
                  </span>
                  <span className="mt-auto flex items-center gap-1 pt-2.5 text-2xs text-gongke-paper/70">
                    帮我选 → 三个问题缩到 3 个
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </Link>
```

- [ ] **Step 6: HeroSearch 暗底适配**

`hero-search.tsx` 的外层 class 改为：

```tsx
className={`group flex w-full max-w-[34rem] items-center gap-3 rounded-full border border-gongke-orange/25 bg-black/20 px-4 py-2.5 text-left backdrop-blur-sm transition-all duration-200 hover:border-gongke-orange/45 hover:bg-black/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gongke-orange focus-visible:ring-offset-2 focus-visible:ring-offset-gongke-dark active:scale-[0.995] ${className}`}
```

图标/文字/快捷键底色改用 `text-gongke-paper/60`、`border-white/15`、`bg-white/[0.06]`，保持不变即可读。

- [ ] **Step 7: 首页区块统一橙色强调**

按以下映射修改 class：

| 文件 | 旧 | 新 |
|---|---|---|
| `home-decide-strip.tsx` | 所有 `border-gongke-accent` / `bg-gongke-accent` / `text-gongke-accent` | 同结构改 `gongke-orange` |
| `home-stats.tsx` | 数字 `text-gongke-accent` | `text-gongke-orange` |
| `home-news.tsx` | 卡片 hover `border-gongke-accent` | `border-gongke-orange` |
| `home-collections.tsx` | 集合卡 hover `shadow-gongke-accent` | `shadow-gongke-orange` |
| `src/app/page.tsx` | 区块标题强调 `text-gongke-accent` | `text-gongke-orange` |
| `src/app/page.tsx:111` | `BROWSE_ALL_CLASS` 的 `bg-gongke-dark text-white hover:bg-gongke-dark/90` | `bg-gongke-gongke-orange text-gongke-dark hover:bg-gongke-gongke-orange/90` |
| `src/app/not-found.tsx:58` | 主按钮 `bg-gongke-dark text-gongke-paper hover:bg-gongke-darkHover` | `bg-gongke-gongke-orange text-gongke-dark hover:bg-gongke-gongke-orange/90` |
| `src/app/collections/[slug]/page.tsx:202` | 主 CTA `bg-gongke-dark text-white hover:bg-gongke-dark/90` | `bg-gongke-gongke-orange text-gongke-dark hover:bg-gongke-gongke-orange/90` |

`.ink-band` 报头保持深色，不改为纸色。

- [ ] **Step 8: 构建并运行首页测试**

```bash
npm run build
node --test tests/app-shell.test.mjs
```

Expected: PASS。

- [ ] **Step 9: 浏览器检查首屏**

在 390×664、768×1024、1024×768、1440×900 查看首页：第一张工具卡仍完整可见；hero 不重新变成 53–83% 首屏；终端卡在 `xl` 以下不挤压；所有 CTA 焦点环为橙色。

- [ ] **Step 10: 审查检查点**

确认 `HeroSearch` 行为、`news-hero-cta` testid、日报数据逻辑未改；确认新增 Link 全部 `prefetch={false}`。**不提交 git。**

---

## Task 5: 工具卡片、目录筛选与详情页暗底适配

**Files:**

- Modify: `src/components/tool-card.tsx:252-258,331-386`
- Modify: `src/components/tools-explorer.tsx`
- Modify: `src/components/facet-rail.tsx`
- Modify: `src/components/filter-sheet.tsx`
- Modify: `src/components/command-dialog.tsx:238-337`
- Modify: `src/components/category-grid.tsx`
- Modify: `src/components/category-icon.tsx`
- Modify: `src/components/tool-details.tsx`
- Modify: `src/components/tool-info-panel.tsx:40`
- Modify: `src/components/tool-verdict.tsx:117`
- Modify: `src/components/tool-actions.tsx`
- Modify: `src/components/tool-news-panel.tsx`
- Modify: `src/app/globals.css:390-566`

**Interfaces:**

- Consumes: Task 1 的深色 token、Task 4 的首页视觉语言。
- Produces: 全站统一深色工具卡、橙色 hover/激活态、暗底可读 prose；卡片数据转换与排序逻辑不变。

- [ ] **Step 1: 写失败测试**

在 `tests/design-system.test.mjs` 追加：

```js
test('工具卡与命令面板不再使用绿色主强调', () => {
  const card = readFileSync('src/components/tool-card.tsx', 'utf8');
  const dialog = readFileSync('src/components/command-dialog.tsx', 'utf8');
  assert.match(card, /hover:border-gongke-orange/);
  assert.match(card, /group-hover:text-gongke-orange/);
  assert.match(dialog, /aria-selected:bg-gongke-gongke-orange/);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/design-system.test.mjs
```

Expected: FAIL。

- [ ] **Step 3: 工具卡外壳与标题**

`tool-card.tsx` 外层 class 改为：

```tsx
className={`group flex h-full flex-col rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-gongke-orange/50 hover:shadow-[0_0_24px_rgba(242,105,60,0.12)] active:translate-y-0 active:scale-[0.995] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gongke-orange ${
  emphasis ? 'hover:shadow-[0_0_28px_rgba(242,105,60,0.18)]' : 'hover:shadow-[0_0_20px_rgba(242,105,60,0.1)]'
}`}
```

标题 hover 改为：

```tsx
<h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-gongke-orange">
```

图标盒背景改为 `bg-foreground/[0.05]`；付费徽章文字改为 `text-gongke-onInk`，免费/开源徽章继续 `text-gongke-orange`。

- [ ] **Step 4: 目录筛选与命令面板**

全局把 `tools-explorer.tsx` / `facet-rail.tsx` / `filter-sheet.tsx` / `command-dialog.tsx` 中表示“选中/激活”的：

```text
border-gongke-accent bg-gongke-accent text-white
border-gongke-accent bg-gongke-accent/10 text-gongke-accent
aria-selected:bg-accent/10
```

替换为：

```text
border-gongke-orange bg-gongke-gongke-orange/10 text-gongke-orange
aria-selected:bg-gongke-gongke-orange/10
```

浮层继续使用 `bg-popover text-popover-foreground`，不要写死浅色。

- [ ] **Step 5: 详情页与判断徽章**

- `tool-info-panel.tsx:40` 的固定绿点改 `bg-gongke-gongke-orange`。
- `tool-verdict.tsx` 的「编辑判断 / 目录事实」徽章加 `sticker` 类，颜色分别 `text-gongke-orange` / `text-gongke-onInk`。
- `tool-actions.tsx` 的主操作按钮改 `bg-gongke-gongke-orange text-gongke-dark`，次操作保持 `border-border bg-card text-foreground`。
- `tool-details.tsx` 的信息表、分隔线、引用块继续使用 token，不引入浅色底。
- `tool-news-panel.tsx` 的链接/悬停改橙色。

- [ ] **Step 6: prose 暗底样式**

把 `globals.css:403-566` 的浅色硬编码替换为：

```css
  :is(.tool-details, .article-content) ul > li::marker {
    color: #8fa398;
  }
  :is(.tool-details, .article-content) ol > li::marker {
    color: #f2a07f;
    font-weight: 400;
  }
  :is(.tool-details, .article-content) a {
    color: #3e9b7a;
    font-weight: 500;
    text-decoration: underline;
    text-underline-offset: 2px;
    text-decoration-color: rgb(62 155 122 / 0.35);
  }
  :is(.tool-details, .article-content) a:hover {
    color: #f2693c;
    text-decoration-color: rgb(242 105 60 / 0.45);
  }
  :is(.tool-details, .article-content) hr {
    border-color: #3a4744;
  }
  :is(.tool-details, .article-content) blockquote {
    border-inline-start-color: #f2693c;
    color: hsl(var(--foreground) / 0.8);
  }
  :is(.tool-details, .article-content) thead {
    border-bottom-color: #3a4744;
  }
  :is(.tool-details, .article-content) thead th {
    color: hsl(var(--foreground));
  }
  :is(.tool-details, .article-content) tbody tr {
    border-bottom-color: #3a4744;
  }
  :is(.tool-details, .article-content) pre {
    background-color: #0f1413;
    color: #f2eee6;
  }
  :is(.tool-details, .article-content) code {
    background-color: rgb(242 105 60 / 0.12);
    color: #f2a07f;
  }
  :is(.tool-details, .article-content) figcaption {
    color: #8fa398;
  }
```

- [ ] **Step 7: 运行测试与回归**

```bash
node --test tests/design-system.test.mjs tests/card.test.mjs tests/search.test.mjs
npm run lint
npx tsc --noEmit
```

Expected: 全部 PASS。

- [ ] **Step 8: 浏览器检查目录与详情**

查看 `/tools`、一个分类页、一个工具详情页：卡片可读、hover 橙色、筛选激活态清楚、命令面板深色、正文链接与引用块可读、无横向滚动。

- [ ] **Step 9: 审查检查点**

确认 `ToolMiniCard` 仍接收 `CardTool`，五个调用点仍走转换函数；确认 `search.ts` / `card-sort.ts` 未改。**不提交 git。**

---

## Task 6: 决策、收藏、工具栈与对比页

**Files:**

- Modify: `src/components/decide-flow.tsx`
- Modify: `src/components/favorites-list.tsx`
- Modify: `src/components/shared-stack.tsx`
- Modify: `src/components/stack-compare-table.tsx`

**Interfaces:**

- Consumes: Task 1 的深色 token 与 Task 5 的橙色交互语言。
- Produces: 决策/收藏/分享/对比页视觉统一；URL 状态、本机存储、合并与导出逻辑完全不变。

- [ ] **Step 1: 写失败测试**

在 `tests/design-system.test.mjs` 追加：

```js
test('决策与收藏激活态使用橙底墨字', () => {
  const decide = readFileSync('src/components/decide-flow.tsx', 'utf8');
  const favorites = readFileSync('src/components/favorites-list.tsx', 'utf8');
  assert.doesNotMatch(decide, /bg-gongke-accent text-white/);
  assert.doesNotMatch(favorites, /bg-gongke-accent[^'"\n]*text-white/);
  assert.match(decide, /bg-gongke-gongke-orange\/(?:\[0\.10\]|10)/);
  assert.match(favorites, /text-gongke-dark/);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/design-system.test.mjs
```

Expected: FAIL。

- [ ] **Step 3: 批量替换激活态**

Task 1 已把橙底上的白字改成 `text-gongke-dark`，本步只把仍然使用绿色语义色 `bg-gongke-accent` 的选中/主操作改为橙色。在四个文件中把：

```text
bg-gongke-accent text-gongke-dark
bg-gongke-accent/10 text-gongke-accent
bg-gongke-accent/[0.10] font-medium text-gongke-accent
hover:bg-gongke-accent/90
```

替换为：

```text
bg-gongke-gongke-orange text-gongke-dark
bg-gongke-gongke-orange/10 text-gongke-orange
bg-gongke-gongke-orange/[0.10] font-medium text-gongke-orange
hover:bg-gongke-gongke-orange/90
```

`border-gongke-accent` 已是橙色（`gongke.accent` 在 Task 1 改为橙），不需要再改；不要动 `border-gongke-accent` 这种绿色语义色，除非该处是主操作按钮。

- [ ] **Step 4: 对比表暗底边界**

`stack-compare-table.tsx`：

- 外层 `bg-card`、文字 `text-foreground` 保持；
- 行分隔线 `border-border`；
- 表头/行标题背景 `bg-foreground/[0.03]`；
- 缺数据 `—` / 「未写判断」用 `text-muted-foreground`；
- <1024px 的纵向对照结构不改。

- [ ] **Step 5: 运行既有逻辑测试**

```bash
node --test tests/decide.test.mjs tests/favorites.test.mjs tests/stack-export.test.mjs tests/stack-share.test.mjs
npm run lint
npx tsc --noEmit
```

Expected: 全部 PASS；测试断言不需要修改。

- [ ] **Step 6: 浏览器检查**

查看 `/decide`、空 `/favorites`、有收藏的 `/favorites`、`/stack?ids=lovart,lovable`、一个实际存在的 `/compare/<slug>`：激活态橙色、对比表无横向溢出、空态可读。

- [ ] **Step 7: 审查检查点**

确认 `favorites.ts` / `stack-share.ts` / `stack-export.ts` / `decide.ts` 零改动；确认 v1 兼容与只加不删测试仍绿。**不提交 git。**

---

## Task 7: 资讯、阅读页与通用静态页

**Files:**

- Modify: `src/lib/news.ts:144-158`
- Modify: `src/lib/pricing.ts:45-76`
- Modify: `src/components/news-masthead.tsx`
- Modify: `src/components/news-feed.tsx`
- Modify: `src/components/news-daily-page.tsx`
- Modify: `src/components/news-period-page.tsx`
- Modify: `src/components/issue-contents.tsx`
- Modify: `src/components/news-tabs.tsx`
- Modify: `src/components/news-daily-archive.tsx`
- Modify: `src/components/prose-page.tsx`
- Modify: `src/components/page-header.tsx`
- Modify: `src/components/section-header.tsx`
- Modify: `src/components/not-found-art.tsx`
- Modify: `src/app/news/daily/page.tsx`
- Modify: `src/app/news/weekly/page.tsx`
- Modify: `src/app/news/monthly/page.tsx`
- Modify: `src/app/news/hot/page.tsx`

**Interfaces:**

- Consumes: Task 1 的深色 token 与 Task 5 的 prose 暗底样式。
- Produces: 资讯分类徽章、付费徽章、报头、归档、周报/月报/热点页在暗底可读；AIHOT 来源字段与外链行为不变。

- [ ] **Step 1: 写失败测试**

在 `tests/design-system.test.mjs` 追加：

```js
test('资讯与价格色不再使用浅底专用深色文字', () => {
  const news = readFileSync('src/lib/news.ts', 'utf8');
  const pricing = readFileSync('src/lib/pricing.ts', 'utf8');
  assert.doesNotMatch(news, /'ai-models':\s*\{\s*bar:\s*'#1B2523',\s*text:\s*'#1B2523'/);
  assert.doesNotMatch(pricing, /text-\[#9C3D1F\]/);
  assert.match(news, /text:\s*'#F2EEE6'/);
  assert.match(pricing, /text-gongke-onInk/);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/design-system.test.mjs
```

Expected: FAIL。

- [ ] **Step 3: 替换资讯分类色**

`src/lib/news.ts` 的 `NEWS_TONES` / `FALLBACK_TONE` 改为：

```ts
const NEWS_TONES: Record<string, { bar: string; text: string; wash: string }> = {
  'ai-products': { bar: '#3E9B7A', text: '#3E9B7A', wash: 'rgba(62, 155, 122, 0.12)' },
  'ai-models': { bar: '#F2EEE6', text: '#F2EEE6', wash: 'rgba(242, 238, 230, 0.08)' },
  industry: { bar: '#B54826', text: '#F2A07F', wash: 'rgba(181, 72, 38, 0.14)' },
  tip: { bar: '#F2693C', text: '#F2A07F', wash: 'rgba(242, 105, 60, 0.14)' },
  paper: { bar: '#8FA398', text: '#8FA398', wash: 'rgba(143, 163, 152, 0.12)' },
  opinion: { bar: '#3E9B7A', text: '#3E9B7A', wash: 'rgba(62, 155, 122, 0.12)' },
};

const FALLBACK_TONE = { bar: '#3A4744', text: '#8FA398', wash: 'rgba(143, 163, 152, 0.08)' };
```

同步更新上方注释：这些色是深墨卡片上的可读档，不再按纸色底计算对比度。

- [ ] **Step 4: 替换付费徽章文字**

`src/lib/pricing.ts` 的 `paid.className` 改为：

```ts
      'bg-gongke-gongke-orange/10 bg-opacity-50 text-gongke-onInk ring-gongke-orange/25',
```

同步更新上方注释：暖砂色是深墨底上的付费档文字，不再引用旧浅底对比度。

- [ ] **Step 5: 资讯组件激活态与报头**

- `news-feed.tsx` / `news-tabs.tsx` / `news-daily-archive.tsx` 的选中态统一 `border-gongke-orange bg-gongke-gongke-orange/10 text-gongke-orange`；实心按钮 `bg-gongke-gongke-orange text-gongke-dark`。
- `news-masthead.tsx` 保留 `.ink-band` 深色报头；标题/说明继续纸白，quick link 边框改 `border-gongke-orange/20`，hover 改橙色。
- `issue-contents.tsx` 保留纸色字阶，编号/箭头改 `text-gongke-onInk`。
- `news-daily-page.tsx` / `news-period-page.tsx` 的期数徽章继续 `bg-gongke-paper text-gongke-dark`（这是纸色徽章，不是橙底白字）。

- [ ] **Step 6: 阅读页与静态页**

- `prose-page.tsx` 主按钮在 Task 1 已改墨字，本任务把底色从绿色语义色改为 `bg-gongke-gongke-orange`，hover 改 `hover:bg-gongke-gongke-orange/90`；正文 marker 改橙色。
- `page-header.tsx` / `section-header.tsx` 的强调色 `text-gongke-accent` 改 `text-gongke-orange`。
- `not-found-art.tsx` 的 SVG 保留品牌四色，但外层页面背景已由 token 变深；检查 390px 不溢出。
- `/news/hot` 的实心按钮改橙底墨字。

- [ ] **Step 7: 运行资讯测试与构建**

```bash
node --test tests/design-system.test.mjs tests/news.test.mjs tests/news-period.test.mjs tests/fetch-aihot.test.mjs
npm run lint
npx tsc --noEmit
npm run build
node --test tests/app-shell.test.mjs
```

Expected: 全部 PASS。

- [ ] **Step 8: 浏览器检查资讯全频道**

查看 `/news`、`/news/daily`、一期日报、归档、周报、月报、热点：徽章可读、报头有能量但不刺眼、正文链接可读、无横向滚动、AIHOT 来源与外链不变。

- [ ] **Step 9: 审查检查点**

确认 `source` / `aihotUrl` / `originalUrl` 字段未删；确认日期仍走 `Asia/Shanghai`。**不提交 git。**

---

## Task 8: 图标、PWA、离线兜底与社交分享图

**Files:**

- Modify: `work/gen-favicons.mjs:15-29,38-74`
- Modify: `scripts/gen-pwa-icons.mjs:39-48,83-113`
- Modify: `src/app/manifest.ts:40-41`
- Modify: `src/app/layout.tsx:32-52,82-87`
- Modify: `scripts/generate-sw.mjs:126-137`
- Regenerate: `src/app/icon.svg` / `public/assets/site/icon.svg` / `public/assets/site/*.png` / `public/assets/site/favicon.ico` / `public/sw.js`
- Replace: `public/assets/site/og.png`
- Modify: `tests/app-shell.test.mjs:138-151`

**Interfaces:**

- Consumes: Task 1 的深色品牌色。
- Produces: 墨底橙罗盘 favicon/PWA 图标、深色 manifest、深色离线兜底、深色 OG 预览。

- [ ] **Step 1: 写失败测试**

在 `tests/app-shell.test.mjs` 的 manifest 测试中追加：

```js
  assert.equal(json.theme_color, '#161D1B');
  assert.equal(json.background_color, '#161D1B');
```

在 `tests/design-system.test.mjs` 追加：

```js
test('站点图标与离线兜底使用深色主题', () => {
  const icon = readFileSync('src/app/icon.svg', 'utf8');
  const sw = readFileSync('scripts/generate-sw.mjs', 'utf8');
  assert.match(icon, /fill="#161D1B"/);
  assert.match(icon, /#F2693C/);
  assert.match(sw, /background:#161D1B/);
  assert.doesNotMatch(sw, /background:#F2EEE6/);
});
```

- [ ] **Step 2: 运行测试确认失败**

```bash
node --test tests/design-system.test.mjs
```

Expected: FAIL。

- [ ] **Step 3: 更新 favicon 母版脚本**

`work/gen-favicons.mjs` 顶部增加：

```js
const INK = '#161D1B';
const ORANGE = '#F2693C';
```

把 `work/gen-favicons.mjs` 的颜色模板改成变量插值：

```js
const INK = '#161D1B';
const ORANGE = '#F2693C';

const RING = (w) => `<circle cx="${CX}" cy="${CX}" r="${R}" stroke="${ORANGE}" stroke-width="${w}" fill="none"/>`;
const NEEDLE = (halfW, top, bottom) =>
  `<path d="M${CX} ${top} L${CX + halfW} ${CX} L${CX} ${bottom} L${CX - halfW} ${CX} Z" fill="${ORANGE}"/>`;

const MAIN = (size, rounded, scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
<rect width="64" height="64" ${rounded ? 'rx="14"' : ''} fill="${INK}"/>
<g transform="translate(${CX} ${CX}) scale(${scale}) translate(${-CX} ${-CX})">${RING(5.5)}${NEEDLE(7, 7, 57)}</g></svg>`;

const BOLD = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
<rect width="64" height="64" rx="11" fill="${INK}"/>
${RING(8)}${NEEDLE(9, 7, 57)}</svg>`;

writeFileSync(
  'src/app/icon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${INK}"/>${RING(5.5)}${NEEDLE(7, 7, 57)}</svg>\n`,
);
writeFileSync(
  'public/assets/site/icon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${INK}"/>${RING(5.5)}${NEEDLE(7, 7, 57)}</svg>\n`,
);
```

保留 78% 图形占比、16px 加粗档、apple-touch 直角底。

- [ ] **Step 4: 更新 PWA maskable 底色**

`scripts/gen-pwa-icons.mjs`：

```js
const INK = '#161D1B';
```

把所有 `PAPER` 替换为 `INK`，注释同步改为「墨色安全边与深色 body 同色」。

- [ ] **Step 5: 更新 manifest 与 layout**

`src/app/manifest.ts`：

```ts
    background_color: '#161D1B',
    theme_color: '#161D1B',
```

同步把 manifest 注释里的「四周铺骨白」改为「四周铺墨色」。

`src/app/layout.tsx`：

```ts
  appleWebApp: {
    capable: true,
    title: SITE.name,
    statusBarStyle: 'black-translucent',
  },
```

`viewport.themeColor` 已为 `#161D1B`，保持不变。

- [ ] **Step 6: 更新离线兜底 HTML**

`scripts/generate-sw.mjs` 的 `FALLBACK_HTML` 改为：

```js
  '<body style="margin:0;display:flex;min-height:100vh;align-items:center;justify-content:center;' +
  'background:#161D1B;color:#F2EEE6;font:16px/1.7 -apple-system,BlinkMacSystemFont,sans-serif">' +
  '<main style="padding:24px;max-width:32rem">' +
  '<h1 style="font-size:24px;font-weight:650;margin:0 0 12px">当前处于离线状态</h1>' +
  '<p style="color:#8FA398;margin:0 0 20px">网络连接已断开，页面暂时无法加载。恢复网络后刷新即可。</p>' +
  '<a href="/" style="display:inline-block;border-radius:9999px;background:#F2693C;color:#1B2523;' +
  'padding:10px 18px;text-decoration:none">返回首页</a>' +
  '</main></body></html>';
```

- [ ] **Step 7: 重新生成图标与 SW**

```bash
node work/gen-favicons.mjs
npm run gen:pwa-icons
node scripts/generate-sw.mjs
```

检查输出：`icon-192.png` / `icon-512.png` / `icon-maskable-512.png` 尺寸正确；maskable 为纯 RGB、无 alpha；`src/app/icon.svg` 与 `public/assets/site/icon.svg` 字节一致。

- [ ] **Step 8: 生成深色 OG 图**

使用 `mcp__magpie-image__generate_image`，参数：

```json
{
  "name": "tryworld-nav-og-dark",
  "path": "public/assets/site/og.png",
  "size": "1536x1024",
  "prompt": "A clean 1200x630 social sharing cover image for 试界导航 / TryWorld, dark charcoal green background #161D1B, subtle 36px grid lines, a simple orange compass ring with vertical needle at left, huge bold Chinese headline 尝试，即世界, small monospace English caption EXPLORE BY TRYING, three simple outlined sticker badges reading 黑客松 组队 共创, orange #F2693C and warm paper #F2EEE6 only, flat vector UI style, no photos, no gradients, no extra text. Text must be exactly: 尝试，即世界 / EXPLORE BY TRYING / 黑客松 / 组队 / 共创"
}
```

生成后把图片裁为 1200×630：

```bash
node --input-type=module - <<'NODE'
import sharp from 'sharp';
import { renameSync } from 'node:fs';
await sharp('public/assets/site/og.png')
  .resize(1200, 630, { fit: 'cover' })
  .toFile('public/assets/site/og.tmp.png');
renameSync('public/assets/site/og.tmp.png', 'public/assets/site/og.png');
NODE
```

- [ ] **Step 9: 构建并验证 PWA**

```bash
npm run build
node --test tests/design-system.test.mjs tests/app-shell.test.mjs
```

Expected: PASS；manifest 主题色为 `#161D1B`，离线兜底不含旧纸底。

- [ ] **Step 10: 审查检查点**

确认 icon.svg 两份一致、favicon 16px 仍可辨、apple-touch 直角底、maskable 安全边 80%、SW 版本哈希已更新。**不提交 git。**

---

## Task 9: 全量验证、视觉走查与文档收口

**Files:**

- Modify: `AGENTS.md` — 主题与品牌、新页面清单。
- Modify: `docs/superpowers/plans/2026-10-26-full-frontend-redesign.md:1-8` — 标记废弃。
- Verify: 全部源码与生成物。
**Interfaces:**

- Consumes: Task 1–8 的全部实现。
- Produces: 可交付的深色改版、完整验证证据、更新后的仓库说明。

- [ ] **Step 1: 确认没有 dev server 占用 3000**

```bash
netstat -ano
```

检查输出里没有 `:3000` 的 `LISTENING` 行。若有 `next dev`，先关闭；否则 `next build` 可能读到残缺的 `.next/server/app-paths-manifest.json`。

- [ ] **Step 2: 数据生成物契约**

```bash
npm run gen:check
```

Expected: PASS，三份生成物与数据源一致。

- [ ] **Step 3: Lint、类型、单元测试**

```bash
npm run lint
npx tsc --noEmit
node --test tests/design-system.test.mjs
npm run test:unit
```

Expected: 全部 PASS。这里不跑 `npm test`，因为 `out/` 可能是旧构建，构建产物测试要等 Step 4 之后。

- [ ] **Step 4: 完整静态构建**

```bash
npm run build
```

Expected: exit 0；记录 `out/index.html` mtime 与本次构建时间，后续视觉结论必须基于这次产物。

- [ ] **Step 5: 构建产物测试**

```bash
node --test tests/app-shell.test.mjs tests/community-page.test.mjs tests/design-system.test.mjs
```

Expected: 全部 PASS。

- [ ] **Step 6: 启动预览并跑完整测试**

```bash
npm run preview
```

另开终端：

```bash
npm test
```

Expected: 全部 PASS，不允许因无服务器而 skip。`npm test` 现在会同时跑到构建产物测试与 Playwright 交互测试。

- [ ] **Step 7: 三档视口人工走查**

用浏览器查看以下路径，每档截图保存到 `work/redesign/final-{390,768,1440}/`：

| 路径 | 390 | 768 | 1440 |
|---|---:|---:|---:|
| `/` | ✓ | ✓ | ✓ |
| `/community` | ✓ | ✓ | ✓ |
| `/tools` | ✓ | ✓ | ✓ |
| 一个工具详情页 | ✓ | ✓ | ✓ |
| `/decide` | ✓ | ✓ | ✓ |
| `/favorites` | ✓ | ✓ | ✓ |
| `/news` | ✓ | ✓ | ✓ |
| 一期日报 | ✓ | ✓ | ✓ |

逐项确认：

- 无横向滚动；卡片不被 Tab 栏遮住；
- body 深墨、卡片深墨但有边框层次；文字对比度达标；
- 橙色 CTA 一律墨字，不再出现橙底白字；
- 焦点环橙色且 offset 可见；
- `prefers-reduced-motion` 下贴纸/卡片不位移；
- 命令面板、筛选抽屉、移动抽屉深色可读；
- 对比表 <1024px 仍为纵向对照；
- 社区页无假表单、无死链接、诚实边界文案完整。

- [ ] **Step 8: 更新 AGENTS.md**

把「主题与品牌」章节改为以下事实：

```md
- 单主题深色站点：没有 ThemeProvider、没有 darkMode 分支；`<html>` 不加 `dark`。
- 画布 `#161D1B`，卡片 `#1B2523`，主文字纸 `#F2EEE6`，主强调橙 `#F2693C`，次强调绿 `#3E9B7A`。
- 品牌四色仍为纸 `#F2EEE6` / 墨 `#1B2523` / 绿 `#24564E` / 橙 `#F2693C`；禁紫色。
- `.ink-band` 不再是「全站唯一深底」，而是首页/资讯报头的能量舞台（深墨底 + 橙绿光晕 + 网格 + 橙色底边）。
- 分类色 safelist（4 个 `text-category-*`）保留；暗底分类色为 `create=#F2693C`、`research=#3E9B7A`、`work=#F2EEE6`、`business=#F2A07F`。
- 透明度修饰符仍只能用 5 的倍数；动态色相 safelist 逻辑不变。
- 字体仍为 Noto Sans SC 可变字体；标题默认 750，正文 400/500；等宽 caption 用系统 mono 栈，不新增字体文件。
```

在「新页面清单」补充：

```md
- `/community` 是社区理念页，使用 `.content-container` 与 `.ink-band`；招聘/活动入口未开放时不放假链接。
```

- [ ] **Step 9: 标记旧「择器」计划废弃**

在 `docs/superpowers/plans/2026-10-26-full-frontend-redesign.md` 顶部状态行改为：

```md
> 状态：已废弃（2026-11-28；从未实施，由黑客松能量风全站重设计取代）
```

- [ ] **Step 10: 最终 git diff 审查**

```bash
git status --short
git diff --stat
git diff -- src/lib/data.ts src/lib/favorites.ts src/lib/stack-share.ts src/lib/search.ts src/lib/card-sort.ts src/lib/compare.ts
```

Expected: 数据层、收藏、分享、搜索、排序、对比逻辑文件无 diff；`data/categories.json` 只允许四组 `color` 字段变化；新增/修改集中在样式、社区页、图标与测试。

- [ ] **Step 11: 交付检查点**

汇总：改了哪些文件、跑了哪些命令、哪些测试 PASS、基于哪次构建做了视觉走查、还有哪些未验证项。说明一次性部署成本：全站 HTML 字节变化会让内容派生 buildId 变化，下次部署可能需要全量重传一次（参考量级约 51 分钟），之后恢复增量上传。**不提交 git，除非用户明确要求。**
