/**
 * 价格 / 平台事实巡检（只读）。
 *
 * 对每个 active 工具打开官网，收集两类**页面明确写出**的证据：
 *   - 平台：指向 App Store / Google Play / Chrome 商店的可见链接
 *   - 价格：含「免费 / 定价 / 套餐 / 会员 / 订阅 / 付费」的短句
 * 没有价格的工具会额外打开一次「定价 / Pricing」页（每站最多一次）。
 *
 * 它只写 work/facts-audit.json，不改 data/。应用规则在 apply-facts.mjs。
 *
 *   node scripts/audit-facts.mjs --limit 20 --concurrency 6
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const args = new Map(
  process.argv
    .slice(2)
    .filter((a) => a.startsWith('--') && a.includes('='))
    .map((a) => {
      const [k, ...rest] = a.split('=');
      return [k.slice(2), rest.join('=')];
    }),
);
const LIMIT = Number(args.get('limit') ?? 0);
const CONCURRENCY = Number(args.get('concurrency') ?? 6);
const OUT = args.get('out') ?? 'work/facts-audit.json';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const tools = JSON.parse(readFileSync('data/tools.json', 'utf8'));
const extras = JSON.parse(readFileSync('data/tool-extras.json', 'utf8'));

const targets = tools
  .filter((t) => {
    const e = extras[t.slug];
    return (
      e?.external &&
      ['active', 'renamed', 'distressed'].includes(e.status ?? 'active')
    );
  })
  .slice(0, LIMIT || undefined);

mkdirSync('work', { recursive: true });
const results = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : [];
const done = new Set(results.map((x) => x.slug));
const todo = targets.filter((t) => !done.has(t.slug));
console.log(`todo ${todo.length} / ${targets.length}`);

const clean = (s) =>
  String(s || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&[^;]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function snippets(text, re, max = 3) {
  const out = [];
  for (const m of text.matchAll(re)) {
    const start = Math.max(0, m.index - 30);
    out.push(text.slice(start, m.index + 40).trim());
    if (out.length >= max) break;
  }
  return out;
}

async function fetchPage(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml' },
    redirect: 'follow',
    signal: AbortSignal.timeout(20_000),
  });
  return { status: res.status, finalUrl: res.url, html: await res.text() };
}

async function auditOne(tool) {
  const extra = extras[tool.slug];
  const entry = {
    slug: tool.slug,
    name: tool.name,
    external: extra.external,
    pricingBefore: extra.pricing ?? '',
    platformsBefore: (extra.platforms ?? []).map((p) => p.name),
  };
  try {
    const page = await fetchPage(extra.external);
    entry.status = page.status;
    entry.finalUrl = page.finalUrl;
    if (page.status >= 400) throw new Error(`status ${page.status}`);
    const html = page.html;
    const text = clean(html);
    entry.textLength = text.length;

    entry.appLinks = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
      .map((m) => ({
        href: (m[1].match(/href=["']([^"']+)/i) || [])[1] ?? '',
        text: clean(m[2]).slice(0, 60),
      }))
      .filter((a) => /apps\.apple\.com|play\.google\.com|chromewebstore\.google\.com|chrome\.google\.com\/webstore/i.test(a.href))
      .slice(0, 8);

    entry.freeSnippets = snippets(text, /完全免费|永久免费|免费开源|免费使用|免费试用|免费体验|免费版/g);
    entry.priceSnippets = snippets(text, /定价|价格|套餐|订阅|会员|付费|Pricing/gi);
    entry.hasFree = /免费/.test(text);
    entry.hasPriceWords = /定价|价格|套餐|订阅|会员|付费|Pricing/i.test(text);

    // 没有价格时，再看一次「定价 / 价格 / Pricing」页（每站最多一次）。
    if (!extra.pricing) {
      const link = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
        .map((m) => ({
          href: (m[1].match(/href=["']([^"']+)/i) || [])[1] ?? '',
          text: clean(m[2]),
        }))
        .find(
          (a) =>
            a.href &&
            /^(https?:)?\//.test(a.href) &&
            /定价|价格|pricing|plans?/i.test(a.text || a.href),
        );
      if (link) {
        try {
          const pricingUrl = new URL(link.href, page.finalUrl).toString();
          const p = await fetchPage(pricingUrl);
          if (p.status < 400) {
            const pt = clean(p.html);
            entry.pricingUrl = p.finalUrl;
            entry.pricingText = pt.slice(0, 4000);
            entry.pricingFree = /免费/.test(pt);
            entry.pricingHasPrice = /定价|价格|套餐|订阅|会员|付费|Pricing/i.test(pt);
            entry.pricingSnippets = snippets(pt, /完全免费|永久免费|免费开源|免费使用|免费试用|免费版|套餐|订阅|会员/g);
          }
        } catch (e) {
          entry.pricingError = String(e?.message ?? e).slice(0, 120);
        }
      }
    }
    entry.ok = true;
  } catch (e) {
    entry.ok = false;
    entry.error = String(e?.message ?? e).slice(0, 160);
  }
  return entry;
}

let cursor = 0;
let doneCount = 0;
async function worker() {
  while (cursor < todo.length) {
    const i = cursor++;
    const tool = todo[i];
    const entry = await auditOne(tool);
    results.push(entry);
    doneCount += 1;
    if (doneCount % 25 === 0) {
      writeFileSync(OUT, JSON.stringify(results, null, 2));
      console.log(`${doneCount}/${todo.length} ok=${results.filter((x) => x.ok).length}`);
    }
    await new Promise((r) => setTimeout(r, 200 + Math.random() * 300));
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
writeFileSync(OUT, JSON.stringify(results, null, 2));
console.log(
  `\nchecked ${results.length} ok ${results.filter((x) => x.ok).length} fail ${results.filter((x) => !x.ok).length}`,
);
