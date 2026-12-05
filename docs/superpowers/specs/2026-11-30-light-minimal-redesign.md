# 试界 TryWorld · 浅色极简全站重设计

> **历史记录，不是当前指令。** 这份规格记录 2026-11-30 的改版决策与验收，
> 已实施并上线；当前事实以代码、测试和 `AGENTS.md` 为准。需要改版时先读代码，
> 不要把这里的日期、计数或组件清单当成现状。

> 日期：2026-11-30
> 状态：已实施并上线（版本 `3e54cfc1-ddd6-43cf-872a-77fad6498013`）
> 取代：`2026-11-28-hackathon-redesign-design.md`（深色能量风）与
> `2026-10-26-full-frontend-redesign.md`（「择器」方向，未实施）

## 0. 背景

2026-11-28 上线的深色能量风（墨绿底 + 贴纸 + 辉光 + 网格 + 终端语言）在
实际密度下读起来吵、薄、廉价：首页 4.2 屏、145 个描边、326 个圆角、
144 处橙色文字，画布与卡片的明度差只有 1.09:1。用户的原话是
「太丑了，而且没有质感，组件也垃圾」。

这一版的目标不是「再调调样式」，而是换一套视觉语法：**海报语言 → 产品语言**。
用户在三个方向里选了「极简 + 大字 + 留白」（参照 Notion / Apple）。

## 1. 不可变约束

- 静态导出：`output: 'export'`、`generateStaticParams`、sitemap/robots/manifest 不变。
- 三份生成物契约：`nav.json` / `search-index.json` v2 / `verdict-index.json` 不动。
- 客户端数据边界：客户端组件不 import `data.ts` / `tool-verdicts.ts` / `daily-data.ts`。
- 收藏 v1 兼容、`mergeFavorites` 只加不删。
- 全站 `<Link prefetch={false}>`。
- 分类色 safelist 保留；禁紫色；透明度修饰符只用 5 的倍数。
- 不新增字体文件：仍用现有 Noto Sans SC 可变字体切片。

## 2. 视觉系统

### 2.1 Token（`globals.css` `:root`）

| 变量 | 值 | 用途 |
|---|---|---|
| `--background` | `0 0% 100%` | 画布 |
| `--foreground` | `0 0% 4%` | 正文（#0B0B0C） |
| `--muted` | `60 5% 97%` | 浅灰面（搜索框、判断带、封面卡） |
| `--muted-foreground` | `240 2% 42%` | 次级文字（#6B6B70，6.3:1） |
| `--border` | `60 5% 90%` | 发丝线（#E6E6E2） |
| `--accent` | `162 44% 29%` | 免费/开源（#1C7A5E） |
| `--ring` | `15 87% 59%` | 焦点环（品牌橙） |

品牌橙 `#F2693C` 在浅底只有 2.6:1，**只做标记、焦点、hover 与装饰线**；
正文强调用深朱 `#B8401C`（5.3:1）。`globals.css` 末尾的 `.text-gongke-*`
覆盖是给旧组件兜底的浅底可读档。

### 2.2 字体

- 只有 Noto Sans SC（100–900 可变）。
- 两档字重：400 正文 / 600 标题。
- 展示标题 `clamp(54px, 9.4vw, 128px)`，`tracking-[-0.035em]`，`leading-[1.02]`。
- 区块标题 `clamp(32px, 3.4vw, 46px)`。
- 等宽只用于数字与眉标，系统 mono 栈，不引新字体。

### 2.3 形状

- 圆角三档：6（chip）/ 18（图版、封面）/ 28（大图）与 full（按钮）。
- 不用阴影做层级；唯一阴影是工具墙与详情截图的外投影。
- 线只有一种：1px `--border`。

## 3. 信息架构

### 3.1 壳层

- 页眉 68px：蓝色 T 标 + 试界 TryWorld + 工具 / 场景 / 怎么选 / 资讯 / 社区 + 收藏 + 搜索。
- **删除**常驻侧栏与底部 6 格 Tab 栏；移动端走页眉菜单（全屏白面板）。
- 删除工具分类下拉；26 个场景交给首页索引与 `/categories`。

### 3.2 首页

1. hero：眉标、128px「尝试，即世界。」、一句话、胶囊搜索、两个 CTA、工具墙（3 张真实截图）。
2. 本期选择（3 条大字号行）。
   工具墙是**自动横向滚动的跑马灯**：28 张真实截图（热门 + 最新），两张一组无缝循环，
   110 秒一轮，悬停暂停、边缘渐隐；`prefers-reduced-motion` 下停止动画并允许横向滚动。
3. 编辑判断整屏段落：`363 条判断。适合谁，也写清楚「不适合谁」。`（橙色下划线）。
4. 26 个场景索引（名字 + 数量，两列/四列）。
5. 工具索引 8 行。
6. 今日资讯 3 列。
7. 黑色收尾 CTA。

### 3.3 目录与详情

- `/tools`：84px 标题 + 胶囊搜索 + 四个筛选下拉 + **行式索引**（不是卡片墙）+ 加载更多。
- `/tools/[slug]`：面包屑 → 名字/一句话/动作 → 怎么选 → 16:9 截图 → 正文 + 右侧事实栏 → 更多。
- `/categories`：26 个场景两列索引；`/[slug]` 前 40 条行式 + 交给 `/tools?cat=`。

## 4. 组件

新增/改写：

| 组件 | 职责 |
|---|---|
| `tool-row.tsx` | 全站唯一的行式工具条目（`ToolRow` / `ToolRowHead`） |
| `home-light.tsx` | 首页七个区块（server） |
| `header.tsx` | 68px 页眉 + 移动菜单 + 命令面板接线 |
| `site-footer.tsx` | 标志 + 一行链接 + 版权 |
| `news-masthead.tsx` | token 化报头（五个资讯分区共用） |

删除：`hero.tsx`、`home-collections.tsx`、`home-decide-strip.tsx`、
`home-news.tsx`、`home-stats.tsx`、`site-sidebar.tsx`、`mobile-tab-bar.tsx`、
`mobile-nav.tsx`。

## 5. 迁移方式（已完成）

1. 先打 checkpoint（`deb3ddf`），保住深色版。
2. 用 `data-theme="light"` + 路由白名单逐页迁移：首页 → 工具/详情/场景 →
   帮我选 → 资讯/社区/收藏 → 长尾。
3. 全部迁完后把浅色写回 `:root`，删除 `ThemeBoundary`、首屏脚本与
   `[data-theme]` 分支（`70ce499`）。
4. 品牌资产换浅色：图标、favicon、PWA 三图、OG、manifest、离线兜底页。

## 5.1 资讯的运行时同步（2026-11-30 追加）

静态站原本只能保证「构建那一刻」的资讯是最新的。现在改成三层：

1. **构建时**：`scripts/fetch-aihot.mjs` 抓 `mode=all&window=7d`，按游标翻页到耗尽
   （实测 848 条 / 7 天），写 `data/news.json`。
2. **首屏**：`/news` 只序列化最新 40 条（HTML br ≈ 29 KB），无 JS 也能读；
   `/news/feed.json` 是 `force-static` 路由，输出完整数组（br ≈ 182 KB，按需加载）。
3. **挂载后**：并行拉 `/news/feed.json` 与 AIHOT `/api/v1/items`（最新 100 条），
   按 id 合并、时间倒序；`aihot-live.ts` 内置 5 分钟内存缓存与 in-flight 去重。
   首页「今日资讯」同源复用，只取最新 3 条。

失败分级（`NewsLive` 状态行）：

- 实时成功：绿点「已同步最新 · HH:MM · 共 N 条」；
- 实时失败但全量成功：橙点「已加载 N 条（实时同步失败，显示构建快照）」；
- 两者都失败：灰点「显示构建快照（同步失败，可刷新重试）」。

隐私：这是站内唯一的外部运行时请求，`/privacy-policy` 已如实披露
（AIHOT 会收到读者 IP 与浏览器 UA，不带 Cookie）。

注意：AIHOT 的边缘策略会拦截 headless 浏览器（HTTP 567），真实 Edge 实测 200；
`tests/interaction.test.mjs` 的 `realErrors()` 明确过滤 `aihot.news` 与 `ERR_FAILED`，
不把它算作本站的 console 错误。

## 5.2 Token 羊毛（2026-11-30 追加）

- `scripts/fetch-free-tokens.mjs` 在构建前抓 `https://aihot.news/free-tokens.md`
  （AIHOT 公开规则给出的机读入口；网页 /free-tokens 对程序 403），解析成
  `data/free-tokens.json`：67 条 / 每天 14、每周 1、每月 8、其他 44。抓取失败保留旧数据。
- `/free-tokens`：按频率分组；每条含额度、领取方式、能用在、门槛、有效期、截止、
  核实日期与提供方官方链接；详情默认折叠，列表两列扫读。
- 来源：页面写「数据来源：AIHOT（仅作整理）」，**不链 AIHOT**；数据保留
  `sourceUrl` / `sourceMd`，遵守其「不得删除来源与 canonical」的规则。
- 入口：页眉第六项「羊毛」、移动菜单、页脚、sitemap 均已接入。

## 5.3 Token 羊毛实时同步（2026-11-30 追加）

- 为什么不能像资讯一样直连：`https://aihot.news/free-tokens.md` **没有**
  `Access-Control-Allow-Origin`，浏览器直连被 CORS 拦下（实测 `TypeError: Failed to fetch`）。
- 同源代理：`worker/index.mjs` 只处理 `/api/free-tokens.md`，服务端转发 AIHOT
  的 Markdown，边缘缓存 5 分钟；上游失败返回 502。`wrangler.toml` 用
  `run_worker_first = ["/api/*"]`，其余请求仍由 Static Assets 直接命中，
  页面依旧是 `output: 'export'` 的纯静态产物。
- 一份解析器：`src/lib/free-tokens-parse.ts`（零 import）同时被构建脚本
  `scripts/fetch-free-tokens.mjs` 与浏览器实时层使用，字段规则不会漂移。
- 页面：`FreeTokensView` 首屏渲染构建快照；挂载后请求 `/api/free-tokens.md`，
  成功则整页替换并显示「已同步最新 · HH:MM」，失败保留快照并说明。
  5 分钟内存缓存 + in-flight 去重，8 秒超时。
- 隐私：Token 羊毛的请求由本站 Worker 转发，AIHOT 收到的是 Worker 的 IP/UA，
  不是读者浏览器 IP；隐私政策已同步写明。

## 6. 验证

- `npm run build` 通过；`npm test` **187/187**。
- 390 / 768 / 1024 / 1440 无横向溢出；控制台无错误。
- 线上：首页与 `/tools` 均为白底、`data-theme` 为 null、200。

## 7. 已知债务

- `tailwind.config.ts` 的 `gongke.*` 与分类色仍是深色派生档（旧组件兜底用）；
  新页面不依赖，后续可清。
- `.ink-band` / `.sticker` / `.glow-*` / `.grid-texture` 仍是遗留类。
- `docs/superpowers/baseline/urls.txt` 是旧设计的 URL 基线，可重录。
- `AGENTS.md` 已同步浅色约定；`COORDINATION.md` 是 2026-10-17 的一次性分工板。
