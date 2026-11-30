import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';

import { FREE_TOKENS, type FreeTokenItem } from '@/lib/free-tokens';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/free-tokens'),
    title: 'Token 羊毛 - 大模型免费额度与免费 API',
    description:
      '现在能免费领的大模型额度：每天、每周、每月可领，以及新人、限时与长期免费。每条都写了门槛、截止和核实日期，按官方价折算人民币。',
  },
  '/free-tokens',
);

/** 标题里通常已经包含提供方，页面又单独显示 provider，重复一次就删掉前缀。 */
function displayTitle(item: FreeTokenItem): string {
  if (item.provider && item.title.startsWith(item.provider)) {
    return item.title.slice(item.provider.length).trim();
  }
  return item.title;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="grid grid-cols-[4.5em_minmax(0,1fr)] gap-2">
      <dt className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">{label}</dt>
      <dd className="m-0 text-foreground/75">{children}</dd>
    </div>
  );
}

export default function FreeTokensPage() {
  return (
    <main className="content-container">
      <header className="pt-14 md:pt-24">
        <span className="block text-[12px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
          <span className="mr-2.5 tabular-nums text-[#c2c2c4]">06</span>
          Perks · 福利
        </span>
        <h1 className="mt-3 text-[clamp(48px,6.2vw,84px)] font-semibold leading-[1.04] tracking-[-0.04em]">
          Token 羊毛
        </h1>
        <p className="mt-4 max-w-[42em] text-[17px] leading-[1.7] text-foreground/70">
          现在能免费领的大模型额度：每天、每周、每月可领，以及新人、限时与长期免费。
          每条都写了门槛、截止和核实日期，并按官方价折算成人民币。
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12.5px] text-muted-foreground">
          <span>
            共 <b className="font-medium text-foreground">{FREE_TOKENS.total}</b> 条
          </span>
          {FREE_TOKENS.updatedAt && <span>更新于 {FREE_TOKENS.updatedAt}</span>}
          <span>数据来源：AIHOT（仅作整理）</span>
        </div>

        <nav aria-label="按领取频率" className="mt-8 flex flex-wrap gap-2">
          {FREE_TOKENS.groups.map((g) => (
            <a
              key={g.key}
              href={`#${g.key}`}
              className="inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] text-foreground/75 ring-1 ring-inset ring-border transition-colors hover:bg-muted hover:text-foreground"
            >
              {g.label}
              <span className="tabular-nums text-[11px] text-muted-foreground">{g.items.length}</span>
            </a>
          ))}
        </nav>
      </header>

      {FREE_TOKENS.groups.map((group) => (
        <section key={group.key} id={group.key} className="scroll-mt-24 pt-16">
          <div className="flex items-end justify-between gap-4 border-b border-border pb-3">
            <h2 className="text-[clamp(24px,2.4vw,32px)] font-semibold tracking-[-0.03em]">{group.label}</h2>
            <span className="pb-1 text-[12px] tabular-nums text-muted-foreground">{group.items.length} 个</span>
          </div>

          <div className="grid gap-x-12 md:grid-cols-2">
            {group.items.map((item) => (
              <article key={`${group.key}-${item.title}`} className="border-b border-border py-6">
                <div className="flex items-start justify-between gap-4">
                  <p className="min-w-0 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                    {item.provider || '未知提供方'}
                  </p>
                  {item.deadline && (
                    <span className="shrink-0 text-[11px] text-[#B8401C]">截止 {item.deadline}</span>
                  )}
                </div>

                <h3 className="mt-1 text-[17px] font-semibold leading-snug tracking-[-0.02em]">
                  {displayTitle(item)}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-foreground/80">{item.amount}</p>

                <details className="group mt-3">
                  <summary className="cursor-pointer list-none text-[12px] text-muted-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">领取方式与门槛 ＋</span>
                    <span className="hidden group-open:inline">领取方式与门槛 －</span>
                  </summary>
                  <dl className="mt-3 space-y-2 text-[12.5px] leading-relaxed">
                    <Row label="怎么领">{item.how}</Row>
                    <Row label="能用在">{item.usable}</Row>
                    <Row label="门槛">{item.threshold}</Row>
                    <Row label="有效期">{item.validity}</Row>
                  </dl>
                </details>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    {item.verifiedAt ? `核实于 ${item.verifiedAt}` : '核实时间未标注'}
                  </span>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[13px] text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-[#B8401C]"
                    >
                      去领 <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      <p className="mt-12 border-t border-border pt-6 text-[12px] leading-relaxed text-muted-foreground">
        数据来源：AIHOT 的 <code>free-tokens.md</code>
        {FREE_TOKENS.updatedAt ? `（${FREE_TOKENS.updatedAt} 更新）` : ''}，本站仅作整理与呈现；
        额度、门槛与截止时间以各提供方的官方页面为准。领取前请自行核对条款。
      </p>

      <p className="mt-4 text-[13px]">
        <Link prefetch={false} href="/tools" className="text-foreground transition-colors hover:text-[#B8401C]">
          回到工具索引 →
        </Link>
      </p>
    </main>
  );
}
