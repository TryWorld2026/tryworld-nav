# 维护手册（2026-12-01 起）

这份手册回答一件事：**下一次数据变、链接坏、图丢了、部署失败时，按哪里做。**
原则只有一条：能变成脚本/工作流的，不要留在人的记忆里。

## 1. 现在自动跑的东西

| 任务 | 位置 | 时间（UTC） | 做什么 |
|---|---|---|---|
| CI | `.github/workflows/ci.yml` | push / PR | `assets:check`、news 字段、`census`、`gen:check`、`verdicts:check`、`extras:check`、test、lint、tsc、build；build 后跑 interaction + layout |
| 上线 | `.github/workflows/deploy.yml` | 每天 02:30 | 恢复媒体快照 → 构建 → prune → wrangler deploy → 失败重试 1 次 → 线上 smoke |
| 资讯 | `.github/workflows/news-refresh.yml` | 每天 01:17 | 抓 AIHOT，把 `data/news.json` 提交回仓库 |
| 外链 | `.github/workflows/link-check.yml` | 每周一 03:17 | `scripts/check-links.mjs`，写 artifact + 固定 issue |
| 上游 | `.github/workflows/upstream-check.yml` | 每周二 03:17 | 对比 gongke sitemap，写 artifact + 固定 issue |
| 媒体上传 | `.github/workflows/media-r2.yml` | 手动 | R2 启用后，把 `public/assets/**` 上传到 R2 |

**今天（12-01）的实际状态**：R2 还没启用（Cloudflare 返回 code 10042），
所以 deploy 仍把媒体打进 Worker，`NEXT_PUBLIC_ASSET_BASE` 为空。等 R2 启用后
再切换，见第 5 节。

## 2. 每周（30–60 分钟）

> 2026-12-01 20:17 的首次基线：2,223 个工具 / 2,215 个唯一 URL，
> ok 1,826、cross-host 149、network 114、blocked 105、server-error 17、
> rate-limited 7、http-error 5、dead/parked **0**（27 条已知死链已隐藏入口，
> 不再进入待检查集合）。

1. **看两个 issue**：
   - `[maintenance] 外链巡检`：只看“新增死链”和“连续两周失败”；
   - `[maintenance] 上游工具差异`：只看“上游新增 / 上游消失”。
2. **外链处理规则**（`scripts/apply-link-health.mjs`）：
   - 404 / 410 / 域名停放：**连续两周**才建议隐藏入口；先 dry-run，再 `--apply`；
   - 403 / 429 / 5xx / 超时 / 反爬：**不判死**，只记录；
   - 跨主机跳转：只记 `externalFinalUrl`，不自动改 `external`（可能是短链/联盟）；
   - 隐藏入口时保留 `externalOriginal`，不把 `status` 改成 dead —— 停运要人工确认。
3. **上游变化**：
   - 只处理 `newOnOrigin` / `removedOnOrigin`；`changedSinceBaseline` 是 sitemap
     lastmod 变更，需要抓详情页才知道改了什么；
   - 新增工具先在本地抓详情页核对（2026-12-01 的一次性脚本在
     `work/gongke-crawl.mjs`，未入库，可参考它的 Astro props 解码逻辑）；
   - 合并后必跑 `npm run gen:all`，否则 `gen:check` 会红。
4. **内容**：补 1–2 条判断，优先“搜索量高但零结果”的工具。

### 2.1 用 ai-bot.cn 补充目录（人工审核，按批入库）

定位是“发现源 + 事实源”，不是复制源。四条纪律：

1. **不整段复制**：描述自己写，短句标签可以留，长描述一律重写；
2. **截图去官网抓**：`scripts/import-ai-bot/harvest.mjs` 用 Playwright 打开官网截图并取 logo，
   不用 ai-bot 的图片（避免版权与二次转载）；
3. **价格/平台不猜**：只有落地页明确写“免费 / 定价 / App Store”才填，
   没有就留空，页面不显示价格胶囊；
4. **不自动判停运**：状态只写 `active`，死链交给外链巡检的人工流程。

一批 16–18 个的流程（2026-12-02 已跑完四批：49 个试点 + 194 个批量）：

> 搜索索引的 br 预算 2026-12-03 调到 80 KB：2,534 条时 71.4 KB，其中描述
> 占 29 KB、关键词占 9.2 KB，都是搜索排序要用的文本。再要省体积只能把描述
> 拆成懒加载的第二个文件（会改搜索首屏交互），所以先按目录规模留余量。
> `generate-search-index.mjs` 写入与 `--check` 都会断言预算。

```bash
# 1. 从已解析的审核结果里排除已入库的，得到候选
node -e "..."            # 见 work/ai-bot-remaining.json 的生成方式
# 2. 写 work/candidates.json（slug/name/sourceUrl/officialUrl/categorySlug/short/description/updated）
# 3. 抓官网截图与文本（断点续跑）
node scripts/import-ai-bot/harvest.mjs work/candidates.json work/harvest
# 4. dry-run 审阅：分类分布、跳过原因、价格与平台
node scripts/import-ai-bot/insert.mjs \
  --candidates=work/candidates.json \
  --capture=work/harvest/capture.json \
  --pricing=work/harvest/pricing.json \
  --date=2026-12-02
# 5. 确认后入库并重算生成物
node scripts/import-ai-bot/insert.mjs ... --apply
npm run gen:all; npm run gen:thumbs; npm run media:check
```

细节与输入字段见 `scripts/import-ai-bot/README.md`。

坑：

- ai-bot 连续抓 1,000 次左右会被限流（`UND_ERR_SOCKET`），只用手上已解析的
  `work/ai-bot-audit.json`，不要重新高频抓；
- `*.cgref.cn` 的 `/s/xxxx` 是分享短链，去掉路径后根域会 404（熊猫简历、二狗PPT
  就是这样被刷掉的），入库前必须看截图响应码；
- 入库脚本默认从 `work/ai-bot-audit.json` 取 `modified` 作为 `updated`，
  不要用当天日期冒充“更新”。

### 2.2 价格 / 平台巡检（只补有证据的）

```bash
node scripts/audit-facts.mjs --concurrency=8     # 只读，写 work/facts-audit.json
node work/verify-platform-links.mjs              # 打开商店页核对 App 名，过滤同公司的别的 App
node scripts/apply-facts.mjs --audit=work/facts-audit-verified.json   # dry-run
node scripts/apply-facts.mjs --audit=work/facts-audit-verified.json --apply
npm run gen:all && npm run build
```

规则（写死在 `apply-facts.mjs`，改之前先想清楚）：

- **平台**只认 App Store / Google Play / Chrome 商店链接，而且商店页标题必须以
  工具全名开头；产品页页脚常挂同公司的另一个 App，这一步就是挡它。
- **价格**只写两种：`完全免费/永久免费/终身免费` 且没有付费信号 → `免费`；
  有免费额度/试用 + 会员/套餐/订阅/价格页 → `免费增值`。两边都像、或只有
  「价格」导航的，留空。
- 纯 SPA 空壳（静态 HTML 文本 < 150 字）不提供证据，直接跳过，不猜。
- 改完必须 `gen:all`：平台会进搜索索引的 `pl` bitmask，不同步会让筛选器失真。

## 3. 每月（半天）

- 头部 100 个工具的新鲜度轮换：用 `work/stale-tools-queue.md` 或搜索日志排序；
- `npm run gen:thumbs` + 抽查 10 张图（是否存在、是否空白、是否登录页）；
- `npm run media:check`；
- Lighthouse / Web Vitals / 首页 JS 体积；
- 一篇场景指南或一个集合；
- 检查 AIHOT 抓取是否连续失败（`data/aihot-meta.json` 的 `fetchedAt` 超过 48h 要查）；
- 检查 `/api/free-tokens.md` 是否 502（页面会回退快照，但 Worker 要修）。

## 4. 数据新鲜度：三个日期，不要混

页面上的“更新于”不能只有一个来源。数据里应区分：

| 字段 | 谁写 | 含义 | 页面文案 |
|---|---|---|---|
| `updated` | 上游/抓取 | 源站页面时间 | 收录更新 |
| `contentUpdatedAt` | 人工 | 我们改写了描述/判断 | 内容更新 |
| `verifiedAt` | 人工 | 逐条核对过官网 | 内容核对 |
| `linkCheckedAt` + `linkStatus` | 巡检脚本 | 链接最后一次检查 | 链接检查 |

**纪律**：没有人工核对，就不要把 `updated` 写成“核对于”。2026-12-01 只有
46 条 `verifiedAt`、97 条 `contentUpdatedAt`，其余条目的 `updated` 全是
源站时间。页面可以写“收录更新”，但不能让读者以为我们核过价格。

新鲜度 SLA（建议）：

- 头部 100 工具：180 天内至少核对一次；
- 有判断的 508 条：365 天内至少核对一次；
- 长尾：只保证链接检查；超过一年在页面上明说“收录快照已超过一年”。

## 5. 媒体与 R2（当前阻塞）

现状：`public/assets/{icons,shots,tags,news,thumbs}` 约 **4,526 个原图 +
6,759 个缩略图 = 11,295 文件 / 400MB**，全部打进 Worker；部署体量
14,370 / 20,000 文件。再加 1,000 个工具就会接近上限。

**R2 启用步骤（需要账号管理员在 Dashboard 操作）**：

1. Cloudflare Dashboard → Storage & databases → R2 → Enable；
2. `npx wrangler r2 bucket create tryworld-nav-assets`
3. `npx wrangler r2 bucket domain add tryworld-nav-assets --domain assets.nav.tryworld.com.cn --zone-id <ZONE_ID>`
   （ZONE_ID 在 Dashboard → 域名 `tryworld.com.cn` → Overview 右侧）
4. 仓库 Variables 设 `ASSET_BASE=https://assets.nav.tryworld.com.cn`；
5. 手动跑 `media-r2` workflow（`dry_run=false`），或本地：
   ```bash
   npm run gen:thumbs
   node scripts/sync-assets.mjs --check
   node scripts/sync-assets.mjs
   ```
6. 确认 `https://assets.nav.tryworld.com.cn/assets/site/logo-64.png` 200；
7. 再触发 deploy：构建会写绝对地址，prune 会移走 `out/assets/{icons,shots,tags,news,thumbs}`；
8. 线上逐页抽查图标、截图、缩略图；`deploy.yml` 的 smoke 会检查媒体域名。

注意：`scripts/sync-assets.mjs` 是**全量上传**（wrangler 没有批量 diff），
6,700 个文件是“一次性/偶尔”操作，不是每次部署。上传后 7 天缓存
（`max-age=604800`），换图最多一周生效。

**媒体备份**：`npm run media:backup` → GitHub Release 的 `assets.tar.gz`；
每季度做一次 `media:restore` + `npm run build` 的恢复演练。

## 6. 部署

**正常：不要在本机传 350MB。** 用 `deploy.yml` 的 `workflow_dispatch`，或等每天
10:30（北京时间）的定时部署。今天本机第一次在 “Building list of assets” 后
`fetch failed`，第二次 5.5 分钟成功——这是本机线路问题，不是流程问题。

> ⚠️ **定时部署从 GitHub 默认分支 `master` 构建，不是从本机工作区。**
> `wrangler deploy` 只改线上、不改 git；如果改动还在功能分支或未提交，
> 下一次 10:30 的定时部署会把线上覆盖回 `master`。发布前必须把改动合并到
> `master`，或者临时停掉 `deploy.yml` 的 schedule。2026-12-01 的改动就在
> `codex/full-frontend-redesign` 工作区里（89 个未提交文件），这是一个真实风险。

**本机应急**：`npm run deploy -- -SkipBuild -MaxAttempts 6`；先确认没有 `next dev`
在跑（会写坏 `.next` 的 app-paths-manifest）。

部署前门禁：

```bash
npm run lint
npx tsc --noEmit
npm test
npm run gen:check
npm run media:check
```

部署后 smoke（`deploy.yml` 已自动跑）：`/`、`/tools`、`/compare`、`/news`、
`/tools/lovart-ai`、`/assets/site/logo-64.png` 全部 200。

**回滚**：保留最近 2–3 个 Version ID；`wrangler deployments list` 查，
`wrangler rollback <version>`（或重新部署上一版）。不要只回滚 HTML 而媒体不同步。

## 7. 质量门禁

- `tests/layout.test.mjs`：320/390/768/1024/1440 无横向溢出；768 工具目录
  一句话列 ≥300px、工具正文 ≥600px、/decide 两列；390 对比表日期单行。
  这个测试是因为 2026-12-01 的 37px bug —— `tsc`/`eslint`/`build` 全过。
- `tests/interaction.test.mjs`：菜单、筛选 URL、收藏、/stack、/decide、404。
- `npm test` 在没有服务器时跳过 interaction/layout；CI 在 build 后起服务器真跑。
- 新增页面/组件时，至少补一条“这个页面为什么不会在 768 坏”的断言。

## 8. 备份、凭据、Bus factor

- 媒体：GitHub Release `assets.tar.gz`（`MEDIA_VERSION` 变量指向它）；
- 数据：`data/` 在 git；大改前 `work/backup-*` 留一份；
- 凭据：`CLOUDFLARE_API_TOKEN`（Workers 编辑权限）、`MEDIA_VERSION`、
  `ASSET_BASE`、`R2_BUCKET`；
- 每季度：换一个人按本手册从干净检出构建一次，确认没有“只有某台机器能跑”的步骤。

## 9. 指标（每月看一次）

- 新鲜度：头部 100 中 180 天内核对过的比例；
- 内容：有判断的工具数 / 全部（当前 508 / 2,534）；
- 链接：dead + parked 数量、连续两周失败数；
- 质量：破图数（应为 0）、布局测试红/绿、build 时间、部署成功率；
- 用户：搜索零结果率、搜索结果点击率、出站点击、回访；
- 成本：Workers / R2 / 域名，目标 < $20/月。

## 10. 常用命令

```bash
npm run dev                 # 本地开发（跑 build 前先停）
npm run build               # 抓 AIHOT → gen → thumbs → next build
npm run gen:check           # 生成物是否与数据源一致
npm run media:check         # 每个 /assets 引用是否存在
npm test                    # 全量测试
npm run test:layout         # 只跑排版断点（需 npx serve out -l 3100）
npm run link:check          # 全量外链巡检（只读）
npm run link:apply          # 默认 dry-run；--apply 才写 data
npm run upstream:check      # gongke sitemap 差异（只读）
npm run media:r2            # 上传 public/assets 到 R2（需先启用 R2）
```
