# 批量收录流水线（ai-bot.cn 作为候选源）

目录站只提供「发现」和「事实核对」两件事。这里的脚本把一次批量收录拆成
两步：**先抓官网**，**再写数据**，中间留一个人工审阅的 dry-run。

## 四条纪律

1. **描述自己写**：`candidates.json` 里的 `description` 由人（或负责收录的
   代理）按官网事实重写，不复制目录站的 meta description，也不整段搬运。
2. **图片从官网抓**：`harvest.mjs` 用 Playwright 打开官网截图并取 logo，
   不用目录站的图片；抓不到就判失败，不拿占位图凑数。
3. **价格不猜**：只有页面同时出现「免费」与「定价/套餐/会员/付费」才写
   `免费增值`；只有「完全免费 / 永久免费 / 免费使用」才写 `免费`；
   其余留空，详情页如实写「尚未逐项核对」。
4. **不自动判停运**：默认 `status: active`；官网明确公告停止服务的，才写
   `shutting-down`，并在 `changeSummary` 里注明。死链交给外链巡检的人工流程。

## 用法

```bash
# 1. 准备候选（至少要有 slug / name / sourceUrl / officialUrl / categorySlug）
#    可参考 work/candidates-ready.json 的字段

# 2. 抓官网截图与图标（支持断点续跑，重复执行会跳过已成功的）
node scripts/import-ai-bot/harvest.mjs work/candidates-ready.json work/harvest

# 3. 生成价格建议（可选，只是把页面里的明确信号摘出来，仍要人看一遍）
#    规则写在 work/price-heuristic.mjs，输出 slug → 免费/免费增值

# 4. dry-run：看分类分布、跳过原因、价格与平台
node scripts/import-ai-bot/insert.mjs \
  --candidates=work/candidates-ready.json \
  --capture=work/harvest/capture.json \
  --pricing=work/harvest/pricing.json \
  --date=2026-12-02

# 5. 确认后写入 data/（会先备份到 work/backup-pre-import-*）
node scripts/import-ai-bot/insert.mjs ... --apply

# 6. 重算生成物并验证
npm run gen:all && npm run gen:thumbs && npm run media:check
npm run build && npm test
```

## 输入字段

`candidates.json`：

| 字段 | 必填 | 说明 |
|---|---|---|
| `slug` | 是 | 全站唯一，建议用域名首段，中文品牌手写 |
| `name` | 是 | 官网显示的产品名 |
| `sourceUrl` | 否 | 候选来源页（写进 `sources`，便于复查） |
| `officialUrl` | 是 | 官网地址；`harvest` 会跟随跳转，`insert` 会去掉跟踪参数 |
| `categorySlug` | 是 | 必须是 `data/categories.json` 里的 26 个之一 |
| `short` | 是 | 卡片一行字，≤38 字 |
| `description` | 是 | 详情页「产品简介」，一句到两句，自己写 |
| `updated` | 是 | 源站页面时间；不要用当天日期冒充 |
| `pricing` | 否 | 只在页面明确时写 |
| `status` | 否 | 默认 `active`；官网公告停服用 `shutting-down` |

## 已知坑

- ai-bot 连续抓约 1,000 次会限流（`UND_ERR_SOCKET`）。只用手上已解析的
  数据，不要重新高频抓。
- `*.cgref.cn` 的 `/s/xxxx` 是分享短链：去掉路径后根域可能 404。入库前
  必须看 `capture.json` 的 `status` 和 `finalUrl`，不能只看「没抛异常」。
- 有的站点 `status=200` 但正文是登录页、停服公告或空壳 SPA。`harvest` 已经
  用「截图标准差 < 4」挡掉纯白页，但登录页仍会通过——收录前抽查截图。
- 证书过期 / 域名停放：不靠 `ignoreHTTPSErrors` 硬收，直接跳过。
