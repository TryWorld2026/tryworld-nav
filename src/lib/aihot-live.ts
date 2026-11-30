import type { NewsItem } from './types';

/**
 * 浏览器直连 AIHOT（2026-11-30）。
 *
 * 站点是纯静态导出，构建时抓一次只能保证「构建那一刻」是最新的。
 * AIHOT 的 v1 接口允许跨域（`access-control-allow-origin: *`），
 * 所以 `/news` 与首页在挂载后再拉一次最新，失败就保留构建快照。
 *
 * - 只取 `mode=all&window=7d&limit=100`：接口的 window 只有 24h / 7d，
 *   「所有」在接口语义里就是 7 天窗口内的全部（首页 100 条为上限，
 *   更早的归档由日报 / 周报 / 月报承担）。
 * - 不发送凭据、不带 cookie；用时间戳参数绕过中间层缓存。
 * - 8 秒超时，失败静默回退，不阻塞首屏。
 * - **5 分钟内存缓存 + in-flight 去重**：站内来回切换页面时不重复打扰
 *   AIHOT；并发请求共用同一个 Promise。
 */

const ENDPOINT = 'https://aihot.news/api/v1/items';
const TTL_MS = 5 * 60 * 1000;
const PAGE_SIZE = 100;

const CATEGORY_LABELS: Record<string, string> = {
  'ai-models': 'AI 模型',
  'ai-products': 'AI 产品',
  industry: '行业动态',
  paper: '论文',
  tip: '教程',
  opinion: '观点',
};

type RawItem = {
  id?: unknown;
  title?: unknown;
  originalTitle?: unknown;
  summary?: unknown;
  source?: { name?: unknown };
  links?: { original?: unknown; aihot?: unknown };
  publishedAt?: unknown;
  discoveredAt?: unknown;
  category?: unknown;
  reason?: unknown;
  attribution?: { url?: unknown };
};

function mapItem(raw: RawItem): NewsItem | null {
  const originalUrl = typeof raw.links?.original === 'string' ? raw.links.original : null;
  const title = typeof raw.title === 'string' ? raw.title : null;
  if (!title || !originalUrl) return null;

  const category = typeof raw.category === 'string' ? raw.category : null;
  const aihotUrl =
    typeof raw.links?.aihot === 'string'
      ? raw.links.aihot
      : typeof raw.attribution?.url === 'string'
        ? raw.attribution.url
        : null;
  const publishedAt =
    typeof raw.publishedAt === 'string'
      ? raw.publishedAt
      : typeof raw.discoveredAt === 'string'
        ? raw.discoveredAt
        : null;

  return {
    id: String(raw.id ?? originalUrl),
    title,
    originalTitle: typeof raw.originalTitle === 'string' ? raw.originalTitle : null,
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    source: typeof raw.source?.name === 'string' ? raw.source.name : '未知来源',
    originalUrl,
    aihotUrl,
    publishedAt,
    category,
    categoryLabel: category ? (CATEGORY_LABELS[category] ?? 'AI 动态') : 'AI 动态',
    reason: typeof raw.reason === 'string' ? raw.reason : null,
  };
}

let cache: { at: number; items: NewsItem[] } | null = null;
let inflight: Promise<NewsItem[]> | null = null;

async function request(limit: number, timeoutMs: number): Promise<NewsItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${ENDPOINT}?mode=all&window=7d&limit=${limit}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const body: unknown = await res.json();
    const items = (body as { items?: unknown }).items;
    if (!Array.isArray(items)) return [];
    return items.map((it) => mapItem(it as RawItem)).filter((it): it is NewsItem => it !== null);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveNews(limit = 100, timeoutMs = 8000): Promise<NewsItem[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.items.slice(0, limit);
  if (!inflight) {
    inflight = request(PAGE_SIZE, timeoutMs).then((items) => {
      if (items.length > 0) cache = { at: Date.now(), items };
      return items;
    });
    inflight.finally(() => {
      inflight = null;
    });
  }
  const items = await inflight;
  return items.slice(0, limit);
}
