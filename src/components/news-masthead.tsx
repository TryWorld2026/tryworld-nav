import { Flame, Newspaper } from 'lucide-react';
import Link from 'next/link';
import { hotTopics, latestDaily } from '@/lib/daily-data';
import { formatDateFull, weekdayZh } from '@/lib/news-period';
import { SECTION_WIDTH_CLASS, type SectionWidth } from '@/lib/layout';

/**
 * 资讯频道五个分区共用的报头（2026-11-29 浅色极简版）。
 *
 * 不再用 `.ink-band` 深色舞台：报头改成「眉标 + 大字标题 + 导语 + 右侧两条
 * 速览」，全部走 token，所以在深色未迁移页面上也读得通。
 *
 * `width` 仍然决定内层容器宽度，必须与下方正文一致。
 */
export function NewsMasthead({
  eyebrow,
  title,
  description,
  icon,
  children,
  quickLinks = true,
  width = 'reading',
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  quickLinks?: boolean;
  width?: SectionWidth;
}) {
  const daily = latestDaily();
  const hot = hotTopics[0];
  const hotCount = hotTopics.length;

  return (
    <header className="border-b border-border">
      <div className={`${SECTION_WIDTH_CLASS[width]} py-10 md:py-14`}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end lg:gap-16">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              <span className="text-gongke-accent" aria-hidden="true">
                {icon ?? <Newspaper className="h-3.5 w-3.5" />}
              </span>
              {eyebrow}
            </p>
            <h1 className="mt-3 text-[clamp(48px,6.2vw,84px)] font-semibold leading-[1.04] tracking-[-0.04em] text-foreground">
              {title}
            </h1>
            <p className="mt-4 max-w-[34rem] text-balance text-[17px] leading-[1.7] text-foreground/70">
              {description}
            </p>
            {children && <div className="mt-5">{children}</div>}
          </div>

          {quickLinks && (
            <div className="min-w-0">
              {daily && (
                <Link
                  prefetch={false}
                  href={`/news/daily/${daily.date}`}
                  className="group flex items-start gap-3 border-t border-border py-4 transition-colors hover:text-gongke-accent"
                >
                  <Newspaper className="mt-1 h-4 w-4 shrink-0 text-gongke-accent" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                      最新日报 · <font-ignore>{formatDateFull(daily.date)} {weekdayZh(daily.date)}</font-ignore>
                    </span>
                    <font-ignore>
                      <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-foreground/80">
                        {daily.lead?.title ?? '今日无大事发生'}
                      </span>
                    </font-ignore>
                  </span>
                </Link>
              )}
              {hot && (
                <Link
                  prefetch={false}
                  href="/news/hot"
                  className="group flex items-start gap-3 border-t border-border py-4 transition-colors hover:text-gongke-accent"
                >
                  <Flame className="mt-1 h-4 w-4 shrink-0 text-gongke-accent" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-[12px] uppercase tracking-[0.08em] text-muted-foreground">
                      此刻最热 · {hotCount} 条
                    </span>
                    <font-ignore>
                      <span className="mt-1 line-clamp-2 text-sm leading-relaxed text-foreground/80">{hot.title}</span>
                    </font-ignore>
                  </span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/** 报头里的一行元信息（期数、更新时间等）。 */
export function MastheadMeta({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted-foreground">{children}</div>
  );
}

/** 报头底部的出口链接。 */
export function MastheadLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      prefetch={false}
      href={href}
      className="group inline-flex min-h-6 items-center gap-1 text-sm font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-gongke-accent"
    >
      {children}
    </Link>
  );
}
