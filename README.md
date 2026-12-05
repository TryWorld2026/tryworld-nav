# 试界 TryWorld · tryworld-nav

> 2,500+ 个 AI 工具，26 个场景，500+ 条编辑判断。\
> 不按热度排，按你要做的事找。

[线上站点](https://nav.tryworld.com.cn) · [怎么选](https://nav.tryworld.com.cn/decide) · [资讯](https://nav.tryworld.com.cn/news) · [Token 羊毛](https://nav.tryworld.com.cn/free-tokens) · [仓库](https://github.com/TryWorld2026/tryworld-nav)

![试界 TryWorld 首页：白底、大字「尝试，即世界」、下方是产品截图工具墙](docs/assets/home.jpg)

## 这是什么

试界 TryWorld 是一个 AI 工具导航站。它不追求把工具排成一个热度榜，而是尽量回答三个问题：

- **这个工具适合谁、不适合谁？**
- **同类里它和谁真的构成二选一？**
- **按「我要做的事 + 预算 + 平台」筛完，剩下哪 3 个？**

站点是纯静态导出，没有账号、没有数据库、没有广告；收藏和工具栈都只存在浏览器本机。

| | |
|---|---|
| 工具 | **2,500+** 个，26 个分类 |
| 编辑判断 | **500+** 条（约 20%），覆盖 26/26 分类的 rank 1–12 |
| 静态页 | **2600+**（2026-11-30 构建为 2637 个 HTML） |
| 资讯 | AIHOT 全量流；打开页面后客户端同步最新 100 条 |
| Token 羊毛 | **60+** 条，打开页面后经同源 Worker 同步（随 AIHOT 更新） |
| 账号 / 数据库 / 广告 | 都没有 |

## 主要入口

| 入口 | 路由 | 说明 |
|---|---|---|
| 工具 | [`/tools`](https://nav.tryworld.com.cn/tools) | 搜索、分类、标签、价格、平台、排序；筛选条件全写进 URL，刷新/分享不丢 |
| 场景 | [`/categories`](https://nav.tryworld.com.cn/categories) | 26 个场景，从「写代码」到「做视频」 |
| 怎么选 | [`/decide`](https://nav.tryworld.com.cn/decide) | 16 个任务 × 预算 × 平台 × 偏好 → 3 个候选 + 「我们没选它」的反推荐；候选池只有有编辑判断的工具 |
| 对比 | [`/compare`](https://nav.tryworld.com.cn/compare) | 由人工 `vs` 字段生成的二选一对比页，先摆事实，再并排判断 |
| 资讯 | [`/news`](https://nav.tryworld.com.cn/news) | AIHOT 资讯流 + 日报 / 周报 / 月报 / 热点；打开后客户端直连 AIHOT 同步 |
| Token 羊毛 | [`/free-tokens`](https://nav.tryworld.com.cn/free-tokens) | 每天 / 每周 / 每月可领的免费额度，按官方价折算人民币；打开后经同源 Worker 同步 |
| 收藏 / 工具栈 | [`/favorites`](https://nav.tryworld.com.cn/favorites) | 本机 localStorage；勾选 2–4 个工具生成九行对比表，可导出 Markdown / 纯文本 |
| 分享工具栈 | `/stack?ids=slug1,slug2` | 没有服务端，链接里只有明文 slug；对方打开后可一键收进自己的收藏 |

![Token 羊毛页：按每天/每周/每月分组，顶部有「已同步最新」状态](docs/assets/free-tokens.jpg)

## 技术栈

- **Next.js 15.5** App Router + **React 19** + **Tailwind CSS 3.4**，`output: 'export'` 纯静态导出。
- **Cloudflare Workers Static Assets** 部署；`wrangler.toml` 里 `name = "tryworld-nav"`，自定义域名 `nav.tryworld.com.cn`。
- **唯一的服务端端点**：`worker/index.mjs` 把 `/api/free-tokens.md` 代理到 AIHOT（对方的 `.md` 没有 CORS 头）。`run_worker_first = ["/api/*"]`，其余请求仍由 Static Assets 直接命中。
- 字体：Noto Sans SC 可变字体（SIL OFL 1.1，许可证见 `public/fonts/OFL.txt`）。按「页面模板 + 主分类」分成 **53 组**（26 个分类组 + 26 个固定模板组 + `core`），每页只下载自己那组（`data-font` + `body:has()`），53 个 woff2 合计约 **13.64 MiB**。资讯流、首页资讯、工具相关资讯、Token 羊毛、日报/周报/月报/热点等动态区域用 `<font-ignore>` 排除，每日抓取的新字不会撑大字体组；这些区域缺字时回退系统 CJK。2026-12-05 实测首访字体传输：首页 129 KiB（原 1060）、`/tools` 144 KiB（原 1075）、资讯首页 88 KiB（原 1234）、Lovart 559 KiB（原 659）；3174 页逐一对比旧切片，没有一页变重。旧的 101 个 Unicode-block 切片已删除；旧的全站 4 档频率实验会让每页都下载 4 档（工具页从 663 KiB 涨到 835 KiB），已废弃。
- 数据：`data/*.json` 在构建期读入 `src/lib/data.ts`（仅服务端），客户端只拿生成好的 `data/nav.json`、`data/search-index.json`、`data/verdict-index.json`。

## 设计

2026-11-30 完成全站浅色极简改版：

- 画布 `#FFFFFF`，正文 `#0B0B0C`，次级文字 `#6B6B70`，分隔线 `#E6E6E2`；
- 品牌橙 `#F2693C` 只做标记、焦点与 hover，正文强调用深朱 `#B8401C`；
- 没有常驻侧栏、没有底部 Tab 栏；页眉六个一级入口：工具 / 场景 / 怎么选 / 资讯 / 羊毛 / 社区；
- 内容宽度统一 1280px（`.content-container`）；标题 600，正文 400/500；
- 首页工具墙是 28 张产品截图的自动跑马灯（110 秒一轮，悬停暂停，`prefers-reduced-motion` 下停止）；
- 全部动效尊重 `prefers-reduced-motion`。

## 数据与更新

```
scripts/fetch-aihot.mjs         → data/news.json          资讯流（ETag 增量）
scripts/fetch-aihot-daily.mjs   → data/aihot-daily.json   日报 / 周报 / 月报 / 热点
scripts/fetch-free-tokens.mjs   → data/free-tokens.json   Token 羊毛
scripts/gen-verdict-index.mjs   → data/verdict-index.json 有编辑判断的客户端版本
```

- `npm run build` 的第一步就是抓取；断网时保留上一版数据并继续构建。
- **「怎么选」判断是人工维护的**，不是抓取产物；`npm run verdicts:draft` 只把候选写到 `work/`，绝不写 `data/`。
- **AIHOT 要求保留 `source` / `aihotUrl` / `originalUrl`**；本站保留并在页面展示。站点非商业、不接广告；若日后商业化，需先取得 AIHOT 书面授权。
- 构建时抓取之外，浏览器还会做两层实时同步：`/news` 直连 AIHOT；`/free-tokens` 走同源 Worker 代理（边缘缓存 5 分钟）。失败都保留构建快照。

## 快速开始

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # 抓取 + gen:all + Service Worker + 缩略图 + next build（约 8–11 分钟）
npm test           # node --test；产物断言需先 build
npm run verify     # 数据一致性 + census + 测试 + lint + 类型（提交前跑这个）
npm run lint       # eslint .
npx tsc --noEmit   # 类型检查
npm run fonts:check # 构建后：逐页核对字体组覆盖（不需要 Python）
```

**重新生成分组字体**（只在页面文字或数据变化后需要；普通构建不跑 Python）：

```bash
npx next build && npm run fonts:generate && npx next build
```

`fonts:generate` 读第一遍构建的 `out/**/*.html`，按每页的 `data-font` 收集字符并调用 fontTools 生成每组一个 woff2；`<font-ignore>` 包住的动态区域（资讯流、羊毛、日报/周报/月报/热点等）先整块移除再取字，所以每日抓取的新字不会改变字体组。第二遍构建把新字体与 `src/app/fonts.css` 打进去。提交生成物后，其他人 `npm run build` 不需要 Python。

**媒体不在 git**：`public/assets/{icons,shots,tags,news}` 与 `public/assets/thumbs` 被 gitignore。没有它们也能 dev / build / test，只是图片 404；需要真实图片时从备份还原：

```bash
npm run media:restore
```

交互测试需要先起预览服务器：

```bash
npm run preview
npm run test:interaction
```

## 目录

```
data/              抓取与人工维护的数据（git 跟踪）
src/app/           App Router 页面，全部静态导出
src/components/    页面组件；注释里写明「哪里和原站不同」
src/lib/           取数、搜索、判断、对比、导出等纯逻辑
scripts/           抓取、生成、部署、媒体备份脚本
worker/index.mjs   唯一的同源代理（/api/free-tokens.md）
tests/             node --test；解析器、Worker、搜索结果、产物断言、交互回归
docs/              设计稿与说明；docs/assets/ 是 README 截图
```

## 部署

本地：

```bash
npm run deploy              # build + 守卫 + prune + wrangler deploy
npm run deploy -- -SkipBuild
```

CI（`.github/workflows/deploy.yml`）每天定时构建并部署；媒体从 GitHub Release 的 `assets.tar.gz` 快照恢复，`npm run media:check` 会拦截「数据引用了、快照里没有」的图片。部署凭据用 `CLOUDFLARE_API_TOKEN`；细节与回滚见 [DEPLOY.md](DEPLOY.md)，媒体备份/还原见 [MIGRATION.md](MIGRATION.md)。

**为什么强调部署脚本**：`wrangler deploy` 在 PowerShell 管道下会静默卡在 `Building list of assets`；媒体缺失会让整站产品图 404；Next 的随机 buildId 会让每次部署全量重传。`scripts/deploy.ps1` 把「不用管道、媒体守卫、buildId 稳定性检查、失败重试」四件事固化了。

## 质量

- `npm test`：全量 Node 测试，含解析器、Worker 代理、搜索结果、收藏 v1→v2、筛选 URL、卡片排序、产物断言与交互回归。
- `npm run verify`：提交前门禁（`gen:check` / census / verdicts / extras / guides / classnames / lint / tsc / test）。
- axe 可访问性回归（WCAG 2.2 AA，critical / serious）与布局测试在预览服务器在线时运行；`npm audit` 当前为 0。
- CI 跑：assets:check / news 字段校验 / census / headings:check / test / lint / tsc / **build** / fonts:check；交互步骤另跑 `test:layout` / `test:a11y`，`deploy.yml` 另跑媒体校验。
- 两份「不许漂移」的实现用测试比对：`sortCards()` 与 `sortRecords()`，以及构建脚本与浏览器端共用同一个 `parseFreeTokens()`。
- 改数据后跑 `npm run gen:all`；校验用 `npm run gen:check`、`npm run verdicts:check`、`npm run census`。

## 与原站/旧版的主要差异（DEVIATIONS）

| # | 差异 |
|---|---|
| 1 | **没有账号**：原站的登录/注册是服务端能力，静态站做不了；页眉右上改为「我的收藏」，数据只在本机 localStorage。 |
| 2 | **没有常驻侧栏与底部 Tab 栏**：一级导航收敛到页眉六项，移动端走菜单面板。 |
| 3 | **浅色单主题**：没有浅/深切换；旧版的深色能量风、`.ink-band`、`.glow-*` 已删除。 |
| 4 | **工具目录是行式索引**：`/tools`、分类页、集合页用同一套 `ToolRow`；`/tools` 有完整筛选面板，分类/集合页刻意只保留排序与加载更多。 |
| 5 | **资讯改为 AIHOT 卡片流**：没有站内 `/news/{slug}` 详情页，卡片直接外链原文；日报/周报/月报每期仍是独立静态页。 |
| 6 | **新增决策层**：`/decide`（16 个任务的三选一）、`/compare`（人工 `vs` 闸门）、`/favorites` 工具栈与 `/stack` 分享回路。 |
| 7 | **搜索按任务语展开**：中文复合词拆分 + 意图词 + 覆盖率排序；筛选状态写进 URL。 |
| 8 | **唯一的服务端例外**：`/api/free-tokens.md` 的同源代理；Next 侧没有任何 request-time 路由。 |
| 9 | **PWA / 离线**：Service Worker、`/offline`、192/512/maskable 图标；不缓存 HTML，避免部署后白屏。 |
| 10 | **标志是蓝色 T 标**：用户提供的品牌图形（`public/assets/site/logo.png`）；页眉/页脚用 `logo-64.png`，PWA / favicon 由 `gen:pwa-icons` 生成。 |

## 合规与来源

- 资讯与 Token 羊毛数据来自 [AIHOT](https://aihot.news)，遵守其公开使用规则；保留来源与原文链接，不伪造。
- 本站当前为非商业、无广告；商业化前需先取得 AIHOT 书面授权。
- 工具图标与截图版权属于各工具/公司，本站仅作导航与介绍；「去官网」链接指向官方页面。
- 隐私政策：[/privacy-policy](https://nav.tryworld.com.cn/privacy-policy)。

## 文档

- [AGENTS.md](AGENTS.md)：给智能体的根指令（约束与陷阱）
- [DEPLOY.md](DEPLOY.md)：部署、回滚、媒体快照
- [MIGRATION.md](MIGRATION.md)：媒体备份与还原
- [设计稿](docs/superpowers/specs/2026-11-30-light-minimal-redesign.md)：浅色极简改版的完整规格

## 最近更新

**2026-11-30**：全站浅色极简改版；品牌名统一为「试界 TryWorld」；标志换为蓝色 T 标；资讯客户端直连 AIHOT；搜索面板重做；首页工具墙跑马灯；新增 Token 羊毛页与同源 Worker 代理；页眉六入口。

数字会随抓取变化。以 `npm run census` 与 `npm run gen:check` 的输出为准，不要手抄。
