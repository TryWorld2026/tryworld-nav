'use client';

import { useEffect, useState } from 'react';
import { NewsFeed } from './news-feed';
import { fetchLiveNews } from '@/lib/aihot-live';
import type { NewsItem } from '@/lib/types';

/**
 * `/news` 的实时层（2026-11-30）。
 *
 * 首屏 HTML 只带最新 40 条（SEO / 无 JS 可读）；挂载后并行做两件事：
 *   1. 拉 `/news/feed.json` —— 构建时的完整列表（7 天内全部，约 848 条）；
 *   2. 直连 AIHOT 拉最新 100 条 —— 保证「打开即最新」。
 * 三者按 id 合并、按时间倒序，因此既不会因为接口只给 100 条而丢历史，
 * 也不会因为构建快照过期而看不到今天的内容。
 *
 * 失败分级：实时接口失败但完整列表成功 → 仍显示全部，只标注「实时同步失败」；
 * 两者都失败 → 保留首屏 40 条并明说「显示构建快照」。
 */
export function NewsLive({
  initial,
  total,
  toolLinks,
  buildTime,
}: {
  initial: NewsItem[];
  total: number;
  toolLinks?: Record<string, string[]>;
  buildTime: string;
}) {
  const [items, setItems] = useState(initial);
  const [state, setState] = useState<'syncing' | 'live' | 'loaded' | 'fallback'>('syncing');
  const [syncedAt, setSyncedAt] = useState('');
  const [loadedCount, setLoadedCount] = useState(initial.length);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [liveResult, fullResult] = await Promise.allSettled([
        fetchLiveNews(100),
        fetch('/news/feed.json', { headers: { Accept: 'application/json' } }).then(async (res) => {
          if (!res.ok) return [] as NewsItem[];
          const body: unknown = await res.json();
          return Array.isArray(body) ? (body as NewsItem[]) : [];
        }),
      ]);
      if (cancelled) return;

      const live = liveResult.status === 'fulfilled' ? liveResult.value : [];
      const full = fullResult.status === 'fulfilled' ? fullResult.value : [];

      const merged = new Map(initial.map((it) => [it.id, it]));
      for (const it of full) merged.set(it.id, it);
      for (const it of live) merged.set(it.id, it);
      const next = [...merged.values()].sort((a, b) =>
        String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')),
      );
      setItems(next);
      setLoadedCount(next.length);

      if (live.length > 0) {
        setSyncedAt(
          new Date().toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Asia/Shanghai',
          }),
        );
        setState('live');
      } else if (full.length > 0) {
        setState('loaded');
      } else {
        setState('fallback');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initial]);

  const label =
    state === 'syncing'
      ? '正在同步 AIHOT…'
      : state === 'live'
        ? `已同步最新 · ${syncedAt} · 共 ${loadedCount} 条`
        : state === 'loaded'
          ? `已加载 ${total} 条（实时同步失败，显示构建快照）`
          : '显示构建快照（同步失败，可刷新重试）';
  const dot =
    state === 'live'
      ? 'bg-[#1C7A5E]'
      : state === 'loaded'
        ? 'bg-gongke-orange'
        : state === 'fallback'
          ? 'bg-foreground/30'
          : 'bg-gongke-orange';

  return (
    <>
      <div className="content-container flex justify-end pb-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
          {label}
        </span>
      </div>
      <NewsFeed items={items} toolLinks={toolLinks} buildTime={buildTime} />
    </>
  );
}
