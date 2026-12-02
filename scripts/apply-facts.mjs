/**
 * 把 audit-facts.mjs 的证据变成 data/ 的改动（默认 dry-run）。
 *
 * 只做两类**低风险**补充，从不覆盖已有值：
 *   - 平台：页面上有可见的 App Store / Google Play / Chrome 商店链接
 *   - 价格：页面（或它自己的定价页）同时出现「免费」与定价词 → 免费增值；
 *           只出现「完全免费 / 永久免费 / 免费开源 / 免费使用」→ 免费
 * 没有证据、文本过短（SPA 空壳）、或证据互相矛盾的，一律不动。
 *
 *   node scripts/apply-facts.mjs                    # dry-run + 报告
 *   node scripts/apply-facts.mjs --apply            # 写入 data/tool-extras.json
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const APPLY = process.argv.includes('--apply');
const AUDIT = process.argv.find((a) => a.startsWith('--audit='))?.slice(8) ?? 'work/facts-audit.json';
if (!existsSync(AUDIT)) throw new Error(`missing ${AUDIT}`);
const rows = JSON.parse(readFileSync(AUDIT, 'utf8'));
const extras = JSON.parse(readFileSync('data/tool-extras.json', 'utf8'));

function platformFromLinks(links) {
  const found = new Set();
  for (const a of links ?? []) {
    const href = a.href ?? '';
    const text = a.text ?? '';
    // 只认「下载 / App / 客户端 / 商店」这类可见文案；纯图标徽章没有文字也算。
    const textOk = !text || /下载|download|app|ios|android|客户端|手机|商店|store|获取/i.test(text);
    if (!textOk) continue;
    if (/apps\.apple\.com/i.test(href)) {
      if (/platform=mac|\/mac\b/i.test(href)) found.add('Mac');
      else found.add('iOS');
    }
    if (/play\.google\.com/i.test(href)) found.add('Android');
    if (/chromewebstore\.google\.com|chrome\.google\.com\/webstore/i.test(href)) found.add('Chrome');
    if (!href && /app store|google play|chrome 商店|chrome应用商店/i.test(text)) {
      if (/app store/i.test(text)) found.add('iOS');
      if (/google play/i.test(text)) found.add('Android');
    }
  }
  return [...found];
}

const STRONG_FREE = /完全免费|永久免费|终身免费|免费开源|免费使用/;
const FREE_TIER = /免费版|免费计划|免费套餐|免费积分|免费额度|免费用户|免费试用|免费体验/;
const STRONG_PAID = /会员|套餐|订阅|付费计划|付费方案|付费用户|专业版|高级版|按量计费/;
const PRICE_PAGE = /价格|定价|Pricing/i;
// 「无入驻费」「不收费」「免费更新」不是付费信号，先剔掉再判断。
const NEGATION = /无[^，。；]{0,14}(费|费用|订阅费)|不收费|无需付费|零费用|免费更新|免费升级|免费维护/g;

function decidePricing(row) {
  if (row.pricingBefore) return null;
  const raw = [
    ...(row.freeSnippets ?? []),
    ...(row.priceSnippets ?? []),
    row.pricingText ?? '',
  ].join(' ');
  const text = raw.replace(NEGATION, ' ');
  if ((row.textLength ?? 0) < 150 && !row.pricingText) return null;

  const strongPaid = STRONG_PAID.test(text);
  const pricePage = PRICE_PAGE.test(text) || row.pricingHasPrice === true;
  const strongFree = STRONG_FREE.test(text);
  const freeTier = FREE_TIER.test(text);
  const trial = /免费试用|免费体验/.test(text);

  // 只写两种能自证的结论；两边都像、或只有「价格」导航没有免费证据的，不写。
  if (strongFree && !strongPaid && !pricePage) return '免费';
  if (freeTier && (strongPaid || pricePage)) return '免费增值';
  if (trial && strongPaid) return '免费增值';
  return null;
}

const changes = [];
const skipped = { noEvidence: 0, shortText: 0, conflict: 0 };

for (const row of rows) {
  if (!row.ok) continue;
  const extra = extras[row.slug];
  if (!extra) continue;
  const existingPlatforms = new Set((extra.platforms ?? []).map((p) => p.name));
  const platformAdds = platformFromLinks(row.appLinks).filter((p) => !existingPlatforms.has(p));
  if (platformAdds.length) {
    changes.push({ slug: row.slug, name: row.name, type: 'platform', before: [...existingPlatforms], after: platformAdds, evidence: row.appLinks });
  }
  const pricing = decidePricing(row);
  if (pricing) {
    changes.push({
      slug: row.slug,
      name: row.name,
      type: 'pricing',
      before: row.pricingBefore || '（空）',
      after: pricing,
      evidence: [...(row.freeSnippets ?? []).slice(0, 2), ...(row.pricingSnippets ?? []).slice(0, 2)],
    });
  }
}

const byType = changes.reduce((m, c) => ({ ...m, [c.type]: (m[c.type] ?? 0) + 1 }), {});
console.log('changes', byType, 'total', changes.length);
const report = changes
  .map(
    (c) =>
      `- ${c.slug} | ${c.name} | ${c.type} | ${Array.isArray(c.before) ? c.before.join('+') || '（空）' : c.before} → ${
        Array.isArray(c.after) ? c.after.join('+') : c.after
      } | ${
        Array.isArray(c.after)
          ? c.evidence?.map((a) => `${a.platform}:${a.storeTitle}`).join(' / ')
          : String(c.evidence?.[0] ?? '')
      }`.slice(0, 220),
  )
  .join('\n');
writeFileSync('work/facts-report.md', `# 价格 / 平台补充报告\n\n${report}\n`);
if (!APPLY) {
  console.log(report.slice(0, 2500));
  console.log('\nDRY RUN: data/ 未改动；报告在 work/facts-report.md');
  process.exit(0);
}
if (!changes.length) process.exit(0);

const backup = join('work', `backup-pre-facts-${Date.now()}`);
mkdirSync(backup, { recursive: true });
copyFileSync('data/tool-extras.json', join(backup, 'tool-extras.json'));

for (const c of changes) {
  const extra = extras[c.slug];
  if (c.type === 'platform') {
    const platforms = extra.platforms ?? [];
    // 有官网且原先没有任何平台记录时，先补 Web；否则页面会显示成「只有安卓版」。
    if (!platforms.length) platforms.push({ name: 'Web', icon: '' });
    for (const name of c.after) platforms.push({ name, icon: '' });
    const seen = new Set();
    extra.platforms = platforms.filter((p) => {
      if (seen.has(p.name)) return false;
      seen.add(p.name);
      return true;
    });
    if (extra.prose) {
      extra.prose = extra.prose
        .replace(
          '价格、平台与停运状态尚未逐项核对，以官网为准。',
          '平台按官网下载入口补记；价格与停运状态尚未逐项核对，以官网为准。',
        )
        .replace(
          '平台与停运状态尚未逐项核对，以官网为准。',
          '平台按官网下载入口补记；停运状态尚未逐项核对，以官网为准。',
        );
    }
  } else {
    extra.pricing = c.after;
    if (extra.prose) {
      extra.prose = extra.prose.replace(
        '价格、平台与停运状态尚未逐项核对，以官网为准。',
        `价格按官网可见信息记为「${c.after}」；平台与停运状态尚未逐项核对，以官网为准。`,
      );
    }
  }
}
writeFileSync('data/tool-extras.json', `${JSON.stringify(extras, null, 2)}\n`);
console.log(`\napplied ${changes.length} changes; backup in ${backup}`);
