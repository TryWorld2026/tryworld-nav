/**
 * 排版断点回归（需要 `out/` + 本地服务器）。
 *
 * 2026-12-01 的真实缺陷：768 下工具目录仍是六列表格，容器 713px，
 * 固定列 + 间距占 676px，「一句话」只剩 **37px**，页面显示「AI …」「国…」。
 * `tsc`、`eslint`、`next build` 全部通过 —— 只有量列宽才看得见。
 *
 * 这组测试守四件事：
 *   1. 320 / 390 / 768 / 1024 / 1440 都没有横向溢出；
 *   2. 768 的工具目录是「三列行」，不是六列表格；
 *   3. 768 的工具详情正文不被 300px 侧栏挤窄；
 *   4. 768 的 /decide 结果卡是两列，390 的对比表日期不拆行。
 *
 * 运行：
 *   npx serve out -l 3100
 *   node --test tests/layout.test.mjs
 *
 * 服务器不可达时整套 skip，和 interaction.test.mjs 同一约定。
 */
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';

const BASE = process.env.BASE_URL ?? 'http://localhost:3100';
const WIDTHS = [320, 390, 768, 1024, 1440];

let chromium = null;
let serverUp = false;
let skipReason = null;

before(async () => {
  try {
    const pw = await import('playwright');
    chromium = pw.chromium;
  } catch {
    chromium = null;
    skipReason = '未安装 playwright';
    return;
  }
  serverUp = await probePort(BASE);
  if (!serverUp) skipReason = `本地服务器不可达（${BASE}）—— 先跑 npx serve out -l 3100`;
});

function probePort(url) {
  return new Promise((resolve) => {
    let u;
    try {
      u = new URL(url);
    } catch {
      return resolve(false);
    }
    const port = Number(u.port || (u.protocol === 'https:' ? 443 : 80));
    const hosts = u.hostname === 'localhost' ? ['127.0.0.1', '::1'] : [u.hostname];
    let pending = hosts.length;
    let done = false;
    const finish = (ok) => {
      if (done) return;
      if (ok) { done = true; return resolve(true); }
      if (--pending === 0) { done = true; resolve(false); }
    };
    for (const host of hosts) {
      const sock = net.connect({ host, port });
      const timer = setTimeout(() => { sock.destroy(); finish(false); }, 3000);
      sock.once('connect', () => { clearTimeout(timer); sock.destroy(); finish(true); });
      sock.once('error', () => { clearTimeout(timer); sock.destroy(); finish(false); });
    }
  });
}

function ready(t) {
  if (!chromium || !serverUp) {
    t.skip(skipReason ?? '环境未就绪');
    return false;
  }
  return true;
}

async function launchBrowser() {
  const attempts = [{ channel: 'chrome' }, { channel: 'msedge' }, {}];
  let lastErr;
  for (const opts of attempts) {
    try {
      return await chromium.launch({ headless: true, ...opts });
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function openPage(width, path) {
  const browser = await launchBrowser();
  const mobile = width < 700;
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  // 字体换行会改变列宽；不等字体，量出来的是回退字体的宽度。
  await page.evaluate(() => document.fonts?.ready);
  await page.waitForTimeout(250);
  return { browser, page };
}

test('320/390/768/1024/1440 无横向溢出', async (t) => {
  if (!ready(t)) return;
  const browser = await launchBrowser();
  try {
    for (const width of WIDTHS) {
      const mobile = width < 700;
      const ctx = await browser.newContext({
        viewport: { width, height: 900 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      const page = await ctx.newPage();
      for (const path of ['/', '/tools', '/compare', '/guides', '/guides/short-drama', '/tools/lovart-ai', '/stack?ids=lovart-ai,liblib']) {
        await page.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 60_000 });
        await page.evaluate(() => document.fonts?.ready);
        const over = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        assert.ok(over <= 1, `${width}px ${path} 横向溢出 ${over}px`);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
});

test('768 工具目录是行式列表，一句话列可读', async (t) => {
  if (!ready(t)) return;
  const { browser, page } = await openPage(768, '/tools');
  try {
    const m = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('a[href^="/tools/"]')].filter((a) =>
        a.querySelector('h3'),
      );
      const row = rows[0];
      const desc = row?.children?.[2];
      const head = [...document.querySelectorAll('div')].find(
        (d) => d.className.includes('grid-cols-[30px') && (d.textContent || '').includes('一句话'),
      );
      return {
        rows: rows.length,
        descWidth: desc ? Math.round(desc.getBoundingClientRect().width) : 0,
        headDisplay: head ? getComputedStyle(head).display : null,
      };
    });
    assert.ok(m.rows > 10, `应渲染工具行，实际 ${m.rows}`);
    assert.ok(m.descWidth >= 300, `768 下「一句话」列只有 ${m.descWidth}px，应 ≥300px`);
    assert.equal(m.headDisplay, 'none', '768 下表头应收起，不能露出六列表格');
  } finally {
    await browser.close();
  }
});

test('768 工具详情正文不被 300px 侧栏挤窄', async (t) => {
  if (!ready(t)) return;
  const { browser, page } = await openPage(768, '/tools/lovart-ai');
  try {
    const width = await page.evaluate(() => {
      const prose = [...document.querySelectorAll('div')].find((el) =>
        el.className.includes('max-w-[48rem]'),
      );
      return prose ? Math.round(prose.getBoundingClientRect().width) : 0;
    });
    assert.ok(width >= 600, `768 下正文只有 ${width}px，侧栏应落到文末（≥600px）`);
  } finally {
    await browser.close();
  }
});

test('768 决策结果两列，390 对比表日期单行', async (t) => {
  if (!ready(t)) return;

  const decide = await openPage(768, '/decide?task=video&budget=any&plat=any&taste=any');
  try {
    const cards = await decide.page.evaluate(() =>
      [...document.querySelectorAll('[data-testid^="decide-pick-"]')].map((c) => {
        const r = c.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) };
      }),
    );
    assert.ok(cards.length >= 3, `应渲染 3 张候选卡，实际 ${cards.length}`);
    assert.equal(cards[0].y, cards[1].y, '768 下前两张卡应在同一行');
    assert.ok(cards[1].x > cards[0].x, '768 下前两张卡应分两列，而不是三列挤在一起');
    assert.ok(cards[2].x === cards[0].x, '768 下第三张卡应回到第一列');
  } finally {
    await decide.browser.close();
  }

  const compare = await openPage(390, '/compare/seko-ai-vs-jimeng-ai');
  try {
    const lines = await compare.page.evaluate(() => {
      const td = [...document.querySelectorAll('td')].find((cell) =>
        /^\d{4}-\d{2}-\d{2}$/.test((cell.textContent || '').trim()),
      );
      if (!td) return null;
      const range = document.createRange();
      range.selectNodeContents(td);
      return new Set(
        [...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)),
      ).size;
    });
    assert.ok(lines !== null, '对比表应有一个日期单元格');
    assert.equal(lines, 1, `390 下日期应单行显示，实际 ${lines} 行`);
  } finally {
    await compare.browser.close();
  }
});
