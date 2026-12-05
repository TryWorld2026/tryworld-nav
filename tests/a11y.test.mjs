/**
 * axe 可访问性回归（需要本地服务器）。
 *
 * 为什么单独一个文件：axe 的 color-contrast / label-content-name-mismatch
 * 规则能抓到「肉眼看着还行、读屏或低视力用户却用不了」的问题，而现有的
 * 启发式审计（alt、aria-label 是否存在）抓不到对比度与可见文案不一致。
 *
 * 只拦 critical / serious：moderate / minor 里有不少是设计取舍（例如
 * 装饰性图形），全部拦住会让测试变成噪音。当前基线是 0。
 *
 *   npm run preview
 *   npm run test:a11y
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';

const BASE = process.env.BASE_URL ?? 'http://localhost:3100';
const PAGES = [
  '/',
  '/tools',
  '/categories',
  '/categories/ai-writing',
  '/decide',
  '/news',
  '/news/daily',
  '/news/weekly',
  '/news/monthly',
  '/free-tokens',
  '/favorites',
  '/compare',
  '/compare/seko-ai-vs-jimeng-ai',
  '/collections',
  '/collections/editors-picks',
  '/tools/lovart-ai',
  '/guides',
  '/guides/paper',
  '/community',
  '/about',
  '/privacy-policy',
  '/no-such-page-xyz',
];

let chromium = null;
let AxeBuilder = null;
let serverUp = false;
let skipReason = null;
let browser = null;

before(async () => {
  try {
    const pw = await import('playwright');
    chromium = pw.chromium;
  } catch {
    skipReason = '未安装 playwright';
    return;
  }
  try {
    const axe = await import('@axe-core/playwright');
    AxeBuilder = axe.default;
  } catch {
    skipReason = '未安装 @axe-core/playwright';
    return;
  }
  serverUp = await probePort(BASE);
  if (!serverUp) skipReason = `本地服务器不可达（${BASE}）— 先跑 npm run preview`;
});

after(async () => {
  if (browser) await browser.close();
});

function ready(t) {
  if (!serverUp || !chromium || !AxeBuilder) {
    t.skip(skipReason ?? '环境未就绪');
    return false;
  }
  return true;
}

async function launchBrowser() {
  const attempts = [{ channel: 'chrome' }, { channel: 'msedge' }, {}];
  let lastError = null;
  for (const opts of attempts) {
    try {
      return await chromium.launch({ headless: true, ...opts });
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

test('关键页面没有 critical / serious axe 违规', async (t) => {
  if (!ready(t)) return;
  browser = await launchBrowser();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const problems = [];
  for (const path of PAGES) {
    const page = await ctx.newPage();
    try {
      await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 30000 });
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      for (const v of result.violations) {
        if (v.impact !== 'critical' && v.impact !== 'serious') continue;
        problems.push({
          path,
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.length,
          sample: v.nodes[0]?.target,
          help: v.help,
        });
      }
    } finally {
      await page.close();
    }
  }
  assert.deepEqual(problems, [], 'axe 违规：' + JSON.stringify(problems.slice(0, 12), null, 2));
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
      if (ok) {
        done = true;
        return resolve(true);
      }
      if (--pending === 0) {
        done = true;
        resolve(false);
      }
    };
    for (const host of hosts) {
      const sock = net.connect({ host, port });
      sock.once('connect', () => {
        sock.destroy();
        finish(true);
      });
      sock.once('error', () => finish(false));
      sock.setTimeout(1500, () => {
        sock.destroy();
        finish(false);
      });
    }
  });
}
