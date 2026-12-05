/**
 * Compile-time assertions, checked by `npx tsc --noEmit`.
 *
 * These are deliberately in a .ts file that no runtime test imports: the
 * assignment must fail (or the @ts-expect-error becomes unused), which is the
 * mechanism that keeps the prose warning from coming back.
 */
import type { CardTool } from '../src/lib/card';
import type { SearchRecord } from '../src/lib/search';
import type { Tool } from '../src/lib/types';
import rawSearchIndex from '../data/search-index.json';

declare const rawTool: Tool;

// A raw Tool has no price / updated / platforms. Passing it to ToolMiniCard
// must be a type error; use cardFromTool() / cardFromRecord().
// @ts-expect-error raw Tool is not a CardTool
export const rawToolIsNotCard: CardTool = rawTool;

// The generated search index is v2 wire (positional tuples + dictionaries),
// not SearchRecord[]. Use decodeSearchIndex().
// @ts-expect-error v2 wire is not SearchRecord[]
export const rawIndexIsNotRecords: SearchRecord[] = rawSearchIndex;
