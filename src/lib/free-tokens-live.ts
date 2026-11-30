import { parseFreeTokens, type FreeTokensData } from './free-tokens-parse';

/**
 * `/free-tokens` 的浏览器实时层（2026-11-30）。
 *
 * AIHOT 的 `free-tokens.md` **没有** `Access-Control-Allow-Origin`，浏览器
 * 直连会被 CORS 拦下。所以请求打到同源的 `/api/free-tokens.md`，由
 * `worker/index.mjs` 在边缘转发（并缓存 5 分钟），页面拿到 Markdown 后用
 * 与构建脚本相同的 `parseFreeTokens` 解析。
 *
 * - 5 分钟内存缓存 + in-flight 去重：站内来回切换不重复请求；
 * - 8 秒超时；失败返回 null，页面保留构建快照；
 * - 不发送 Cookie / 账号信息，请求由本站 Worker 转发，AIHOT 只看到 Worker 的 IP 与 UA。
 */

const ENDPOINT = '/api/free-tokens.md';
const TTL_MS = 5 * 60 * 1000;

let cache: { at: number; data: FreeTokensData } | null = null;
let inflight: Promise<FreeTokensData | null> | null = null;

async function request(timeoutMs: number): Promise<FreeTokensData | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(ENDPOINT, {
      headers: { Accept: 'text/markdown' },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const md = await res.text();
    const data = parseFreeTokens(md);
    return data.groups.length > 0 ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveFreeTokens(timeoutMs = 8000): Promise<FreeTokensData | null> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data;
  if (!inflight) {
    inflight = request(timeoutMs).then((data) => {
      if (data) cache = { at: Date.now(), data };
      return data;
    });
    inflight.finally(() => {
      inflight = null;
    });
  }
  return inflight;
}
