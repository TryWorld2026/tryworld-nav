# 择器全站前端重构实施计划

> 批准日期：2026-10-26  
> 状态：已废弃（2026-11-28；从未实施，由黑客松能量风全站重设计取代）  
> 基线提交：`7e2f0f4`

## 1. 目标与不可变约束

将“试界导航”从暖色圆角卡片式 AI 导航模板重构为“现代编辑档案馆”，品牌统一为“择器”。本次是壳层、视觉系统、页面结构与组件语义的整体改造，不是换色或局部美化。

必须保持不变：

- 所有公开 URL、动态路由、`generateStaticParams`、sitemap、robots、manifest 与静态导出行为。
- `nav.json`、`search-index.json` v2、`verdict-index.json` 和 `FilterState` 的序列化格式。
- 约 2081 个工具、26 个分类、约 2642 个预渲染页面。
- 收藏键 `tryworld:favorites`，兼容 v1 `string[]` 与 v2 快照；分享栈合并不删除已有收藏。
- 客户端只读取 `catalog-index`、`search-index.json` v2 和 `verdict-index.json`，不得引入 `src/lib/data.ts`。
- `search.ts`、`card-sort.ts`、`compare.ts` 保持零 import。
- 所有站内 `Link` 使用 `prefetch={false}`；保留内容派生 `buildId`、生成式 `public/sw.js` 与 HTML 不缓存策略。
- 现有广告位置、目录内容、人工判断数据和对比语义不变。

## 2. 品牌与 Logo

- 品牌名：择器。
- 唯一 Logo 母版：已选定的 A1“左下角收藏鹊”。
- 原始字节保存到 `public/brand/zeqi/a1-master.png`，不得重绘、矢量化、裁切、调色或后期修图。
- Header 使用 36px 原生方形图像，外层点击区域 44×44px；favicon、Apple touch icon、PWA 图标直接引用同一母版。
- 若当前任务资产无法找到原 A1，仅允许按原 A1 prompt 恢复一次，不重新提供方向，不生成替代候选。
- 品牌记录必须包含：方向、左下角、完整 prompt、色彩映射、尺寸、模型、约束传递方式、源文件 SHA256 和保存路径。

## 3. 视觉系统

### 3.1 色彩

- 画布：`#F2F4F1`
- 内容面：`#FAFBF8`
- 墨色：`#11161A`
- 次墨：`#4F585E`
- 细线：`#C8CECA`
- 强线：`#20272B`
- 群青：`#2346A5`
- 群青浅底：`#E5EBF7`
- 朱红：`#B5402D`
- 朱红浅底：`#F5E9E5`

群青只表达交互、链接、当前状态和数据重点；朱红只表达编辑判断、风险和需要特别注意的结论。分类色不再进入 UI。

### 3.2 网格与形状

- 12 栏、8px 基线。
- 最大版心 1760px；桌面内边距 40px，平板 24px，移动端 16px。
- 宽松区 12 栏，移动端 4 栏；栅格间距 24/20/16px。
- 默认圆角 0；输入框和浮层最多 2px；禁止通用圆角白卡和胶囊按钮。
- 阴影仅用于抽屉、弹层和命令面板。
- 视觉签名只使用 12 栏刻度、馆藏编号、切角索引签和测量标注线。
- 禁止暖纸噪点、绿橙光晕、装饰性渐变、批量入场动画和无意义下划线动画。

### 3.3 动效

- 交互 140ms；抽屉 220ms。
- 只改变透明度和最多 4px 位移。
- `prefers-reduced-motion` 下全部即时切换。

## 4. 字体与排版

- 标题：自托管得意黑 / Smiley Sans。
- 正文：Noto Sans SC。
- 编辑判断：Noto Serif SC。
- 编号与数据：IBM Plex Mono。
- 回退栈：
  - `Smiley Sans -> Noto Sans SC -> PingFang SC -> Microsoft YaHei`
  - `Noto Sans SC -> PingFang SC -> Microsoft YaHei`
  - `Noto Serif SC -> Songti SC -> SimSun`
  - `IBM Plex Mono -> SFMono-Regular -> Consolas`
- 字号：display `clamp(44px, 5.5vw, 92px)`；H1 36–48px；H2 28–40px；H3 20–24px；正文 16/26；界面 14/20；说明 13/20。
- 12px IBM Plex Mono 只用于编号、日期和版面标签。
- 行宽约 40em；阅读正文 680–720px。
- 新增 `scripts/build-fonts.mjs` 和 `fonts:check`，从真实页面与目录文本生成内容相关 WOFF2 子集并按频率分片。
- 首屏最多 3 个字体文件且总传输不超过 360 KB；只 preload 确定使用的核心正文与标题分片。
- 保存字体源文件、SHA256 和 OFL 许可证；`src/app/fonts.css` 改为生成产物。
- 删除旧 Fraunces/Inter 引用、失控的 101 个分片、`darkMode: 'class'`、`gongke` token 和 22 色 safelist。

## 5. 壳层与组件语言

- 删除 `SiteSidebar`、`MobileTabBar`、`NavMark`、`.brand-container`、`.pb-tabbar`、正文侧栏偏移和旧动画类。
- 顶部工具条桌面 64px、移动 56px，唯一导航：`01 目录 / 02 决策 / 03 资讯 / 04 收藏`，另有搜索和索引入口。
- 移动索引为全屏抽屉，含搜索、主路由和全部分类；支持 Esc、焦点圈定、焦点归还、背景 `inert`、滚动锁与 `dvh`。
- Header 拆为服务端导航壳、客户端搜索入口和按需加载命令面板。
- 正文只用一个版心容器；阅读正文允许 680–720px 测度，其他栏宽由同一 12 栏栅格派生。
- 固定五种内容原型：目录条目、编辑条目、判断面板、对比测量表、期次报头。
- 目录条目按“编号｜名称与摘要｜事实｜动作”组织；编辑条目突出标题、人工判断和署名；判断面板区分“编辑判断”与“目录事实”。

## 6. 页面实施

### 6.1 首页

顺序改为：品牌报头与搜索、路径索引、首批目录条目与编辑选择、分类索引、集合与资讯。删除旧 Hero、双 CTA、日报、热点、分类、统计的连续堆叠。

首张工具条目在 1920、1440、1024、768、390 五档宽度下无需滚动进入首屏，并至少露出 96px；移动端无固定底栏。

### 6.2 `/tools`

- 改为带表头和馆藏编号的目录账本，桌面无永久筛选墙。
- 筛选从顶部工具条或可折叠测量带进入；移动端使用全屏筛选层。
- 保留 `q/cat/tag/price/platform/sort/page`、250ms 防抖、`popstate`、facet 计数、滚动锁、Esc 和焦点恢复。
- 保留页码，删除 `HARD_CAP`；保证 2081 条结果均可到达。
- 结果数和“已到底”状态通过 `aria-live` 宣告。

### 6.3 工具详情

- 8/4 栏编辑版式：事实头、主要动作、判断、截图、测量事实、正文、相关工具。
- 移动顺序：事实头、动作、判断、截图、事实、正文、相关。
- 有人工判断时显示编辑结论、适合、不适合、同类差异和价格；无判断时只陈述目录事实，不生成推荐。

### 6.4 分类与集合

- 改为目录编号、索引表和成员清单。
- 保留成员图标与总数，取消彩色装饰、径向底晕、悬浮抬升与同构卡片。

### 6.5 对比、决策、收藏与分享栈

- `/compare/[slug]` 保持“事实对照、差异高亮、编辑判断”三层结构；多值字段按集合比较，只比较双方都有值且不同的字段。
- `/decide` 改为编辑问卷式面板，只使用 363 条人工判断；保留 `?task=&budget=&plat=&taste=`；不显示分数，不出现“AI 推荐”。
- `/favorites` 与 `/stack` 共用唯一九行对比表；小于 1024px 改为纵向字段对照。
- `SharedStack` 的复制和合并失败必须给出可见且可被读屏捕获的反馈。

### 6.6 资讯

`/news` 及日、周、月报统一为“报头 + 期号 + 索引 + 编辑排版”。频道切换改为真实链接，删除重复壳层和卡片化期次。

### 6.7 静态页与 PWA

关于、隐私、条款、404、离线页使用同一编辑系统；隐藏页保留 metadata/noindex 契约。PWA 图标直接引用 A1 母版。

## 7. 数据、日期与安全

- 新增共享 `Asia/Shanghai` 日期工具，统一 `formatUpdated()`、`dayOf()` 和所有日期格式化；禁止 `slice(0,10)`、直接解析日期字符串和 UTC 年月日。
- `ToolInfoPanel` 在服务端使用严格 SVG 白名单清洗，移除脚本、事件属性、外链、`foreignObject` 和未知节点。
- 移除平台硬编码色 `#00AF79`，改为中性线稿或受控 CSS 变量。
- 首页只向客户端传首屏资讯摘要，不把完整资讯数组送入水合。
- 分类展示编号由稳定分类顺序派生，不写入内容数据。
- 新增 UI 类型 `EntryVariant = 'directory' | 'editorial' | 'decision'` 和统一编号格式化工具。

## 8. 元数据与品牌迁移

更新 `SITE`、metadata、package 描述、README、AGENTS/CLAUDE 品牌说明、viewport `themeColor`、PWA 标题和全部旧品牌文案。保留既有 canonical、sitemap、robots、noindex 和 buildId 语义。

## 9. 实施顺序

0. 创建本计划；记录 URL 集、页面数、layout chunk、字体请求和五档视口截图基线；归档 A1 母版与品牌记录。
1. 重建字体、token、Tailwind、globals、许可证与站点元数据。
2. 重建顶部工具条、移动索引、Footer、命令搜索和通用内容原型。
3. 完成首页与 `/tools`，锁定首屏可见性、筛选交互和全部结果可达。
4. 完成工具详情、分类和集合页，同时修复日期、SVG 和截图尺寸问题。
5. 完成 `/decide`、收藏栈和对比页，补齐复制失败反馈与移动端纵向对照。
6. 完成资讯全部路由，移除重复壳层和卡片化期次。
7. 完成静态页、404、离线页、PWA 图标和 service worker 接入。
8. 全量视觉、交互、无障碍、性能、数据和静态导出 QA，清理旧组件与 token。

## 10. 测试与验收

每阶段执行：

```text
npm run lint
npx tsc --noEmit
npm test
npm run gen:check
npm run verdicts:check
npm run fonts:check
```

最终追加：

```text
npm run extras:check
npm run assets:check
npm run media:check
npm run build
```

验收硬门槛：

- WCAG 2.2 AA；主要触控目标至少 44×44px；键盘可完成搜索、筛选、导航、收藏、对比和关闭浮层。
- 200% 文字缩放与 320px 重排通过；减少动效下无位移、渐显或平滑滚动依赖。
- Playwright 五档视口无横向溢出；首张工具条目可见；桌面无重复导航；移动无固定底栏；抽屉不遮死页面。
- `/tools` URL、前进后退、非法参数、页码越界和结果耗尽行为通过；不存在 1200 条截断。
- layout chunk 小于 300 KB brotli；首屏字体不超过 360 KB；客户端 bundle 不含 `src/lib/data.ts`。
- 收藏 v1/v2 迁移与只增不删、Asia/Shanghai 跨日、SVG 清洗、复制成功/失败反馈有单元测试。
- `/compare` 三层结构与差异算法不变；收藏栈九行表在移动端完全纵向。
- 全部公开 URL、静态页面数量、sitemap、robots、manifest、PWA 更新策略和 `buildId` 语义不变。
- 构建产物不再出现旧侧栏、旧底栏、`NavMark`、`gongke`、暖纸噪点、`feTurbulence`、绿橙径向光晕、`.reveal`、`.page-enter` 或 22 色 safelist。

## 11. 实施状态

- [x] 计划落盘
- [ ] Logo 母版与品牌记录
- [ ] 字体与许可证
- [ ] 设计 token 与 Tailwind
- [ ] 壳层与通用组件
- [ ] 首页与目录
- [ ] 工具详情、分类、集合
- [ ] 决策、收藏、分享栈、对比
- [ ] 资讯
- [ ] 静态页、PWA
- [ ] 全量 QA 与构建
