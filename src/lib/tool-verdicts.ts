/**
 * 「怎么选」判断数据的服务端入口。
 *
 * 数据住在 `data/verdicts.json`（一条一行，人工维护）；这里只做加载与
 * slug 索引，不再把 4,000 行数据写成 TS 常量。
 *
 * 客户端不要 import 这个文件：客户端用的是 `data/verdict-index.json`
 * （由 `scripts/gen-verdict-index.mjs` 从同一份数据生成，只含判断 +
 * 卡片需要的事实）。
 */
import raw from '../../data/verdicts.json';

export type ToolVerdict = {
  bestFor: string[];
  notFor?: string[];
  diff?: string;
  vs?: string;
  price?: {
    freeTier?: string;
    from?: number;
    currency?: 'CNY' | 'USD';
    period?: '月' | '年' | '次';
    checkedAt: string;
  };
  confidence: 'editor' | 'sourced';
};

type VerdictRow = ToolVerdict & { slug: string };

const rows = raw as unknown as VerdictRow[];

export const VERDICTS: Record<string, ToolVerdict> = Object.fromEntries(
  rows.map(({ slug, ...verdict }) => [slug, verdict]),
);

/** 按 slug 取判断数据。没有条目的工具返回 null —— 渲染层据此降级。 */
export function verdictBySlug(slug: string): ToolVerdict | null {
  return VERDICTS[slug] ?? null;
}