/**
 * 批量收录：把抓取结果写进 data/。
 *
 * 输入：
 *   - <candidates.json> 每项：{ slug, name, sourceUrl, officialUrl, categorySlug,
 *     short, description, updated, pricing?, status? }
 *   - <capture.json>    harvest.mjs 的输出
 *   - <pricing.json>    可选，slug → 免费/免费增值/付费（只写页面明确写出的）
 *   - <media-dir>       可选，默认从 capture 里读 icon/screenshot 路径
 *
 * 行为：
 *   - 只写 ok 的抓取结果；同名、同 slug、缺分类的一律跳过并打印原因；
 *   - external 会去掉 utm/ref/invite 等跟踪参数；
 *   - 描述用调用方写好的 `description`，不复制目录站文案；
 *   - 价格留空就不显示价格胶囊，prose 里如实写「尚未逐项核对」；
 *   - latest-additions 只保留最近 60 条；home-rails.newest 按 updated 重排。
 *
 *   node scripts/import-ai-bot/insert.mjs --candidates=... --capture=... \
 *     --pricing=... --date=2026-12-02            # dry-run
 *   ... --apply                                  # 写入 data/
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const args = new Map(
  process.argv
    .slice(2)
    .filter((a) => a.startsWith('--') && a.includes('='))
    .map((a) => {
      const [k, ...rest] = a.split('=');
      return [k.slice(2), rest.join('=')];
    }),
);
const APPLY = process.argv.includes('--apply');
const DATE = args.get('date') ?? new Date().toISOString().slice(0, 10);

const readJson = (p, fallback) => (p && existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : fallback);
const selection = readJson(args.get('candidates'), []);
const capture = readJson(args.get('capture'), []);
const pricingMap = readJson(args.get('pricing'), {});
const categories = JSON.parse(readFileSync('data/categories.json', 'utf8'));
const tools = JSON.parse(readFileSync('data/tools.json', 'utf8'));
const extras = JSON.parse(readFileSync('data/tool-extras.json', 'utf8'));
const latest = JSON.parse(readFileSync('data/latest-additions.json', 'utf8'));
const rails = JSON.parse(readFileSync('data/home-rails.json', 'utf8'));

const captureBySlug = new Map(capture.map((x) => [x.slug, x]));
const categoryBySlug = new Map(categories.map((c) => [c.slug, c]));
const existingSlugs = new Set(tools.map((t) => t.slug));
const usedNames = new Set(tools.map((t) => t.name.toLowerCase()));

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function hostOf(u) {
  try {
    return new URL(u).host.replace(/^www\./, '');
  } catch {
    return '';
  }
}

const TRACKING = new Set([
  'ref', 'from', 'fromevent', 'source', 'track', 'track_id', 'invitecode',
  'invite_code', 'invitesource', 'inviterid', 'invitationtype', 'aibot', 'fr',
  'share_token', 'ci', 'f', 'ytag', 'hmmd', 'channel_partner_code',
  'clienttype-gstarrender', 'type', 'pic', 'code', 'regfrom', 'redirect',
  'invite', 'channel', 'cgv', 'cg_click_id', 'dutoken', 'qhclickid', 'planid',
  'unitid', 'a_keywordid', 'a_creative', 'aid', 'ad_channel', 'sub_track',
  'keyword', 'keyfrom', 'utm', 'invitation_code', 'invitationcode',
]);
function cleanUrl(raw) {
  try {
    const u = new URL(String(raw).replace(/&amp;/g, '&').trim());
    for (const key of [...u.searchParams.keys()]) {
      if (key.toLowerCase().startsWith('utm_') || TRACKING.has(key.toLowerCase())) {
        u.searchParams.delete(key);
      }
    }
    // 不删 hash：aigv.net/#/home、yikeai.com/#/home 这类 SPA 的路由就在 hash 里。
    return u.toString();
  } catch {
    return String(raw).trim();
  }
}

const ready = [];
const skipped = [];
for (const item of selection) {
  const cap = captureBySlug.get(item.slug);
  if (!cap?.ok) {
    skipped.push(`${item.slug}: capture not ok`);
    continue;
  }
  if (existingSlugs.has(item.slug)) {
    skipped.push(`${item.slug}: slug exists`);
    continue;
  }
  if (usedNames.has(item.name.toLowerCase())) {
    skipped.push(`${item.slug}: name exists`);
    continue;
  }
  const category = categoryBySlug.get(item.categorySlug);
  if (!category) {
    skipped.push(`${item.slug}: category ${item.categorySlug} missing`);
    continue;
  }
  const originalHost = hostOf(item.officialUrl);
  const finalHost = cap.finalHost || '';
  const external = cleanUrl(
    finalHost && finalHost === originalHost ? item.officialUrl : cap.finalUrl || item.officialUrl,
  );
  const pricing = item.pricing ?? pricingMap[item.slug] ?? '';
  const status = item.status ?? 'active';
  const platforms = [{ name: 'Web', icon: '' }];
  for (const link of cap.appLinks ?? []) {
    if (/apps\.apple\.com/i.test(link) && !platforms.some((p) => p.name === 'iOS')) {
      platforms.push({ name: 'iOS', icon: '' });
    }
    if (/play\.google\.com/i.test(link) && !platforms.some((p) => p.name === 'Android')) {
      platforms.push({ name: 'Android', icon: '' });
    }
  }
  const sourceSlug = item.sourceUrl?.match(/\/sites\/(\d+)\.html/)?.[1] ?? '';
  const id = `ab${createHash('sha1').update(item.slug).digest('hex').slice(0, 12)}`;
  const prose = [
    '<h2>产品简介</h2>',
    `<p>${escapeHtml(item.description)}</p>`,
    '<h2>产品信息概览</h2>',
    `<p>官网：<a href="${escapeHtml(external)}" target="_blank" rel="nofollow noopener noreferrer">${escapeHtml(hostOf(external) || external)}</a>。${
      pricing
        ? `价格按官网可见信息记为「${escapeHtml(pricing)}」；平台与停运状态尚未逐项核对，以官网为准。`
        : '价格、平台与停运状态尚未逐项核对，以官网为准。'
    }收录于 ${DATE}。</p>`,
  ].join('\n');

  ready.push({
    item,
    cap,
    category,
    tool: {
      id,
      slug: item.slug,
      name: item.name,
      description: item.short,
      icon: `/assets/icons/${item.slug}.png`,
      image: `/assets/shots/${item.slug}.jpeg`,
      variant: 'mini',
      tags: [],
      categories: [
        {
          id: category.id,
          slug: category.slug,
          name: category.name,
          icon: category.icon,
          color: category.color,
        },
      ],
      link: `/tools/${item.slug}`,
    },
    extra: {
      prose,
      external,
      updated: item.updated,
      more: [],
      related: [],
      latest: [],
      platforms,
      description: item.description,
      pricing,
      source: 'ai-bot.cn',
      sourceSlug,
      sourceUpdatedAt: item.updated,
      contentUpdatedAt: DATE,
      status,
      changeSummary:
        status === 'shutting-down'
          ? '官网公告即将停止服务，收录以留存记录；价格与平台未逐项核对。'
          : '来自 ai-bot.cn 的候选，已打开官网核对可访问性并抓取截图；价格与平台只填页面明确写出的。',
      sources: [item.sourceUrl, external],
      linkStatus: 'ok',
      linkCheckedAt: DATE,
    },
  });
  usedNames.add(item.name.toLowerCase());
}

console.log(`ready ${ready.length}/${selection.length}`);
const byCat = {};
for (const r of ready) byCat[r.category.name] = (byCat[r.category.name] ?? 0) + 1;
console.log(byCat);
if (skipped.length) console.log('skipped:\n  ' + skipped.join('\n  '));

if (!APPLY) {
  console.log('\nDRY RUN: no data written.');
  process.exit(0);
}
if (!ready.length) process.exit(0);

const backupDir = join('work', `backup-pre-import-${Date.now()}`);
mkdirSync(backupDir, { recursive: true });
for (const f of ['tools.json', 'tool-extras.json', 'latest-additions.json', 'home-rails.json']) {
  copyFileSync(join('data', f), join(backupDir, f));
}

for (const r of ready) {
  copyFileSync(r.cap.icon, join('public', 'assets', 'icons', `${r.item.slug}.png`));
  copyFileSync(r.cap.screenshot, join('public', 'assets', 'shots', `${r.item.slug}.jpeg`));
  tools.push(r.tool);
  extras[r.item.slug] = r.extra;
}

const slugs = ready.map((r) => r.item.slug);
latest.slugs = [...new Set([...slugs, ...(latest.slugs ?? [])])].slice(0, 60);
rails.newest = [...new Set([...slugs, ...(rails.newest ?? [])])]
  .sort((a, b) => String(extras[b]?.updated ?? '').localeCompare(String(extras[a]?.updated ?? '')))
  .slice(0, 60);

writeFileSync('data/tools.json', `${JSON.stringify(tools, null, 2)}\n`);
writeFileSync('data/tool-extras.json', `${JSON.stringify(extras, null, 2)}\n`);
writeFileSync('data/latest-additions.json', `${JSON.stringify(latest, null, 2)}\n`);
writeFileSync('data/home-rails.json', `${JSON.stringify(rails, null, 2)}\n`);
console.log(`\ninserted ${ready.length} tools; backup in ${backupDir}`);
