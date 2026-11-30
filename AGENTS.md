# AGENTS.md

This file provides guidance to Codex (claude.ai/code) when working with code in this repository.

## 项目

「试界导航」(tryworld-nav)：AI 工具导航站，2081 个工具 / 26 个分类 / 2642 个预渲染页面。
Next.js 15.5 App Router + React 19 + Tailwind 3.4，**纯静态导出**，部署到 Cloudflare Workers
Static Assets。<https://nav.tryworld.com.cn>

## 常用命令

```bash
npm run dev                 # next dev，不跑抓取脚本
npm run build               # 抓 AIHOT → llms-full → gen:all → sw → next build（8–11 分钟）
npm run lint                # eslint .（不是 npx eslint src —— 那是解析不到 executable 的旧坑）
npx tsc --noEmit            # 类型检查，CI 里单独一步
npm test                    # node --test，全部测试
npm run test:unit           # news / fetch-aihot / search / favorites / filter-url（不含交互与产物）
npm run test:interaction    # Playwright 交互回归，需先起服务器，否则自动 skip
npm run preview             # npx serve out -l 3100（interaction 测试默认连这个地址）
npm run census              # 重算数据口径（覆盖率、pricing 分布、死引用、媒体文件数）
npm run gen:all             # 重算客户端用的 nav.json / search-index.json / verdict-index.json（改了数据就跑）
npm run gen:check           # 校验上面三份生成物是否与数据源一致（CI 用）
npm run gen:verdicts        # 只重算 verdict-index.json（改了「怎么选」判断后）
npm run gen:thumbs          # 生成缩略图（可选，未生成时页面回退原图）
npm run gen:pwa-icons       # 从 icon.svg 重新生成 192/512/maskable 图标
npm run verdicts:check      # 校验「怎么选」判断数据的 schema
npm run verdicts:draft      # 从 prose 抽价格/场景候选到 work/verdict-drafts.md（人工审阅）
npm run deploy              # build + 守卫 + prune + wrangler deploy
```

**跑单个测试文件 / 单条用例：**

```bash
node --test tests/news.test.mjs
node --test tests/search.test.mjs
node --test --test-name-pattern="北京时间" tests/news.test.mjs
node --test --test-name-pattern="汉堡菜单" tests/interaction.test.mjs   # 需先 npm run preview
```

**不要用 `npx eslint src`**，用 `npm run lint`。测试用 `node --test`，没有 jest/vitest 依赖。
`work/` 与 `public/sw.js` 已在 eslint ignore 里（一次性分析脚本与生成产物）。

### 2026-10-18 新增的两份**生成物**（改数据后必须重跑）

客户端组件不能 import `@/lib/data`（那会把 2081 条目录打进 layout chunk，
每个页面白付约 182 KB br）。所以把客户端真正需要的东西抽成两份生成物：

| 文件 | 生成脚本 | 内容 | 体积 | 谁用 |
|---|---|---|---|---|
| `data/nav.json` | `scripts/generate-nav.mjs` | 26 分类 / 5 推荐（href 构建期解析好）/ 9 标签 | 5 KB（br 1.4 KB） | 页眉、移动抽屉、侧栏、搜索面板、页脚 |
| `data/search-index.json` | `scripts/generate-search-index.mjs` | 2081 条 v2 紧凑 wire（分类/标签/关键词/平台都是共享字典 ID，平台用 bitmask，价格 0–4，更新时间 Unix 日序） | 221 KB（br 58.5 KB） | 命令面板、`/tools` 筛选、`/tools` 与分类页/集合页的卡片、资讯的「站内收录」chip |
| `data/verdict-index.json` | `scripts/gen-verdict-index.mjs` | **363 条人工判断**的客户端版本：判断原文 + 名称/图标/分类/标签/价格档/平台/更新时间/目录序号 | 214 KB（br 约 55 KB） | 只有 `/decide` 与 `/favorites` 两条路由加载 |

> 第三份是 2026-10-23 加的。判断原文住在 `src/lib/tool-verdicts.ts`（3000 行 TS 常量），
> 客户端不能 import 它，也不能 import `@/lib/data`，所以只能生成一份 JSON。
> **改判断后必须跑 `npm run gen:verdicts`**（已并入 `gen:all` / `gen:check`）。
> `generatedAt` 取「条目里最大的 `checkedAt`」，不读墙钟 —— 否则构建产物每天都不一样。

- 两者都**进 `contentBuildId()` 的输入清单**（`next.config.mjs`），否则「只改了索引」
  不会换 buildId，浏览器缓存会命中旧 chunk。
- `data/search-index.json` 的 `keywords` 由 `src/lib/search.ts` 里的 `LEXICON` 扫 prose 得到，
  生成脚本还有一道 `MAX_DF=300` 的文档频次上限——出现超过 300 次的词（营销、报告、识别）
  对排序是噪音、对体积是灾难，会被整体剔除。
- **索引是 v2 wire，不能直接当 `SearchRecord[]` 用**。行是定长位置元组
  `[slug, name, desc, iconExt, [catId], [tagId], [kwId], priceCode, platformMask, unixDay?, hasExt?]`，
  `as unknown as` 也能编过但全站会读到数字（`c`/`t` 是字典下标、`pl` 是 bitmask 整数）。
  必须走 `decodeSearchIndex()`（`src/lib/catalog-index.ts` 已封好 `CATALOG_INDEX` / `CATALOG_BY_SLUG` / `DATA_EPOCH`）。
- **`u` 是 Unix 日序不是毫秒**（`new Date(r.u)` 会得到 1970），且**可选**（`pokecut` 缺）。
- **改完 `data/tools.json` / `featured.json` / `tags.json` / `categories.json` 一定要跑
  `npm run gen:all`**，否则页面上的分类名与搜索结果是旧的。CI 的 `gen:check` 会拦。

### 收藏（`/favorites`）—— 本机，不是账号

- 存储键 `tryworld:favorites`，**v2 结构** `{version:2, items:[{slug,name,description,icon,category,addedAt}]}`。
- **必须兼容 v1**（纯 `string[]`，2026-10 之前写入的）：`lib/favorites.ts` 的 `parseStore`
  读到数组会转成只带 slug 的条目，下次写入自动升级。改动这里务必保留这条路径，
  否则老用户的收藏会被静默清空。
- 全站唯一入口：页眉右上「我的收藏」、侧栏、页脚、页眉分类下拉底部、移动抽屉。
  详情页的「添加收藏」通过 `tryworld:favorites-changed` 自定义事件与收藏页联动
  （`storage` 事件只在跨标签页触发，同 tab 内不生效）。
- 数据不上传、不需要账号，隐私政策里如实写明。
- **2026-10-23 起它是「我的工具栈」**，不只是列表：勾选 2–4 个 → 九行固定顺序的
  对比表（`lib/stack-export.ts` 的 `buildStackCompareRows`）→ 导出 Markdown / 纯文本。
  三条纪律：
  1. 对比表**只摆事实与判断原文**，不写「谁更好」、不排序；
  2. 缺数据写 `—` / 「未写判断」，不留空、不推测；
  3. 新鲜度以 `DATA_EPOCH` 为参照点，**不读 `Date.now()`**（否则产物每天变）。
  导出是纯函数（零 import），`tests/stack-export.test.mjs` 守着格式与 v1 兼容。
- **分享回路（`/stack?ids=…`）**：`/favorites` 的「分享链接」复制一条
  `/stack?ids=slug1,slug2`，收件人打开由浏览器用 `catalog-index` + `verdict-index`
  现场还原清单，并能一键收进自己的收藏（`lib/favorites.ts` 的 `mergeFavorites`）。
  三条不能改错的约束：
  1. **没有服务端，也没有短链**。链接里就是明文 slug 列表（`lib/stack-share.ts`
     零 import，`normalizeSlugs` 是编码与解码**共用**的清洗路径：小写 kebab-case、
     去重、上限 40 —— 外部链接被截断/被改过时只会少卡片，不会渲染脏地址）。
  2. **`/stack` 必须 `robots: noindex`**，且不进 `sitemap.ts` —— 内容全由查询参数
     决定，收录只会抓到一个空壳。
  3. `mergeFavorites` **只加不删**：对方链接里有一半是你已有的工具时，点保存
     不该把已有收藏清掉（`toggleFavorite` 的语义是「切换」，这里不能用它）。
- **对比表只有一处实现**（`src/components/stack-compare-table.tsx`）：`/favorites` 与
  `/stack` 共用。九行固定顺序来自 `lib/stack-export.ts` 的 `STACK_COMPARE_ROWS`，
  **只摆事实与判断原文**，缺数据写 `—` / 「未写判断」。
  - **≥1024** 是三列表格；**<1024 改成「每个工具一节」的纵向对照**，不要用横向滚动：
    390px 下三列表格的第二列（对手）会被整块切出屏幕，而并排对比的价值就是同时
    看到两列 —— 这个坑 `/compare` 在 2026-10-22 已经踩过一次。
  - **2–4 个工具时才出表**：`/stack` 里这时也**不再重复铺一遍同样的卡片**，
    只留一行「逐个看详情」的链接；1 个或 >4 个才回落到卡片清单。
- **条件本身也要能分享**：`/decide` 结果头有「复制这组条件」（复制当前 `location.href`，
  条件已经在 URL 里）。这一站最自然的传播单位是**一组条件**，不是单个工具页。


### 「怎么选」判断数据（`src/lib/tool-verdicts.ts`）

- **人工维护，不是抓取产物**。字段：`bestFor / notFor / diff / vs / price / confidence`。
- 当前 **363 条 / 2081（17.4%）**，覆盖 26/26 分类的 rank 1–12。
- 详情页的 `<ToolVerdict>` **不再「没有条目就整块不渲染」**（2026-10-22 改）：
  没有人工条目的页面降级成**「目录事实」版** —— 同类规模 + 免费占比 +
  同类里已有人工判断的 3 个（按 slug 哈希错开起点，否则 336 个图像类页面会
  推荐同样三个）+ 收录快照超过一年时的明示。徽章如实写「目录事实」而不是
  「编辑判断」。**降级块不写任何「适合/不适合」推断句** —— 那需要人工判断，
  编造一条比不写更伤信任。
- **`vs` 字段是 `/compare` 的语义闸门**：只有编辑亲手写下 `vs` 的组合才会生成
  对比页。共享分类标签是必要条件、远不是充分条件（按「同分类 + 两边都有判断」
  排出来的第一名是「Lovart vs Seko AI」—— 设计工具 vs 视频工具，没人会二选一）。
- 为什么必须人工：这里写的是缺点、同类对比、起价，编造一条比不写更伤信任。
  `scripts/draft-verdicts.mjs` 只把候选写到 `work/`，**绝不写 data/**。
- 新增条目跑 `npm run verdicts:check`：它会校验 slug 存在、日期不是未来、长度上限等。

### `/decide`（帮我选）—— 全站唯一的决策页

> 2026-10-23 新增。它是这一站「为什么值得用」的落点，改动前先读
> `work/product-thesis-2026-10-23.md` 与 `src/lib/decide.ts` 顶部注释。

- **候选池只有 363 条有判断的工具**，页面上明说「2081 个里我们写了 363 个」。
  不要把 1718 个没有判断的工具混进来 —— 那等于用目录顺序冒充判断。
- 16 个任务（`DECIDE_TASKS`）各自映射到一个**真实分类 slug**，
  `tests/decide.test.mjs` 会校验 slug 存在。
- 硬筛三维：预算（`完全免费` 不含 freemium）、平台（**网页版算可用**，见
  `PLATFORM_MATCH`）、任务。偏好只加分。
- 排序：**主分类命中优先**（`cats[0] === task.category`）→ 打分 → 目录排位 → slug。
  主分类优先这一条是 2026-10-23 的实测修复：只按分数排时，「做视频」的第三名
  会是一个主做聊天、顺带挂了视频标签的工具。
- **页面上不出现分数**，只出现依据；底部 `<details>` 把规则逐条写明。
- 反推荐（「我们没选它」）的原因必须由硬筛结果反推，不许臆断。
- 条件是 URL 态（`?task=&budget=&plat=&taste=`），`replaceState` 写入、`popstate` 回填，
  首屏必须是默认态（否则 hydration 报错）。
- 空的 `/favorites` 与首页决策条都指向这里；导航五处入口（页眉/侧栏/移动 Tab/抽屉/页脚）。

### PWA 与离线

- `public/sw.js` 由 `scripts/generate-sw.mjs` 生成（经典脚本，零 import），
  `npm run build` 里会跑。编译期版本号是**模板内容哈希**（不是随机），所以没改逻辑时
  不会留下无意义的 diff。
- 策略：`_next/static` / `/fonts/` / `/assets/thumbs/` cache-first；导航 network-first，
  失败回退 `/offline`，再失败用内联兜底 HTML。**不缓存 HTML**（页面写死 buildId，
  缓存旧 HTML 会在部署后白屏）。
- `src/components/sw-register.tsx` 只在 `https:` 下注册，本地 http 不注册。
- 图标三张（192/512/maskable）用 `scripts/gen-pwa-icons.mjs` 从 `icon.svg` 生成，
  **进 git**（`public/assets/site/` 未被 gitignore）。

---

## 架构

### 静态导出的硬约束


`next.config.mjs` 设 `output: 'export'`：**没有服务端**。任何路由碰到
`searchParams` / `cookies()` / `headers()` / Node 内建模块都会让构建失败。

> **唯一例外（2026-11-30）**：`worker/index.mjs` 在 Cloudflare 边缘代理
> `/api/free-tokens.md`（把 AIHOT 的 Token 羊毛 Markdown 转成同源响应，绕开
> 对方的 CORS 限制）。`wrangler.toml` 用 `run_worker_first = ["/api/*"]`，
> 其余请求仍由 Static Assets 直接命中；Next 侧没有任何 request-time 路由，
> `npm run build` 依旧是纯静态导出。

- 客户端筛选读 `location.search`，见 `src/components/tools-explorer.tsx` 的 `useUrlFilter`。
- 动态路由（`/tools/[slug]`、`/news/daily/[date]` 等）必须导出 `generateStaticParams`。
- `src/app/sitemap.ts`、`src/app/manifest.ts`、`src/app/robots.txt/route.ts` 需要
  `export const dynamic = 'force-static'`，否则 Next 会当成请求期路由而不产出文件。
- `images.unoptimized: true`：没有 Node 图片优化器，`next/image` 直接输出原图。

### 数据流

```
data/*.json  →  src/lib/data.ts  →  页面 / 组件
             →  src/lib/daily-data.ts  →  /news/daily|weekly|monthly|hot
```

- **`src/lib/data.ts` 是唯一取数入口**，把 JSON 读成内存表并导出 `Map`（`toolBySlug` 等）。
  它约 7 MB，**绝不能进客户端 bundle**。
- 两个防泄漏的拆分：
  - `src/lib/tags.ts` —— `ToolMiniCard` 在客户端渲染，只需要 3 KB 的 `tags.json`，
    所以它直接 import tags 而不是 `lib/data`。
  - `src/lib/daily-data.ts` —— 2 MB 日报数据只给服务端组件。
- `data/tool-extras.json`（14 MB prose）只被 `extrasBySlug()` 读取，烘焙进各页 HTML。
- 所有 `/assets/…` 路径走 `src/lib/assets.ts` 的 `asset()`，它按 `NEXT_PUBLIC_ASSET_BASE`
  拼接媒体主机（为将来迁到 R2 留的开关，当前未启用）。

### 卡片数据：`card.ts` / `card-server.ts` / `card-sort.ts`

同一张 `ToolMiniCard` 有两种数据来源，收敛到 `CardTool` 这个**结构子集**：

| 文件 | 职责 | 谁能 import |
|---|---|---|
| `src/lib/card.ts` | `CardTool` 类型 + `cardFromRecord()`（从索引转换，补 `asset()`） | 客户端安全 |
| `src/lib/card-server.ts` | `cardFromTool()`（从 `tool-extras` 补价格/平台/更新时间） | **server-only** |
| `src/lib/card-sort.ts` | `sortCards()` + `freshLabel()`，**零 import** | 两端 + node 测试 |

**五个 `ToolMiniCard` 调用点必须全部过转换函数**（首页 / 分类页 / 集合页 /
详情页「更多AI工具」走 `cardFromTool`，`/tools` 走 `cardFromRecord`）。
裸 `Tool` 没有 `price` / `platforms` / `updated`，卡片底部那条「可比较的事实」
会**整块不渲染且不报错** —— 2026-10-22 的实测缺陷就是四个调用点漏了转换，
同一张 Lovart 卡在 `/tools` 有「Web · iOS +1 · 1 个月前更新」，在其他 37 个页面没有。

`sortCards()` 与 `search.ts` 的 `sortRecords()` 是**两份实现**（`CardTool` 只有
五六个字段，而 `sortRecords` 要九个 —— 为了借它伪造九个字段的假记录，一旦被
`filterRecords` 读到就会以「看起来像真数据」的方式出错）。两份必须同步，
`tests/card.test.mjs` 把两者在真实数据前 60 条上的顺序**逐项比对**，漂移了测试先红。

### 零 import 的三个文件（Node 原生 TS 解析的硬约束）

`src/lib/search.ts` / `src/lib/card-sort.ts` / `src/lib/compare.ts` 刻意保持**零 import**：
它们被 `node --test` 直接 import，而 Node 的原生 TS 解析**要求相对 import 带扩展名**，
TSC 的 `moduleResolution: bundler` 又不接受 `.ts` 后缀。两边都要成立，唯一做法是
让被测试的文件零依赖 —— 需要的数据由调用方传入（见 `comparePairs(verdicts, ctx)`）。

### 内容容器：`.content-container`

**全站只有一个内容宽度 token**，定义在 `src/app/globals.css` 最末尾：
`max-width: 1280px`，移动 1rem / ≥1024px 2rem 内边距。

它**刻意放在所有 `@layer` 之外**——`@layer components` 的优先级低于 `@layer utilities`，
而 Tailwind 的 `px-*` / `max-w-*` 都在 utilities 里，会覆盖掉它。第一次改完实测宽度
纹丝不动就是这个原因。新页面直接用 `.content-container`，不要再造容器。

（`globals.css` 里的 `.brand-container` 是原站遗留的 1536px 容器，现已无调用点，
只是尚未删除。）

### Tailwind 两个静默失效的坑

1. **透明度修饰符必须是默认刻度里的值**（0,5,10,…,100）：`border-foreground/8`、
   `bg-background/92` 这类值**不产出任何 CSS**，那条边框/底色会直接消失，控制台也不报错。
   要么改成 `/10`、`/90`，要么用方括号写任意值 `bg-foreground/[0.03]`（代码里两种都在用，
   但普通修饰符别写非 5 的倍数）。
2. **`text-*` 色相类是运行时拼的**，扫描器看不见，所以 `tailwind.config.ts` 的 `safelist`
   用正则放行 22 色相 × 4 档——改分类色板前先看那段注释。

### 主题与品牌

- **2026-11-30 起是单主题浅色站点**：没有 `ThemeProvider`、没有 `darkMode` 分支、没有 `data-theme` 切换；浅色就是默认。
- 画布 `#FFFFFF`，正文 `#0B0B0C`，次级文字 `#6B6B70`，分隔线 `#E6E6E2`；品牌橙 `#F2693C` 只做标记、焦点与 hover，**正文强调用深朱 `#B8401C`**（橙在浅底只有 2.6:1）。
- 色板经 `globals.css` 的 HSL 变量 → `tailwind.config.ts` 的 `hsl(var(--x))` 映射，所以用 `bg-background` / `text-foreground` / `border-border`，不要写死 hex。
- 品牌四色仍为纸 `#F2EEE6` / 墨 `#1B2523` / 绿 `#24564E` / 橙 `#F2693C`；禁紫色。
- Tailwind 顶层 `orange` 别名映射品牌橙 `#F2693C`；`bg-orange` / `text-gongke-orange` 都指向品牌橙。
- `.ink-band` / `.sticker` / `.glow-*` / `.grid-texture` 是上一版深色能量风的遗留类，**新页面不要再调用**；`globals.css` 末尾的 `.text-gongke-*` 覆盖是给未迁移旧组件兜底的浅底可读档。
- 分类色 safelist（4 个 `text-category-*`）保留；`tailwind.config.ts` 里的分类色仍是暗底派生档，旧组件在用，新页面不依赖它。
- 透明度修饰符仍只能用 5 的倍数；动态色相 safelist 逻辑不变。
- 字体仍为 Noto Sans SC 可变字体；标题默认 600（大标题 `tracking-[-0.035em]`），正文 400/500；等宽 caption 用系统 mono 栈，不新增字体文件。
- **壳层**：页眉 68px，五个一级入口（工具 / 场景 / 怎么选 / 资讯 / 社区）+ 收藏 + 搜索；没有常驻侧栏、没有底部 Tab 栏；移动端走页眉的菜单面板。分类下拉已删除，26 个场景交给首页索引与 `/categories`。

### 标志：导航站用**子品牌图形**，不是母品牌 tw 主标

2026-10-23 起全站标志是**罗盘**（`src/components/nav-mark.tsx`），不是试界的 tw 连写主标。
**这不是违规改动，不要改回去。**

母品牌主标（唯一几何在品牌包 `assets/identity/mark.json`）已用在作者的个人网站上，
导航站需要与它区分。试界品牌规范《标志与子品牌》明确写着：

> 主标直接复用；**子品牌允许独立图形与联合署名**……保持简洁、单色成立、轮廓清楚、
> 圆润转折；**不强迫所有产品都变成 tw 字母变体**。

所以：
- **主标几何仍然只属于 `mark.json`** —— 任何人不要描摹或重绘它；本仓库也不再有它的副本
  （旧的 `src/components/site-logo.tsx` 已删除，因为它已用于别处、留在这里是死代码）。
- 罗盘是导航站的子品牌图形：`圆环 + 纵向长菱形针`，viewBox 48，
  `NavMark`（≥32px，strokeWidth 4.5）与 `NavMarkBold`（16px favicon 专用，6.5）两档。
- **尺寸与字号成固定比例 0.75**，不要单独跳档：hero 里曾经是「40px 图形 + 36px 字」，
  图形比站名还高、视觉重心倒向图标。
- 四档视口实测比例：390→0.78 / 768→0.75 / 1440→0.75 / 1920→0.75。

被排除的方案（都实测过 16px，`work/logo-explore/` 有对比图）：
**45° 斜箭头**读成「外链」（= 离开本站）；**斜指针**读成「禁止」符号；**单向朝上的针**
像「播放/上传」；**四角星**是 AI 通用装饰、无语义；**无环纯菱形**只剩一条竖缝。
纵向布局是刻意选择 —— 它同时避开「禁止」与「播放」两种误读。

图标母版 `src/app/icon.svg`（与 `public/assets/site/icon.svg` 必须一致），
`favicon.ico` 的 16px 档用加粗版、32/48/64 档用主图形。两处踩过的坑写在
`work/gen-favicons.mjs` 顶部：**图形占画布 78%**（不是 59%，否则 16px 下缩成一点）、
**apple-touch 必须直角底**（iOS 自己加圆角，再画一次会出现双层圆角缝）。

### buildId 与部署

`next.config.mjs` 的 `contentBuildId()` 用 `src/` + 指定数据文件 + 配置算 sha256 前缀。
**这不是洁癖**：Next 默认的随机 buildId 会写进每个 HTML，导致 4255 个文件字节全变，
Cloudflare 按内容哈希判定就得全量重传（实测 51 分钟）。内容派生的 buildId 让没变的
文件不上传（实测 24 秒）。

- 改 `contentBuildId()` 的输入清单要同时考虑：**进页面的必须算，每次构建都变的必须排除**
  （`data/aihot-meta.json` 的 `fetchedAt` 已被显式排除，`aihot-daily.json` 里的
  `fetchedAt` 用字符串替换剥掉）。
- **本地部署**用 `scripts/deploy.ps1`，**不要手敲 `npx wrangler deploy`**：脚本固化了
  「不用管道（会静默卡死在 Building list of assets）」「媒体守卫（<4000 文件即中止）」
  「buildId 稳定性检查」「失败重试」四件事。详见 `DEPLOY.md`。
- 媒体（`public/assets/{icons,shots,tags,news}`，约 4000 文件）**不在 git**。
  Workers Static Assets 每次部署整体替换清单，所以 CI 部署前必须先恢复完整媒体：
  `.github/workflows/deploy.yml` 用 GitHub Release 的 `assets.tar.gz` + `actions/cache`
  恢复，并跑 `npm run media:check` 防止旧快照把新工具的图片打成 404。

### AIHOT 数据管线

`npm run build` 的前三步就是抓取，正常构建不需要手动跑：

```
scripts/fetch-aihot.mjs        → data/news.json        （资讯流，ETag 增量）
scripts/fetch-aihot-daily.mjs  → data/aihot-daily.json （日报/周报/月报/热点，按日期增量）
scripts/generate-llms-full.mjs → public/llms-full.txt  （8 MB，gitignore）
```

- **抓取失败不阻断构建**：有历史数据时警告 + `exit 0`，只有既抓不到又没有历史数据才 `exit 1`。
- 接口是 `https://aihot.news/api/v1`（旧接口与旧域名已于 2026-10-31 停服）。
- AIHOT《公开使用规则》要求保留 `source` / `aihotUrl` / `originalUrl` 三个字段并展示，
  **不能删也不能伪造**。`.github/workflows/ci.yml` 有一道字段形状检查守着这点。
- 站内没有 `/news/{slug}` 详情页；资讯卡片直接外链原文。

### 时间与本地化

所有时间按 `Asia/Shanghai` 格式化，一律走 `src/lib/news.ts` / `src/lib/news-period.ts`
的 `Intl` 函数，**不要 `iso.slice(0,10)`**——那是 UTC 日期，北京时间下会差一天且页面上看不出来。

`YYYY-MM-DD` 形式的日期键（日报 `date`、周报 `periodStart`）是「北京日历日」，
手工拆 Y/M/D，不要 `new Date('2026-10-17')`（按 UTC 午夜解析）。

### 组件约定

- `src/components/` 里的组件多是从原站复刻的，注释普遍写明「哪里与原站不同」「为什么」。
  改之前先读注释，很多地方看起来冗长但都是踩过的坑（见 README 的 DEVIATIONS 表）。
- 动效全部尊重 `prefers-reduced-motion`：`globals.css` 有全局降级规则，
  `.reveal` / `.page-enter` 另有自己的兜底。
- 滚动入场用 `<Reveal>`（`IntersectionObserver`），不要用纯 CSS `animation`——
  静态导出下首屏之外的动画会在读者滚到之前就跑完。
- 根目录的 `COORDINATION.md` 是 2026-10-17 与 Codex 并行开发时的一次性分工板，
  **不是长期约定**；除非用户再次安排并行协作，否则以本文件为准。

## 新页面清单

1. `export const dynamic = 'force-static'`（若需要）
2. `...canonical('/path')` 合并进 `metadata`
3. `src/app/sitemap.ts` 里登记
4. 用 `.content-container` 而不是自造宽度
5. 移动端底部预留 `pb-tabbar`（全局已有，新容器别覆盖掉）
6. `/community` 是社区理念页，使用 `.content-container` 与 `.ink-band`；招聘/活动入口未开放时不放假链接。

## 验收标准

`npm run lint` / `npx tsc --noEmit` / `npm test` / `npm run build` 全过。
CI（`.github/workflows/ci.yml`）跑 assets:check / news 字段校验 / census / test /
lint / tsc / **build**——其中 build 是**检查而非部署源**，它在无媒体的检出上跑，
抓的是 lint 与 tsc 抓不到的预渲染错误。

## 容易踩的坑（按出现频率）

| 现象 | 原因 |
|---|---|
| 某条边框/底色"没生效" | 用了 `/8`、`/92` 这类非法透明度修饰符，CSS 根本没生成 |
| 宽屏下内容被拉到 1728/2368px | 漏了 `.content-container`，或自造了容器 |
| 手机上一半页面被推出屏幕 | flex 子项缺 `min-w-0`（默认 `min-width:auto`），或 `grid` 没写 `grid-cols-1` |
| 改完 `.content-container` 宽度纹丝不动 | 规则被放进了 `@layer`，被 utilities 覆盖 |
| 构建 exit 1，报 `Failed to build /page` | 单页导出超过 60s，通常是本机负载问题，**重试即可**，不是代码错误 |
| 部署要传 700 MB / 50 分钟 | `contentBuildId()` 的输入混进了每次都变的东西 |
| 日期差一天 | 用了 `slice(0,10)` 或 `new Date('YYYY-MM-DD')`，没走 `Asia/Shanghai` 格式化 |
| **`next build` 报 `Invariant: no direct app page entry found for /icon.svg`** | **本机同时跑着 `next dev`**：dev 会覆盖 `.next/server/app-paths-manifest.json`（只剩几条），build 拿这份残缺清单去解析就崩。报错文本完全误导。**跑 build 前先确认没有 dev 在跑**（`netstat -ano \| grep :300`），或 `rm -rf .next` 后重试 |
| **`Functions cannot be passed directly to Client Components`** | 把函数当 prop 传给 `'use client'` 组件。**这是构建期错误**（`Generating static pages` 阶段），不是运行时警告；且只在「有数据的那一页」炸，本地 `next dev` 可能看不出来。传数据（`Map<slug, T>`）而不是渲染函数 |
| **卡片底部那行价格/平台/新鲜度不显示也不报错** | `ToolMiniCard` 收到裸 `Tool`（没有 `price`/`platforms`/`updated`）。必须过 `cardFromTool()` 或 `cardFromRecord()` |
| **`node --test` 报 `Cannot find module './xxx'`** | 被测试的 `src/lib/*.ts` 里写了无扩展名的相对 import。Node 原生 TS 解析要求带扩展名，而 TSC 的 bundler 解析不接受 `.ts` 后缀 —— 被测试的文件必须**零 import** |
| **「验收」报出一个实际不存在的缺陷** | 读了**旧的 `out/`**。这个仓库的产物会被反复重建，拿旧构建下结论会浪费一整轮修复。**验收结论必须标明基于哪次构建** —— 判据是 `ls -la out/index.html` 的 mtime 与 `git log -1` 的时刻对比 |
| **页面上写了条件性承诺但对应结构不存在** | 文案与条件渲染脱钩（实测三处：`/news` 来源数、`/collections`「六个代表工具」、`/compare`「先看事实差异」）。**判据是「这句话是否描述页面上有什么」，不是「它是不是文案」** —— 凡是「先看 X」「下面有 Y」「每张卡上是 Z」这类描述页面结构的话，旁边必须有对应的条件渲染或数据断言。`npm test` 测不到它，唯一可行的防线是**承诺与渲染写在同一个文件里**（所以这类文案**不要**抽进 `data/`）。反例：`tool-verdicts.ts` 的 `bestFor`/`notFor` 抽在数据里是**安全**的，因为它们描述工具本身、不描述页面结构 |
| **`/tools` 右栏只剩搜索框，工具网格被推到整条左栏之后** | 右栏的 `</div>` 提前闭合，结果头与网格落到了两栏 grid 外面。**TSC、eslint、build 全都不报错** —— JSX 标签是配平的，只是层级错了。2026-10-23 实测：1440 首屏一张卡都看不到，`grid.getBoundingClientRect().y` 从 466 变成 1128。判据是**测量**而不是肉眼：卡片的 y 坐标必须小于左栏高度 |
| **对比表里一个价格被渲染成两条列表**（`$20 / 月` → `$20`、`月`） | 用「字符串里有没有 `LIST_SEP`」决定要不要拆多行。判据必须是**字段语义**（只有 平台/适合/不适合 是多值），不是字符巧合 |
