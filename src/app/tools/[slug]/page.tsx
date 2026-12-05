import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ToolActions } from '@/components/tool-actions';
import { ToolInfoPanel } from '@/components/tool-info-panel';
import { ToolProse } from '@/components/tool-details';
import { ToolVerdict } from '@/components/tool-verdict';
import { ToolNewsPanel } from '@/components/tool-news-panel';
import { ToolRow } from '@/components/tool-row';
import { JsonLd } from '@/components/json-ld';
import { ToolRowCard } from '@/components/tool-card';

import {
  SITE,
  extrasBySlug,
  latestAdditions,
  moreTools,
  relatedTools,
  toolBySlug,
  tools,
} from '@/lib/data';
import { cardFromTool } from '@/lib/card-server';
import { asset } from '@/lib/assets';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export function generateStaticParams() {
  return tools.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = toolBySlug.get(slug);
  if (!tool) return { title: '工具未找到' };

  const extras = extrasBySlug(slug);
  const description = extras?.description || tool.description;

  return withOg(
    {
      ...canonical(`/tools/${slug}`),
      title: { absolute: `${tool.name} - ${tool.description} | ${SITE.name}` },
      description,
      keywords: [
        tool.name,
        `${tool.name}官网`,
        `${tool.name}官网入口`,
        `${tool.name}下载`,
        `${tool.name}网页版`,
      ],
    },
    `/tools/${slug}`,
    // R2 媒体外置后，OG 图不能仍是站点相对路径：分享卡片会 404。
    { image: asset(tool.image) },
  );
}

function formatUpdated(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`;
}

/**
 * 工具详情（2026-11-29 浅色极简版）。
 *
 * 顺序是刻意的：名字 → 怎么选 → 截图 → 关于 → 右侧事实。
 * 判断在截图之前，因为 2081 个页面里只有它是别处没有的；
 * 截图退到判断之后，作为证据而不是主角。
 */
export default async function ToolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = toolBySlug.get(slug);
  if (!tool) notFound();

  const extras = extrasBySlug(slug);
  const primary = tool.categories[0];
  const updatedLabel = extras?.updated ? formatUpdated(extras.updated) : '';
  const platforms = (extras?.platforms ?? []).map((p) => p.name);
  const status = extras?.status;
  const statusLabel =
    status === 'dead'
      ? '已停运'
      : status === 'acquired'
        ? '已并入其他产品'
        : status === 'shutting-down'
          ? '即将关停'
          : status === 'renamed'
            ? '已更名'
            : status === 'distressed'
              ? '破产重组中'
              : status && status !== 'active'
                ? '状态待确认'
                : '';
  const unavailable = status === 'dead' || status === 'acquired' || status === 'shutting-down';
  // 与页面上面包屑同构：工具 / 主分类 / 当前工具。最后一个 item 也给出 URL，
  // 让抓取器不必猜测当前页地址。
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '工具', item: `${SITE.url}/tools` },
      ...(primary
        ? [{ '@type': 'ListItem', position: 2, name: primary.name, item: `${SITE.url}/categories/${primary.slug}` }]
        : []),
      {
        '@type': 'ListItem',
        position: primary ? 3 : 2,
        name: tool.name,
        item: `${SITE.url}/tools/${slug}`,
      },
    ],
  };

  return (
    <div className="content-container" data-font={primary ? `cat-${primary.slug}` : 'tools-index'}>
      <JsonLd data={breadcrumb} />
      <nav aria-label="面包屑" className="flex min-w-0 items-center gap-2 pt-7 text-[12px] text-muted-foreground">
        <Link prefetch={false} href="/tools" className="shrink-0 transition-colors hover:text-foreground">
          工具
        </Link>
        {primary && (
          <>
            <span aria-hidden="true" className="text-[#76767b]">/</span>
            <Link
              prefetch={false}
              href={`/categories/${primary.slug}`}
              className="shrink-0 transition-colors hover:text-foreground"
            >
              {primary.name}
            </Link>
          </>
        )}
        <span aria-hidden="true" className="text-[#76767b]">/</span>
        <span aria-current="page" className="truncate">{tool.name}</span>
      </nav>

      <div className="flex flex-col gap-6 pt-7 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-5">
          <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-muted ring-1 ring-inset ring-foreground/[0.04]">
            {tool.icon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={asset(tool.icon)} alt="" width={52} height={52} className="h-[52px] w-[52px] object-contain" />
            ) : (
              <span className="text-2xl font-semibold">{tool.name.slice(0, 1)}</span>
            )}
          </div>

          <div className="min-w-0">
            <h1 className="text-[clamp(40px,4.6vw,60px)] font-semibold leading-[1.05] tracking-[-0.035em]">
              {tool.name}
            </h1>
            <p className="mt-2 text-[18px] leading-relaxed text-foreground/70">{tool.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
              {extras?.pricing && <span className="font-medium text-foreground">{extras.pricing}</span>}
              {platforms.length > 0 && <span>{platforms.join(' · ')}</span>}
              {updatedLabel && <span>更新于 {updatedLabel}</span>}
              {primary && (
                <Link prefetch={false} href={`/categories/${primary.slug}`} className="transition-colors hover:text-foreground">
                  {primary.name}
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ToolActions
            slug={tool.slug}
            name={tool.name}
            description={tool.description}
            icon={tool.icon}
            {...(primary
              ? { category: { slug: primary.slug, name: primary.name, color: primary.color } }
              : {})}
          />
          {extras?.external && (
            <a
              href={extras.external}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 text-sm font-medium text-background transition-all hover:-translate-y-px hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 sm:w-auto"
            >
              访问官网 <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>

      {statusLabel && (
        <div className="mt-6 flex flex-col gap-1 rounded-xl border border-foreground/10 bg-foreground/[0.03] p-4 text-sm leading-relaxed">
          <p className="font-medium text-foreground">当前状态：{statusLabel}</p>
          {extras?.changeSummary && <p className="text-muted-foreground">{extras.changeSummary}</p>}
          {extras?.verifiedAt && (
            <p className="text-xs text-muted-foreground">最后复核：{extras.verifiedAt}</p>
          )}
        </div>
      )}

      {!unavailable && (
        <div className="mt-10 border-t border-border pt-9">
          <ToolVerdict slug={tool.slug} />
        </div>
      )}

      {tool.image && (
        <div className="mt-9 overflow-hidden rounded-3xl ring-1 ring-inset ring-foreground/5 shadow-[0_30px_70px_-40px_rgba(11,11,12,0.35)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={asset(tool.image)}
            alt={`${tool.name} 截图`}
            width={1600}
            height={900}
            loading="lazy"
            decoding="async"
            className="aspect-[16/9] w-full object-cover object-top"
          />
        </div>
      )}

      {/* 2026-12-01：双栏从 `md`（768）挪到 `lg`（1024）。768 实测容器 713px，
          固定 300px 侧栏 + 64px 间距后正文只剩 **349px**，16px 正文一行约 22 个
          字，读三段就要换行。平板先单栏，正文吃满 713px，侧栏落到文末。 */}
      <div className="mt-14 grid gap-12 pb-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-16">
        <div className="min-w-0 max-w-[48rem]">
          {extras?.prose ? <ToolProse prose={extras.prose} /> : null}
        </div>

        <aside className="min-w-0 space-y-9 lg:sticky lg:top-[92px] lg:self-start">
          <ToolInfoPanel info={extras?.info ?? []} platforms={extras?.platforms ?? []} />
          <font-ignore>
            <ToolNewsPanel slug={tool.slug} name={tool.name} />
          </font-ignore>

          <div>
            <h2 className="mb-2 text-[13px] font-medium tracking-[0.04em] text-muted-foreground">类似工具</h2>
            <div>
              {relatedTools(tool.slug, 6).map((t) => (
                <ToolRowCard key={t.slug} tool={cardFromTool(t)} />
              ))}
            </div>
          </div>

          <div>
            <h2 className="mb-2 text-[13px] font-medium tracking-[0.04em] text-muted-foreground">最新收录</h2>
            <div>
              {latestAdditions.slice(0, 4).map((t) => (
                <ToolRowCard key={t.slug} tool={cardFromTool(t)} />
              ))}
            </div>
          </div>
        </aside>
      </div>

      <section className="border-t border-border pt-10">
        <h2 className="text-[clamp(28px,3vw,40px)] font-semibold tracking-[-0.03em]">更多 AI 工具</h2>
        <div className="mt-4">
          {moreTools(tool.slug, 6).map((t) => (
            <ToolRow key={t.slug} tool={cardFromTool(t)} />
          ))}
        </div>
      </section>
    </div>
  );
}
