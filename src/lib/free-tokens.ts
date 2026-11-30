import raw from '../../data/free-tokens.json';

/**
 * Token 羊毛的数据入口（2026-11-30）。
 *
 * 数据由 `scripts/fetch-free-tokens.mjs` 在构建前从
 * `https://aihot.news/free-tokens.md` 解析生成；页面只负责呈现，不在这里
 * 做二次加工。`source` / `sourceUrl` 必须保留 —— AIHOT 的公开规则要求保留
 * 机器响应里的来源与 canonical。
 */

export type FreeTokenItem = {
  title: string;
  provider: string;
  amount: string;
  how: string;
  usable: string;
  threshold: string;
  validity: string;
  deadline: string | null;
  verifiedAt: string | null;
  url: string | null;
};

export type FreeTokenGroup = {
  key: string;
  label: string;
  items: FreeTokenItem[];
};

export type FreeTokensData = {
  source: string;
  sourceUrl: string;
  sourceMd: string;
  updatedAt: string | null;
  total: number;
  groups: FreeTokenGroup[];
};

export const FREE_TOKENS = raw as FreeTokensData;

export const FREE_TOKEN_COUNT = FREE_TOKENS.total;
