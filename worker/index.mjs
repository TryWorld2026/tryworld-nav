/* global caches */

/**
 * 同源代理：`/api/free-tokens.md` → `https://aihot.news/free-tokens.md`。
 *
 * 为什么需要它：AIHOT 的 `.md` 没有 `Access-Control-Allow-Origin`，浏览器
 * 直连会被 CORS 拦下；而本站其余页面仍是纯静态导出，只有这一条路径需要
 * 服务端转发。`wrangler.toml` 的 `run_worker_first = ["/api/*"]` 保证只有
 * `/api/*` 先经过这个 Worker，静态页面依旧由 Cloudflare 直接命中资产。
 *
 * 边缘缓存 5 分钟：AIHOT 的 Markdown 本身是 30 分钟粒度，5 分钟足够新鲜，
 * 又不会让每次打开页面都打到对方源站。上游失败返回 502，页面保留构建快照。
 *
 * 这个文件用 `.mjs` 而不是 `.js`，是为了让 `node --test` 能直接 import 测试。
 */

const UPSTREAM = 'https://aihot.news/free-tokens.md';
const CACHE_KEY = new Request('https://nav.tryworld.com.cn/__cache__/free-tokens.md');
const CACHE_TTL_SECONDS = 300;
const UA = 'tryworld-nav-perks/1.0 (+https://nav.tryworld.com.cn)';

function headers(extra = {}) {
  return new Headers({
    'access-control-allow-origin': '*',
    'x-content-type-options': 'nosniff',
    ...extra,
  });
}

function errorResponse(message, status = 502) {
  return new Response(message, {
    status,
    headers: headers({
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
    }),
  });
}

const worker = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/api/free-tokens.md') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: headers({ 'access-control-allow-methods': 'GET, HEAD, OPTIONS' }),
        });
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method Not Allowed', {
          status: 405,
          headers: headers({ allow: 'GET, HEAD, OPTIONS' }),
        });
      }

      const cache = caches.default;
      let cached = await cache.match(CACHE_KEY);

      if (!cached) {
        let upstream;
        try {
          upstream = await fetch(UPSTREAM, {
            headers: { 'User-Agent': UA, Accept: 'text/markdown' },
          });
        } catch {
          return errorResponse('upstream fetch failed');
        }

        if (!upstream.ok) return errorResponse(`upstream ${upstream.status}`);

        const body = await upstream.text();
        // 防止把错误页/空页缓存成一个“成功”的 Markdown。
        if (body.length < 500 || !body.includes('Token')) {
          return errorResponse('upstream returned an unexpected body');
        }

        cached = new Response(body, {
          headers: headers({
            'content-type': 'text/markdown; charset=utf-8',
            'cache-control': `public, max-age=${CACHE_TTL_SECONDS}`,
            'x-free-tokens-source': 'aihot.news/free-tokens.md',
          }),
        });

        if (ctx?.waitUntil) ctx.waitUntil(cache.put(CACHE_KEY, cached.clone()).catch(() => {}));
        else {
          try {
            await cache.put(CACHE_KEY, cached.clone());
          } catch {
            // 缓存失败不影响这次响应。
          }
        }
      }

      if (request.method === 'HEAD') {
        return new Response(null, { status: cached.status, headers: cached.headers });
      }
      return cached;
    }

    if (env?.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Not Found', { status: 404 });
  },
};

export default worker;
