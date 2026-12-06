import Link from 'next/link';
import { asset } from '@/lib/assets';
import {
  friendLinks,
  hotTools,
  newestTools,
  newsItems,
  sections,
  toolBySlug,
  tools,
  toolsByCategory,
} from '@/lib/data';
import { VERDICTS } from '@/lib/tool-verdicts';
import { cardFromTool } from '@/lib/card-server';
import { freshLabel } from '@/lib/card';
import { DATA_EPOCH } from '@/lib/catalog-index';
import { priceShortLabel } from '@/lib/pricing';
import { HeroSearch } from './hero-search';
import { HomeNewsLive } from './home-news-live';
import { WallLoader } from './wall-loader';
import { shotSrcSet } from './tool-card';

/**
 * 首页（2026-11-29 浅色极简版）。
 *
 * 页面顺序是一条阅读路径，不是一个目录：
 *   大字 → 搜索 → 真实界面 → 本期三个选择 → 编辑判断 → 场景索引 →
 *   工具表 → 今日资讯 → 收尾。
 *
 * 每一节只做一件事。工具卡不再出现 —— 首页给判断和入口，扫读交给 `/tools`。
 */

const PICKS = ['cursor', 'jimeng-ai', 'gamma'];
/**
 * 首页工具墙播放的数量。两个副本 → 无缝循环；12 张在 47s 内走完（速度与原来
 * 28 张 / 110s 一致：每张都占 3.9s）。
 *
 * 为什么从 28 降到 12：每张 800w webp 平均 22.8 KB，28 张就是 640 KB —— 手机
 * 上首屏之外最大的一笔流量，而且它会在读者点下一篇文章时跟 RSC payload 抢带宽。
 * 12 张约 274 KB。工具墙是装饰性的（aria-hidden），少几张不影响「真实界面」这个
 * 信息量，循环周期 47s 也远长于一次浏览的停留视线。
 */
const WALL_SIZE = 12;

function wallTools() {
  const seen = new Set<string>();
  const out: typeof newestTools = [];
  for (const t of [...hotTools, ...newestTools]) {
    if (!t.image || seen.has(t.slug)) continue;
    seen.add(t.slug);
    out.push(t);
    if (out.length >= WALL_SIZE) break;
  }
  return out;
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="block text-[12px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
      {children}
    </span>
  );
}

function SectionHead({
  label,
  title,
  href,
  more,
}: {
  label: string;
  title: string;
  href?: string;
  more?: string;
}) {
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
      <div>
        <Label>{label}</Label>
        <h2 className="mt-3 text-[clamp(32px,3.4vw,46px)] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground">
          {title}
        </h2>
      </div>
      {href && more && (
        <Link
          prefetch={false}
          href={href}
          className="shrink-0 pb-1 text-sm text-foreground/70 transition-colors hover:text-[#B8401C] md:pb-1.5"
        >
          {more} →
        </Link>
      )}
    </div>
  );
}

export function HomeHero() {
  const wall = wallTools();
  const loop = [0, 1];

  return (
    <section className="content-container pt-16 text-center md:pt-24 lg:pt-28">
      <p className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
        <span className="h-[5px] w-[5px] rounded-full bg-gongke-orange" aria-hidden="true" />
        试界 TryWorld · 宁夏青年 AI 共创社区
      </p>

      <h1 className="mt-5 text-[clamp(54px,9.4vw,128px)] font-semibold leading-[1.02] tracking-[-0.035em]">
        尝试<span className="-mr-[0.35em]">，</span>
        <br className="md:hidden" />
        即世界。
      </h1>

      <p className="mx-auto mt-6 max-w-[33em] text-balance text-base leading-[1.75] text-foreground/70 md:text-[18px]">
        收录 <b className="font-medium text-foreground">{tools.length}</b> 个可上手的工具，写了{' '}
        <b className="font-medium text-foreground">{Object.keys(VERDICTS).length}</b> 条编辑判断。
        <br className="hidden sm:block" />
        每一条判断都写清楚<span className="whitespace-nowrap">「不适合谁」</span> —— 按你想做的事找，不按热度排行。
      </p>

      <HeroSearch className="mx-auto mt-9 max-w-[640px]" />

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/tools"
          data-testid="hero-tools-cta"
          className="inline-flex h-[52px] items-center gap-2 rounded-full bg-foreground px-7 text-[15px] font-medium text-background transition-all hover:-translate-y-px hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
        >
          开始尝试 <span aria-hidden="true">→</span>
        </Link>
        <Link
          href="/decide"
          data-testid="hero-decide-cta"
          className="inline-flex h-[52px] items-center gap-2 rounded-full px-7 text-[15px] font-medium text-foreground ring-1 ring-inset ring-border transition-all hover:-translate-y-px hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
        >
          帮我选一个
        </Link>
      </div>

      <p className="mt-5 text-[13px] text-muted-foreground">
        或从{' '}
        <Link href="/categories" className="border-b border-border pb-px transition-colors hover:border-foreground hover:text-foreground">
          26 个场景
        </Link>开始 ↓
      </p>
      <WallLoader />
      <input type="checkbox" id="wall-pause" className="wall-toggle sr-only" aria-label="暂停工具墙滚动" />
      <div className="wall-frame mt-14 rounded-3xl bg-muted p-3 ring-1 ring-inset ring-foreground/[0.03]">
        <div className="wall-viewport" aria-hidden="true">
          <div className="wall-track flex w-max">
            {loop.map((copy) => (
              <div
                key={copy}
                className="flex shrink-0 gap-3 pr-3"
                aria-hidden={copy === 1 ? 'true' : undefined}
              >
                {wall.map((t, i) => (
                  <figure
                    key={`${t.slug}-${copy}`}
                    className="block w-[220px] shrink-0 overflow-hidden rounded-2xl bg-muted shadow-[0_1px_2px_rgba(11,11,12,0.06),0_12px_32px_-18px_rgba(11,11,12,0.25)] md:w-[300px]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset(t.image!)}
                      srcSet={shotSrcSet(t.image!)}
                      sizes="(min-width: 768px) 300px, 220px"
                      alt=""
                      className="aspect-[4/3] w-full object-cover object-top"
                      // 延迟到 load 之后由 WallLoader 翻成 eager（见 components/wall-loader.tsx）。
                      // 不能用纯 lazy：跑马灯靠 transform 平移，浏览器不会为
                      // transform 进场中的图触发懒加载，实测第 5/6 张已完整
                      // 可见时仍 blank。也不能让 28 张图 eager——那会生成 28 个
                      // <link rel=preload>（约 600 KB），跟首屏字体抢带宽，把
                      // LCP 推到 3 s。折中：HTML 里是 lazy，load 事件后立刻翻
                      // 回 eager，首屏关键资源先走，跑马灯也不会留白。
                      loading="lazy"
                      fetchPriority="low"
                      data-wall-img=""
                      decoding="async"
                    />
                  </figure>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="wall-caption mt-3 flex items-center justify-between px-1 text-[12px] text-muted-foreground">
        <span>真实界面，不是渲染图</span>
        <span className="flex items-center gap-3">
          <label
            htmlFor="wall-pause"
            className="wall-play -my-2.5 inline-flex min-h-11 cursor-pointer select-none items-center rounded-full text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
          >
            <span className="wall-play-label">暂停播放</span>
            <span className="wall-pause-label hidden">继续播放</span>
          </label>
          <span>共 {wall.length} 个产品</span>
        </span>
      </div>
    </section>
  );
}

export function HomePicks() {
  const picks = PICKS.map((slug) => {
    const tool = toolBySlug.get(slug);
    const verdict = VERDICTS[slug];
    if (!tool || !verdict) return null;
    return { tool, verdict, card: cardFromTool(tool) };
  }).filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (picks.length === 0) return null;

  return (
    <section className="content-container pt-24 md:pt-36">
      <SectionHead label="Selected · 本期选择" title="这周值得动手的三件" href="/decide" more="全部判断" />
      <div className="mt-8 border-t border-border">
        {picks.map(({ tool, verdict, card }) => (
          <Link
            key={tool.slug}
            prefetch={false}
            href={`/tools/${tool.slug}`}
            className="group grid grid-cols-1 gap-2 border-b border-border py-6 transition-[padding] duration-200 hover:pl-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-6 md:py-8"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h3 className="text-[clamp(26px,2.9vw,40px)] font-semibold leading-tight tracking-[-0.03em] transition-colors group-hover:text-[#B8401C]">
                  {tool.name}
                </h3>
                <span className="text-[15px] text-foreground/70">{tool.description}</span>
              </div>
              <p className="mt-1.5 max-w-[46em] text-sm leading-relaxed text-muted-foreground">{verdict.diff}</p>
            </div>
            <div className="text-left text-[13px] leading-[1.9] text-muted-foreground md:text-right">
              <div>
                <span className="text-foreground">{priceShortLabel(card.price)}</span>
                {card.platforms && card.platforms.length > 0 && <> · {card.platforms.slice(0, 3).join(' · ')}</>}
              </div>
              <div>
                {freshLabel(card.updated, DATA_EPOCH) || '更新较早'}
                <span className="ml-2 inline-block opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true">
                  →
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function HomeStatement() {
  return (
    <section className="mt-24 bg-muted py-20 text-center md:mt-36 md:py-32">
      <div className="content-container">
        <Label>Verdicts · 编辑判断</Label>
        <p className="mx-auto mt-6 max-w-[20em] text-balance text-[clamp(34px,4.9vw,68px)] font-semibold leading-[1.22] tracking-[-0.035em] [font-feature-settings:'halt']">
          {Object.keys(VERDICTS).length} 条判断。适合谁，也写清楚
          <span className="underline decoration-gongke-orange decoration-[4px] underline-offset-[10px]">不适合谁</span>。
        </p>
        <p className="mt-8 text-sm text-foreground/70">
          <Link prefetch={false} href="/decide" className="transition-colors hover:text-[#B8401C]">
            看看我们怎么判断 <span aria-hidden="true">→</span>
          </Link>
        </p>
      </div>
    </section>
  );
}

export function HomeScenes() {
  const sorted = [...sections]
    .map((s) => ({ ...s, count: toolsByCategory(s.slug).length }))
    .sort((a, b) => b.count - a.count);

  return (
    <section className="content-container pt-24 md:pt-36">
      <SectionHead label="Scenes · 按场景" title="从你想做的事开始" href="/categories" more="全部 26 个场景" />
      <div className="mt-7 grid grid-cols-2 gap-x-7 md:grid-cols-4 md:gap-x-12">
        {sorted.map((s) => (
          <Link
            key={s.slug}
            prefetch={false}
            href={`/categories/${s.slug}`}
            className="flex items-baseline justify-between gap-3 border-b border-border py-3 text-base transition-colors hover:text-[#B8401C]"
          >
            <span className="min-w-0 truncate">{s.name}</span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{s.count}</span>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-[13px] text-muted-foreground">
        按完整工序选工具？看{' '}
        <Link
          prefetch={false}
          href="/guides"
          className="text-[#B8401C] underline decoration-border underline-offset-4 transition-colors hover:decoration-[#B8401C]"
        >
          场景指南（短剧 · 论文 · 电商 · 一人公司）
        </Link>
      </p>
    </section>
  );
}

export function HomeIndex() {
  const rows = newestTools.slice(0, 8).map(cardFromTool);
  const updatedLabel = DATA_EPOCH
    ? new Date(DATA_EPOCH * 86_400_000).toISOString().slice(0, 10).replace(/-/g, '.')
    : '—';

  return (
    <section className="content-container pt-24 md:pt-36">
      <SectionHead label="Index · 工具索引" title="最近更新的八个" href="/tools" more={`全部 ${tools.length} 个工具`} />

      <div className="mt-7 border-t border-border">
        <div className="hidden grid-cols-[30px_minmax(0,220px)_minmax(0,1fr)_100px_150px_80px] gap-5 border-b border-border py-3 text-[11px] uppercase tracking-[0.08em] text-muted-foreground lg:grid">
          <span />
          <span>工具</span>
          <span>一句话</span>
          <span>价格</span>
          <span>平台</span>
          <span className="text-right">更新</span>
        </div>

        {rows.map((r) => {
          const free = r.price === 'fully-free' || r.price === 'open-source';
          return (
            <Link
              key={r.slug}
              prefetch={false}
              href={`/tools/${r.slug}`}
              className="grid grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 border-b border-border py-4 transition-colors hover:bg-muted/60 lg:grid-cols-[30px_minmax(0,220px)_minmax(0,1fr)_100px_150px_80px] lg:gap-5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.icon} alt="" width={26} height={26} loading="lazy" decoding="async" className="row-start-1 h-[26px] w-[26px] object-contain lg:row-auto" />
              <span className="row-start-1 truncate text-[19px] font-semibold tracking-[-0.02em] lg:row-auto">{r.name}</span>
              <span className="col-span-2 truncate text-sm text-muted-foreground lg:col-auto">{r.description}</span>
              <span className={`text-[13px] ${free ? 'text-accent' : 'text-foreground/70'}`}>{priceShortLabel(r.price)}</span>
              <span className="hidden truncate text-xs text-muted-foreground lg:block">
                {r.platforms && r.platforms.length > 0 ? r.platforms.slice(0, 3).join(' · ') : '—'}
              </span>
              <span className="col-start-3 row-start-3 whitespace-nowrap text-right text-xs tabular-nums text-muted-foreground lg:col-auto lg:row-auto">
                {freshLabel(r.updated, DATA_EPOCH) || '—'}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted-foreground">
        <span>
          8 / {tools.length} · 数据更新至 {updatedLabel}
        </span>
        <Link prefetch={false} href="/tools" className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-[#B8401C]">
          浏览全部 {tools.length} 个工具 <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

export function HomeNews() {
  const items = newsItems.slice(0, 3);
  if (items.length === 0) return null;
  return (
    <font-ignore>
      <HomeNewsLive initial={items} />
    </font-ignore>
  );
}

export function HomeCloser() {
  return (
    <section className="mt-24 bg-[#0B0B0C] py-24 text-center text-white md:mt-36 md:py-32">
      <div className="content-container">
        <span className="block text-[12px] font-medium uppercase tracking-[0.1em] text-white/45">Explore by trying</span>
        <h2 className="mx-auto mt-5 max-w-[18em] text-balance text-[clamp(40px,6vw,84px)] font-semibold leading-[1.08] tracking-[-0.04em]">
          从你想做的事开始。
        </h2>
        <p className="mx-auto mt-5 max-w-[32em] text-[16px] leading-relaxed text-white/60">
          {tools.length} 个工具在那里。选一个，动手，比收藏一百个更有用。
        </p>
        <Link
          prefetch={false}
          href="/tools"
          className="mt-8 inline-flex h-[52px] items-center gap-2 rounded-full bg-white px-7 text-[15px] font-medium text-foreground transition-all hover:-translate-y-px hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#0B0B0C]"
        >
          进入工具目录 <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

export function HomeFriendLinks() {
  if (friendLinks.length === 0) return null;
  return (
    <div className="content-container mt-14 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span>友情链接</span>
      {friendLinks.map((l) => (
        <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-foreground">
          {l.name}
        </a>
      ))}
    </div>
  );
}
