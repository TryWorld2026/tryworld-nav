import fs from 'node:fs';
import path from 'node:path';

/** 与生成脚本共用的 HTML 取字逻辑。检查脚本也用它，保证两边口径一致。 */
const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0',
  middot: '·', hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘',
  ldquo: '“', rdquo: '”', times: '×', copy: '©', reg: '®', trade: '™',
  laquo: '«', raquo: '»', deg: '°', plusmn: '±', yen: '¥', euro: '€',
  pound: '£', cent: '¢', sect: '§', para: '¶', bull: '•', dagger: '†',
  permil: '‰', prime: '′', Prime: '″', rarr: '→', larr: '←', uarr: '↑',
  darr: '↓', harr: '↔', ne: '≠', le: '≤', ge: '≥', minus: '−', sup2: '²',
  sup3: '³', frac12: '½', frac14: '¼', frac34: '¾', ensp: '\u2002',
  emsp: '\u2003', thinsp: '\u2009', zwnj: '\u200c', zwj: '\u200d',
};

export function decodeEntities(text) {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z][a-z0-9]+);/gi, (match, name) => NAMED_ENTITIES[name] ?? match);
}

export function extractText(html) {
  const bodyStart = html.indexOf('<body');
  const bodyEnd = html.lastIndexOf('</body>');
  let body = bodyStart >= 0 && bodyEnd > bodyStart ? html.slice(bodyStart, bodyEnd) : html;
  body = body
    // 动态/实时区域先整块移除：它们由 AIHOT 每日刷新，字符集合不稳定，
    // 不能进入字体子集或覆盖检查（见 src/types/jsx.d.ts）。
    .replace(/<font-ignore\b[^>]*>[\s\S]*?<\/font-ignore>/gi, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]*>/g, ' ');
  return decodeEntities(body);
}

export function* walkHtml(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_next') continue;
      yield* walkHtml(full);
    } else if (entry.name.endsWith('.html')) {
      yield full;
    }
  }
}

export function rangesOf(codepoints) {
  const sorted = [...codepoints].sort((a, b) => a - b);
  const ranges = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    const hex = (n) => n.toString(16).toUpperCase();
    ranges.push(i === j ? `U+${hex(sorted[i])}` : `U+${hex(sorted[i])}-${hex(sorted[j])}`);
    i = j + 1;
  }
  return ranges;
}

/** `U+4E00-9FFF` → [0x4e00, 0x9fff]；用于把清单展开成可 O(1) 查询的 Set。 */
export function expandRanges(ranges) {
  const set = new Set();
  for (const range of ranges) {
    const match = /^U\+([0-9A-F]+)(?:-([0-9A-F]+))?$/.exec(range);
    if (!match) throw new Error(`非法 unicode-range：${range}`);
    const start = parseInt(match[1], 16);
    const end = match[2] ? parseInt(match[2], 16) : start;
    if (end < start) throw new Error(`倒序 unicode-range：${range}`);
    for (let cp = start; cp <= end; cp++) set.add(cp);
  }
  return set;
}

/** 页面上的可见文字按码点去重；空白不要求字形。 */
export function textCodepoints(html) {
  const text = extractText(html);
  const points = new Set();
  for (let i = 0; i < text.length; i++) {
    const cp = text.codePointAt(i);
    if (cp > 0xffff) i++;
    if (cp >= 0x21 && cp !== 0x7f) points.add(cp);
  }
  return points;
}
