import { newsItems } from '@/lib/data';

/**
 * `/news/feed.json` —— 资讯流客户端用的完整数据集（2026-11-30）。
 *
 * 为什么不是把 848 条直接序列化进 `/news` 的 HTML：
 * 那会让单页 HTML 变成 ~850 KB（br ~197 KB）。这里改成静态 JSON 路由：
 * 首屏 HTML 只带最新 40 条（SEO / 无 JS 可读），挂载后再拉这份完整列表，
 * 体积从首屏挪到可缓存的旁路请求。
 *
 * `force-static` 是静态导出下的必需声明；内容来自 `data/news.json`，
 * 它已在 `contentBuildId()` 的输入清单里，所以资讯更新会换 buildId。
 */
export const dynamic = 'force-static';

export function GET() {
  return Response.json(newsItems, {
    headers: { 'cache-control': 'public, max-age=300' },
  });
}
