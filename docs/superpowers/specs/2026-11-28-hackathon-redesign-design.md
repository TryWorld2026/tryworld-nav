# 试界导航 · 黑客松能量风全站重设计 — 设计 Spec

> 日期：2026-11-28
> 状态：已批准（用户确认：纯 A 方向 / 做法一主题层反转 / 全站范围）
> 取代：`docs/superpowers/plans/2026-10-26-full-frontend-redesign.md`（「择器」方向，未实施，已废弃）

## 0. 背景与目标

试界 TryWorld 社区正式启动（公众号文章《尝试，即世界：一个宁夏青年 AI 共创社区的起步》）。导航站（tryworld-nav）是社区的「工具底座」，本次改版让它：

1. **视觉焕新**：从暖纸墨绿体系切换为黑客松能量风（深墨底 + 橙绿撞色 + 终端/贴纸语言）——品牌色不变，界面语言彻底更换；
2. **理念对齐**：全站叙事与社区座右铭「尝试，即世界。Explore by Trying.」对齐；
3. **社区入口**：新增 `/community` 页（无招募入口，内容口径诚实、与公众号一致）。

## 1. 不可变约束（继承自 AGENTS.md，违反即回归）

- 静态导出行为：`output: 'export'`、`generateStaticParams`、sitemap/robots/manifest、`force-static` 全部保持。
- 三份生成物契约：`nav.json` / `search-index.json` v2 / `verdict-index.json` 序列化格式不动，`gen:check` 必须绿。
- 客户端数据边界：客户端组件只 import `catalog-index` / `verdict-index` / `nav.json`，**不得 import `data.ts` / `tool-verdicts.ts` / `daily-data.ts`**。
- 零 import 文件（`search.ts` / `card-sort.ts` / `compare.ts` / `stack-export.ts` / `stack-share.ts`）不动。
- 收藏：键 `tryworld:favorites`，v1 `string[]` 兼容路径必须保留；`mergeFavorites` 只加不删。
- 全站 `<Link prefetch={false}>`（prune --lean 的因果，新增 Link 必须跟写）。
- `.content-container` 是唯一版心（1280px 阶梯），新页面不得自造容器。
- 卡片数据必须过 `cardFromTool()` / `cardFromRecord()`。
- 渲染不读 `Date.now()`；时间走 `Asia/Shanghai` 的 `Intl`。
- 分类色 safelist（4 个 `text-category-*`）保留；**禁止紫色**；透明度修饰符只用 5 的倍数。深色卡片上原墨/深绿/陶土对比度不足，因此 `tailwind.config.ts` 与数据源 `data/categories.json` 同步改为：`create=#F2693C`、`research=#3E9B7A`、`work=#F2EEE6`、`business=#F2A07F`（均为品牌色或其暗底派生档），改后跑 `npm run gen:all`。
- 动效尊重 `prefers-reduced-motion`；滚动入场用 `<Reveal>`。
- 品牌四色不变：纸 `#F2EEE6` / 墨 `#1B2523` / 绿 `#24564E` / 橙 `#F2693C`。

## 2. 设计 Token 变更

### 2.1 `globals.css` `:root` HSL 变量反转

| 变量 | 旧值 | 新值 | 语义 |
|---|---|---|---|
| `--background` | `39 35% 93%`（纸） | `163 14% 10%`（深墨 `#161D1B`） | 画布 |
| `--foreground` | `168 14% 13%`（墨） | `40 32% 93%`（纸白 `#F2EEE6`） | 主文字 |
| `--card` | `47 41% 97%` | `168 16% 13%`（`#1B2523`） | 卡片面 |
| `--card-foreground` | 墨 | 纸白 | |
| `--popover` | 纸 | `168 16% 13%` | 浮层（命令面板/筛选） |
| `--popover-foreground` | 墨 | 纸白 | |
| `--primary` | 绿 | `15 87% 59%`（橙 `#F2693C`）| 主操作/CTA |
| `--primary-foreground` | 纸 | `168 16% 13%`（墨 `#1B2523`） | 橙底上的文字用墨（对比度 5.14:1，优于纸） |
| `--secondary` | 纸 | `171 15% 17%`（`#253230`，墨提亮档） | 次级面 |
| `--secondary-foreground` | 墨 | 纸白 | |
| `--muted` | 纸 | `168 14% 14%` | 弱底 |
| `--muted-foreground` | 灰绿 | `147 10% 60%`（`#8FA398`，暗底对比度 6.41:1） | 次级文字 |
| `--accent` | 绿 | `159 43% 43%`（`#3E9B7A`，暗底对比度 5.04:1） | 链接/ring/次强调 |
| `--accent-foreground` | 纸 | `168 16% 13%`（墨） | 绿底上的文字用墨（4.62:1；纸白仅 2.94:1，不达标） |
| `--destructive` | 红 | 不变 | |
| `--border` / `--input` | 线 `#D3D5CB` | `166 10% 25%`（`#3A4744`，暗线） | |
| `--ring` | 绿 | `15 87% 59%`（橙） | 焦点环随主强调 |

`--radius: 0.5rem` 不变（贴纸感靠描边与硬阴影，不靠大圆角）。

### 2.2 `tailwind.config.ts` `gongke` 语义色

键名不动（约 30 处调用点零改动），值按暗底重映射：

| 键 | 旧 | 新 | 说明 |
|---|---|---|---|
| `muted` | `#616A63` | `#8FA398` | 暗底上的次级文字（旧值太暗不可用） |
| `gray` | `#D3D5CB` | `#3A4744` | 暗底细线/边框 |
| `dark` | `#1B2523` | `#1B2523` | 保留为深色面；原 `text-gongke-dark` 的浅底文字调用点改为 `text-foreground` / `text-gongke-paper`，避免「纸底纸字」或「墨底墨字」 |
| `accent` | `#24564E` | `#F2693C` | 旧调用点的主强调切换为橙；所有 `bg-gongke-accent + text-white` 必须同步改为 `text-gongke-dark`（橙底墨字 5.14:1） |
| `paper` | `#F2EEE6` | `#F2EEE6` | 不变（亮文字本来就是它） |
| `onInk` | `#F2A07F` | `#F2A07F` | 不变（暖砂色在墨底上继续成立） |
| `darkHover` | `#253230` | `#253230` | 不变（面 hover 档） |
| `earth` | `#B54826` | `#B54826` | 不变（陶土在暗底仍可读） |
| `orange` | `#F2693C` | `#F2693C` | 不变 |

新增键：`glow: '#F2693C'`（发光色，与 orange 同值但语义独立，方便将来调）。分类色按暗底对比度重算：`create=#F2693C`、`research=#3E9B7A`、`work=#F2EEE6`、`business=#F2A07F`；`data/categories.json` 的 RGB 三元组同步更新（`242 105 60` / `62 155 122` / `242 238 230` / `242 160 127`），否则组件里 `rgb(c.color)` 的圆点仍是旧色。改后必须跑 `npm run gen:all`，让 `nav.json` 等生成物同步。

### 2.3 `globals.css` 新增工具类（`@layer utilities`）

- `.grid-texture`：hero 背景网格（SVG data-URI 直线网格，~1px 暗线 + 40px 间距），叠在 `--background` 上。
- `.glow-text` / `.glow-box`：橙色发光（`text-shadow` / `box-shadow` 0 0 24px rgba(242,105,60,.35)），只允许 hero 与社区页用。
- `.sticker`：贴纸徽章——2px 实线边框（当前文字色）+ `box-shadow: 3px 3px 0`（橙或绿）+ `padding: 2px 10px` + `display:inline-flex`；hover 时 `translate(-1px,-1px)` 且阴影加深（reduced-motion 下静止）。
- `.ink-band` **保持深墨绿底**（`#1B2523`）但升级为黑客松舞台：橙色光晕 + 绿色光晕 + 36px 网格 + 1px 橙色底边；文字仍为纸白。全站已经是深底，因此它不再承担「唯一深底」职责，而是「首页/资讯报头的能量舞台」。**不反转为纸色**——反转会让现有 hero/报头里的 `text-gongke-paper` 全部变成纸底纸字，必须重写几十处内部样式，收益却只是重复的浅色块。`.ink-band :focus-visible` 环色改用橙色 `hsl(var(--ring))`。
- body 的纸噪点 `background-image` 删除，换成 `grid-texture` 同款但更淡（opacity 0.02 级）——或直接删除噪点保留纯色（实施时二选一，以视觉走查为准）。

### 2.4 字体字重

- 标题档字重从 650 提到 750–800（可变字体合法）；正文仍 400/500。
- 等宽英文 caption 用系统 `ui-monospace` 栈（不引新字体文件，零体积代价）：`.mono-caption { font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace; letter-spacing: .12em; text-transform: uppercase; font-size: 12px; }`

## 3. 组件改造清单（做法一：只动 className 与样式层）

| 层 | 文件 | 改动 |
|---|---|---|
| 壳层 | `header.tsx` / `mobile-nav.tsx` / `mobile-tab-bar.tsx` / `site-footer.tsx` / `site-sidebar.tsx` | token 反转后按新色重调：hover 态、边线、活跃指示条改橙；新增「社区」入口 |
| 首页 | `hero.tsx` / `home-decide-strip.tsx` / `home-stats.tsx` / `home-news.tsx` / `home-collections.tsx` / `page.tsx` | hero 重写为「尝试，即世界」叙事 + `.grid-texture` + `.mono-caption`；CTA 主按钮橙 |
| 卡片 | `tool-card.tsx` / `category-grid.tsx` / `category-icon.tsx` | 卡面 `--card` 深墨 + 1px 暗边；hover 橙描边 + 位移；分类色点使用暗底派生的四色（`data/categories.json` 同步） |
| 目录 | `tools-explorer.tsx` / `facet-rail.tsx` / `filter-sheet.tsx` / `command-dialog.tsx` | 浮层走 `--popover` 深墨；激活筛选 chip 橙 |
| 详情 | `tool-details.tsx` / `tool-info-panel.tsx` / `tool-verdict.tsx` / `tool-actions.tsx` | 判断块用 `.sticker` 徽章标注「编辑判断/目录事实」 |
| 决策 | `decide-flow.tsx` | 选项卡激活态橙；结果依据保持「不出现分数」 |
| 资讯 | `news-masthead.tsx` / `news-feed.tsx` / `news-daily-page.tsx` / `news-period-page.tsx` / `issue-contents.tsx` / `news-tabs.tsx` / `news-daily-archive.tsx` | 报头 `.ink-band` 保持深色能量舞台；其余跟随 token |
| 其它 | `favorites-list.tsx` / `shared-stack.tsx` / `stack-compare-table.tsx` / `prose-page.tsx` / `page-header.tsx` / `section-header.tsx` / `not-found-art.tsx` / `ad-slot.tsx` / `reveal.tsx` / `sw-register.tsx`(无样式) | 跟随 token；对比表边界行用暗线 |
| 正文样式 | `globals.css:390-566` | 把 prose 里写死的浅色链接、分隔线、引用、表头、行内 code、figcaption 改为暗底可读的 token/派生色；代码块保持深色 |
| 资讯色 | `src/lib/news.ts:144-158` | 徽章文字/ wash 按暗底重算，`ai-models` 不再用墨色文字 |
| 价格色 | `src/lib/pricing.ts:45-76` | 付费徽章文字从 `#9C3D1F` 改为暗底可读的暖砂色；免费/开源走橙色强调 |
| 社区 | **新建** `src/app/community/page.tsx` + `src/components/community-*.tsx`（按需 2–3 个组件） | 见 §4 |

**不需要改**：`nav-mark.tsx` 结构不变（描边色走 `currentColor`，深底自动反白——实施时验证）。

## 4. `/community` 页内容与口径

静态路由（`force-static` 不需要——无 dynamic API，但保持与其他页面一致用 `canonical('/community')` 合并 metadata），登记进 `sitemap.ts`。

内容五节（全部依据公众号文章，不编造）：

1. **Hero**：`尝试，即世界` 巨字 + `EXPLORE BY TRYING` mono caption + 一句话「一个宁夏青年 AI 共创社区」。
2. **为什么做这件事**：被帮助过的人想成为帮助别人的人；本地缺一个把同好聚起来、把想法变成作品的场域。
3. **我们在做什么**：高校 AI 黑客松、项目组队、活动共创——**如实标注「现阶段活动与合作均在筹备推进中，具体形式、嘉宾、场地与支持资源以后续正式公告为准」**。
4. **加入后能获得什么**：项目实践与作品积累 / 入门到实战的技能训练 / 伙伴与行业渠道 / 长期成长路径；**明确「不承诺就业、实习或录用结果」**。
5. **谁适合加入**：三层人群（对 AI 有热情的人 / 有一技之长的人 / 暂时没有专长但保持热爱的人）。

招募入口区：**占位卡「共建者入口即将开放」**，不放假链接、不放死表单（与 about 页「渠道开放后在本页与页脚同时上线」的既有诚实纪律一致）。页脚暂不加社区链接以外的招募入口；活动正式公告后再补问卷直链。

## 5. 全站文案与 SEO

- `site.ts`：`description` 融入社区身份：「试界导航——试界 TryWorld 社区的工具底座……帮助青年与所有用户快速找到适合自己的 AI 利器。我们相信：尝试，即世界。」`keywords` 追加 `试界TryWorld社区`、`AI共创社区`、`宁夏AI社区`。
- `about/page.tsx`：新增「试界 TryWorld 社区」小节（社区定位 + 链接到 /community）；联系方式节保持诚实表述。
- 首页 hero：主文案从工具目录叙事改为「尝试，即世界」+ 副句保留工具价值主张。
- `manifest.ts`：`theme_color` / `background_color` 改 `#161D1B`。
- SEO 守住：`title` 保留「试界导航 - 探索发现热门的智能体和AI工具」主干（全国工具受众的搜索意图优先），社区叙事放 description 与页面内。

## 6. 图标与 PWA

- `src/app/icon.svg` 与 `public/assets/site/icon.svg` 同步改：墨底（`#161D1B`，rx 14）+ 橙环 + 橙针（罗盘图形不变）。
- `npm run gen:pwa-icons` 重跑（192/512/maskable）。
- favicon.ico 由脚本重新生成（16px 加粗档逻辑不变）。
- `apple-touch-icon` 直角底纪律保持。
- `scripts/generate-sw.mjs` 的内联离线兜底 HTML 同步改墨底纸字橙按钮（否则断网时仍出现旧纸色主题）。
- `public/assets/site/og.png` 重绘为 1200×630 深墨底社交分享图（罗盘 + 「尝试，即世界」+ `EXPLORE BY TRYING`），避免外链预览仍是旧纸色品牌。

## 7. 测试与验收

### 7.1 既有测试（必须全绿，不允许改断言来迁就实现）

- `npm run lint` / `npx tsc --noEmit` / `npm test`（13 个测试文件全过）
- `npm run gen:check`（生成物契约）
- `npm run build`（**先确认没有 dev 在跑**：`netstat -ano | grep :300`）
- `npm run preview` + `npm run test:interaction`（Playwright 回归）

### 7.2 新增测试

- `tests/community-page.test.mjs`：community 页导出存在、sitemap 含 `/community`、内容包含「尝试，即世界」「不承诺就业」「筹备」字样（读 `out/community/index.html` 或源文件静态断言——实现时选更稳的一种）。

### 7.3 视觉走查（每阶段）

- `npm run preview` 后用浏览器走查 390 / 768 / 1440 三档。
- 检查项：卡片可读性、hover 位移、focus 环可见（暗底上橙环）、`prefers-reduced-motion` 降级、对比表 <1024px 纵向对照不被切断、命令面板与筛选抽屉深色浮层可读。
- 每阶段结论标注基于哪次构建（mtime 对比，AGENTS.md 验收纪律）。

## 8. 已知代价（向用户披露过）

- 全站 HTML 字节变化 → buildId 变化 → **下次部署全量重传一次**（51 分钟量级，一次性成本）。
- `.ink-band` 保持深色但职责改变：从「全站唯一深底」变成「首页/资讯报头的能量舞台」。代码注释里必须写清楚为什么保留深底，防止后来者按旧语义「修正」或误以为仍是唯一深色面。

## 9. 明确不做（YAGNI）

- 不做招募问卷直链（入口占位，等公告）。
- 不做深/浅主题切换（单主题深色）。
- 不动工具、人工判断、收藏与分享数据层；仅 `data/categories.json` 的四个分类色字段按暗底对比度更新，并重跑生成物。路由结构、生成物格式、收藏逻辑不动。
- 不引入新字体文件、不引新依赖。
- 不改「择器」遗留的品牌资产目录（`public/brand/zeqi/` 原样保留，README 已如实记录其状态）。
