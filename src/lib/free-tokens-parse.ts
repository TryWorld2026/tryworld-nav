/**
 * AIHOT `free-tokens.md` 的解析器（2026-11-30）。
 *
 * 刻意保持**零 import**，因为有两个调用方：
 *   1. 构建脚本 `scripts/fetch-free-tokens.mjs`（Node 原生 TS 解析直接 import）；
 *   2. 浏览器端 `/free-tokens` 的实时同步（同一份字段与分组规则）。
 *
 * 两边共用一个实现，AIHOT 改了 Markdown 结构时只需要修这里一次。
 * 不读文件、不发请求：Markdown 文本由调用方传入。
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

const SOURCE_URL = 'https://aihot.news/free-tokens';
const SOURCE_MD = 'https://aihot.news/free-tokens.md';

type DraftItem = {
  title: string;
  provider?: string;
  amount?: string;
  how?: string;
  usable?: string;
  threshold?: string;
  validity?: string;
  deadline?: string;
  verifiedRaw?: string;
  url?: string;
};

const FIELD_KEYS: Record<string, Exclude<keyof DraftItem, 'title'>> = {
  提供方: 'provider',
  能领多少: 'amount',
  怎么领: 'how',
  能用在: 'usable',
  门槛: 'threshold',
  有效期: 'validity',
  截止: 'deadline',
  核实: 'verifiedRaw',
  去领: 'url',
};

function groupKey(label: string): string {
  if (label.includes('每天')) return 'daily';
  if (label.includes('每周')) return 'weekly';
  if (label.includes('每月')) return 'monthly';
  return 'other';
}

function toItem(draft: DraftItem): FreeTokenItem {
  return {
    title: draft.title,
    provider: draft.provider ?? '',
    amount: draft.amount ?? '',
    how: draft.how ?? '',
    usable: draft.usable ?? '',
    threshold: draft.threshold ?? '',
    validity: draft.validity ?? '',
    deadline: draft.deadline ?? null,
    verifiedAt: draft.verifiedRaw?.match(/\d{4}-\d{2}-\d{2}(?: \d{2}:\d{2})?/)?.[0] ?? null,
    url: draft.url ?? null,
  };
}

export function parseFreeTokens(md: string): FreeTokensData {
  const lines = md.split(/\r?\n/);
  const updatedLine = lines.find((line) => /^-\s*更新[：:]/.test(line));
  const updatedAt = updatedLine
    ? updatedLine.replace(/^-\s*更新[：:]?\s*/, '').replace(/（北京时间）\s*$/, '').trim()
    : null;

  const groups: FreeTokenGroup[] = [];
  let group: FreeTokenGroup | null = null;
  let item: DraftItem | null = null;

  const flush = () => {
    if (group && item && item.title) group.items.push(toItem(item));
    item = null;
  };

  for (const raw of lines) {
    const line = raw.trim();

    // 「每天都能领（14 个）」这类分组标题；全角/半角括号都兼容。
    const h2 = line.match(/^##\s+(.+?)[（(](\d+)\s*个[）)]/);
    if (h2) {
      flush();
      const label = h2[1].trim();
      if (label.includes('回答提示')) {
        group = null;
        continue;
      }
      group = { key: groupKey(label), label, items: [] };
      groups.push(group);
      continue;
    }
    if (line.startsWith('## ')) {
      flush();
      group = null;
      continue;
    }

    const h3 = line.match(/^###\s+(.+)/);
    if (h3) {
      flush();
      if (group) item = { title: h3[1].trim() };
      continue;
    }

    const field = line.match(/^-\s+([^：:]{1,10})[：:]\s*(.*)$/);
    if (!field || !item) continue;
    const key = FIELD_KEYS[field[1].trim()];
    if (!key) continue;
    item[key] = field[2].trim();
  }
  flush();

  const cleanGroups = groups.filter((g) => g.items.length > 0);

  return {
    source: 'AIHOT',
    sourceUrl: SOURCE_URL,
    sourceMd: SOURCE_MD,
    updatedAt,
    total: cleanGroups.reduce((n, g) => n + g.items.length, 0),
    groups: cleanGroups,
  };
}
