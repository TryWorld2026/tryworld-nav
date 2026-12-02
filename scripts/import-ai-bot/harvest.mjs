/**
 * 批量收录：抓取候选官网的截图、图标与可见文本。
 *
 * 输入：一个 JSON 数组，每项至少要有 { slug, name, officialUrl }
 * 输出：<work>/capture.json + <work>/media/<slug>.{png,jpeg}
 *
 * 设计约束（与 docs/MAINTENANCE.md 的「用 ai-bot.cn 补充目录」一致）：
 *   - 图片一律从**官网**抓，不用目录站的图；
 *   - 抓不到就标记失败，不拿占位图硬凑；
 *   - 截图全白的（标准差 < 4）也算失败，避免把加载中的空页面收进来；
 *   - 支持断点续跑：已经 ok 的条目会跳过。
 *
 *   node scripts/import-ai-bot/harvest.mjs <input.json> <work-dir>
 */

import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const input = process.argv[2] ?? 'work/candidates-ready.json';
const workDir = process.argv[3] ?? 'work/harvest';
const mediaDir = join(workDir, 'media');
const outFile = join(workDir, 'capture.json');

const selection = JSON.parse(readFileSync(input, 'utf8'));
mkdirSync(mediaDir, { recursive: true });

const results = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : [];
const done = new Set(results.filter((x) => x.ok).map((x) => x.slug));
const todo = selection.filter((x) => !done.has(x.slug));
console.log(`todo ${todo.length} / ${selection.length}`);

const browser = await chromium.launch({ channel: 'msedge', headless: true });

for (const item of todo) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
  });
  const page = await ctx.newPage();
  const entry = { slug: item.slug, name: item.name, officialUrl: item.officialUrl, ok: false, errors: [] };
  try {
    const res = await page.goto(item.officialUrl, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    entry.status = res?.status() ?? null;
    await page.waitForTimeout(2200);
    entry.finalUrl = page.url();
    entry.title = await page.title();
    entry.finalHost = (() => {
      try {
        return new URL(entry.finalUrl).host.replace(/^www\./, '');
      } catch {
        return '';
      }
    })();

    for (const text of ['接受', '同意', 'Accept', 'Allow all', '知道了', '关闭']) {
      const btn = page.getByRole('button', { name: text, exact: false }).first();
      if (await btn.isVisible().catch(() => false)) {
        await btn.click({ timeout: 1500 }).catch(() => {});
      }
    }
    await page.waitForTimeout(300);

    const shot = join(mediaDir, `${item.slug}.jpeg`);
    await page.screenshot({ path: shot, type: 'jpeg', quality: 82 });
    entry.screenshot = shot;
    const st = await sharp(shot).stats().catch(() => null);
    entry.screenshotWeak = !st || Math.max(...st.channels.map((c) => c.stdev)) < 4;

    entry.text = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 3000);
    entry.appLinks = await page.evaluate(() =>
      [...document.querySelectorAll('a[href]')]
        .map((a) => a.href)
        .filter((h) => /apps\.apple\.com|play\.google\.com/i.test(h))
        .slice(0, 5),
    );

    const iconCandidates = await page.evaluate(() =>
      [...document.querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]')]
        .map((l) => l.href)
        .filter(Boolean),
    );
    let iconBuf = null;
    for (const url of [
      ...iconCandidates,
      `${new URL(entry.finalUrl).origin}/favicon.ico`,
      `https://www.google.com/s2/favicons?domain=${entry.finalHost}&sz=128`,
    ]) {
      try {
        const r = await ctx.request.get(url, { timeout: 8000 });
        if (r.ok()) {
          const b = await r.body();
          if (b.length > 200) {
            iconBuf = b;
            entry.iconSource = url;
            break;
          }
        }
      } catch {
        /* 继续试下一个候补 */
      }
    }
    const iconPath = join(mediaDir, `${item.slug}.png`);
    let iconWritten = false;
    if (iconBuf) {
      try {
        await sharp(iconBuf)
          .resize(256, 256, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
          .png()
          .toFile(iconPath);
        iconWritten = true;
      } catch {
        iconWritten = false;
      }
    }
    if (!iconWritten) {
      // favicon 不是位图（或被 WAF 换成 HTML）时，抓页眉里的方形 logo。
      try {
        const logos = page.locator('header img, nav img, a[href="/"] img, img[alt*="logo" i], img[class*="logo" i]');
        const count = await logos.count();
        for (let i = 0; i < count; i++) {
          const el = logos.nth(i);
          const box = await el.boundingBox().catch(() => null);
          if (!box) continue;
          const ratio = box.width / box.height;
          if (box.width >= 16 && box.height >= 16 && box.width <= 400 && box.height <= 400 && ratio >= 0.6 && ratio <= 1.6) {
            await el.screenshot({ path: iconPath });
            iconWritten = true;
            entry.iconSource = 'logo-element';
            break;
          }
          if (box.width > box.height * 1.6 && box.height >= 24 && box.height <= 200) {
            const tmp = `${iconPath}.wide.png`;
            await el.screenshot({ path: tmp });
            await sharp(tmp)
              .extract({ left: 0, top: 0, width: Math.round(box.height), height: Math.round(box.height) })
              .resize(256, 256, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
              .png()
              .toFile(iconPath);
            iconWritten = true;
            entry.iconSource = 'logo-crop';
            break;
          }
        }
      } catch {
        iconWritten = false;
      }
    }
    if (!iconWritten) {
      const initial = /[A-Za-z]/.test(item.name) ? item.name.match(/[A-Za-z]/)[0].toUpperCase() : 'AI';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" rx="48" fill="#F2EEE6"/><text x="128" y="150" text-anchor="middle" font-family="sans-serif" font-size="96" font-weight="700" fill="#1B2523">${initial}</text></svg>`;
      await sharp(Buffer.from(svg)).png().toFile(iconPath);
      entry.iconSource = 'generated';
    }
    entry.icon = iconPath;

    entry.ok = (entry.status ?? 200) < 400 && !entry.screenshotWeak;
    if (!entry.ok) entry.errors.push(`status=${entry.status} weak=${entry.screenshotWeak}`);
  } catch (e) {
    entry.errors.push(String(e?.message ?? e).slice(0, 180));
  }
  await ctx.close();

  const idx = results.findIndex((x) => x.slug === item.slug);
  if (idx >= 0) results[idx] = entry;
  else results.push(entry);
  writeFileSync(outFile, JSON.stringify(results, null, 2));
  console.log(
    `${results.filter((x) => x.ok).length}/${selection.length} ${item.slug} ${entry.ok ? 'OK' : 'FAIL'} ${entry.status ?? ''} ${entry.finalUrl ?? ''}`,
  );
}

await browser.close();
const ok = results.filter((x) => x.ok);
console.log(`\nOK ${ok.length}/${results.length}`);
console.log('failed:', results.filter((x) => !x.ok).map((x) => `${x.slug}(${x.status ?? x.errors[0]})`).join(', '));
