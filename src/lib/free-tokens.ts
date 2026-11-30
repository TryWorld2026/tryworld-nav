import raw from '../../data/free-tokens.json';
import type { FreeTokensData } from './free-tokens-parse';

/**
 * Token 羊毛的数据入口（2026-11-30）。
 *
 * 数据由 `scripts/fetch-free-tokens.mjs` 在构建前从
 * `https://aihot.news/free-tokens.md` 解析生成；页面只负责呈现，不在这里
 * 做二次加工。`source` / `sourceUrl` 必须保留 —— AIHOT 的公开规则要求保留
 * 机器响应里的来源与 canonical。
 *
 * 类型住在 `free-tokens-parse.ts`：构建脚本、浏览器实时层和这里共用一份，
 * 避免字段名漂移。
 */

export type { FreeTokenItem, FreeTokenGroup, FreeTokensData } from './free-tokens-parse';

export const FREE_TOKENS = raw as FreeTokensData;

export const FREE_TOKEN_COUNT = FREE_TOKENS.total;
