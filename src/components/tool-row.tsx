import Link from 'next/link';
import { freshLabel, type CardTool } from '@/lib/card';
import { DATA_EPOCH } from '@/lib/catalog-index';
import { priceShortLabel } from '@/lib/pricing';

/**
 * 工具索引的一行（2026-11-29 浅色极简版）。
 *
 * `/tools` 与首页「最近更新」共用这一个行组件：图标、名字、一句话、价格、
 * 平台、新鲜度。它是 `/tools` 唯一的列表形态 —— 2081 条记录用卡片铺会变成
 * 一堵墙，用行才能一屏扫十几条。
 *
 * 网格在 `md` 以下折叠成三列（图标 / 名字 / 价格 + 描述 + 时间三行），
 * 与首页的行保持同一套响应式规则。
 */
export function ToolRow({ tool }: { tool: CardTool }) {
  const free = tool.price === 'fully-free' || tool.price === 'open-source';
  const platforms = tool.platforms && tool.platforms.length > 0 ? tool.platforms.slice(0, 3).join(' · ') : '—';

  return (
    <Link
      prefetch={false}
      href={`/tools/${tool.slug}`}
      className="grid grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 border-b border-border py-4 transition-colors hover:bg-muted/60 md:grid-cols-[30px_minmax(0,200px)_minmax(0,1fr)_100px_150px_96px] md:gap-5"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={tool.icon}
        alt=""
        width={26}
        height={26}
        loading="lazy"
        decoding="async"
        className="row-start-1 h-[26px] w-[26px] object-contain md:row-auto"
      />
      <span className="row-start-1 truncate text-[19px] font-semibold tracking-[-0.02em] md:row-auto">
        {tool.name}
      </span>
      <span className="col-span-2 truncate text-sm text-muted-foreground md:col-auto">{tool.description}</span>
      <span className={`text-[13px] ${free ? 'text-accent' : 'text-foreground/70'}`}>
        {priceShortLabel(tool.price)}
      </span>
      <span className="hidden truncate text-xs text-muted-foreground md:block">{platforms}</span>
      <span className="col-start-3 row-start-3 whitespace-nowrap text-right text-xs tabular-nums text-muted-foreground md:col-auto md:row-auto">
        {freshLabel(tool.updated, DATA_EPOCH) || '—'}
      </span>
    </Link>
  );
}

export function ToolRowHead() {
  return (
    <div className="hidden grid-cols-[30px_minmax(0,200px)_minmax(0,1fr)_100px_150px_96px] gap-5 border-b border-border py-3 text-[11px] uppercase tracking-[0.08em] text-muted-foreground md:grid">
      <span />
      <span>工具</span>
      <span>一句话</span>
      <span>价格</span>
      <span>平台</span>
      <span className="text-right">更新</span>
    </div>
  );
}
