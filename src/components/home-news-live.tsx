'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchLiveNews } from '@/lib/aihot-live';
import { formatDateShort } from '@/lib/news';
import type { NewsItem } from '@/lib/types';

/**
 * 首页「今日资讯」的实时层（2026-11-30）。
 *
 * 首屏仍用构建快照（SEO 与无 JS 时可读），挂载后直连 AIHOT 换成最新三条。
 * 失败就保持快照，不显示错误条 —— 首页不该为第三方接口的抖动付出视觉代价。
 */
export function HomeNewsLive({ initial }: { initial: NewsItem[] }) {
  const [items, setItems] = useState(initial);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const live = await fetchLiveNews(3);
      if (!cancelled && live.length > 0) setItems(live.slice(0, 3));
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section className="content-container pt-24 md:pt-36">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="block text-[12px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
            <span className="mr-2.5 tabular-nums text-[#c2c2c4]">05</span>
            Daily · 今日资讯
          </span>
          <h2 className="mt-3 text-[clamp(32px,3.4vw,46px)] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground">
            AIHOT 今天在讨论什么
          </h2>
        </div>
        <Link
          prefetch={false}
          href="/news"
          className="shrink-0 pb-1 text-sm text-foreground/70 transition-colors hover:text-[#B8401C] md:pb-1.5"
        >
          进入资讯频道 →
        </Link>
      </div>

      <div className="mt-7 grid gap-10 md:grid-cols-3 md:gap-12">
        {items.map((it) => (
          <a
            key={it.id}
            href={it.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group block"
          >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
              <span className="text-[#B8401C]">{it.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDateShort(it.publishedAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="min-w-0 truncate">{it.source}</span>
            </div>
            <h3 className="mt-3 text-[clamp(18px,1.6vw,22px)] font-semibold leading-[1.5] tracking-[-0.02em] transition-colors group-hover:text-[#B8401C]">
              {it.title}
            </h3>
            <p className="mt-2.5 line-clamp-3 text-sm leading-[1.75] text-muted-foreground">{it.summary}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
