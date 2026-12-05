/**
 * 交互回归测试（需要本地服务器）。
 *
 * 覆盖 2026-10-16 对抗式审查发现的两个真实缺陷，它们**在桌面端都看不出来**，
 * 所以必须按视口分别断言：
 *
 *   1. **移动菜单打不开**。`mobile-nav.tsx` 里原本写
 *      `useEffect(() => onClose(), [pathname, onClose])` —— effect 在挂载后
 *      也会执行一次，于是菜单刚开就被关掉，DOM 里面板只存在一帧。桌面端不受
 *      影响（"所有分类"面板不走这个组件），所以只看桌面测试会漏掉。
 *   2. **404 插图报 SVG 属性错误**。原站写 `height="auto"`，而 SVG 的
 *      width/height 属性不接受 `auto`，浏览器控制台报
 *      `Expected length, "auto"`。
 *
 * 运行方式：
 *   node --test tests/interaction.test.mjs
 *
 * 需要先起本地服务器（默认 http://localhost:3100，可用 BASE_URL 覆盖）：
 *   npx serve out -l 3100
 *
 * 服务器不可达时整个套件会 **skip** 而不是 fail —— 这样它既能进 CI（那里没有
 * 起服务器），也能在本地部署前手动跑。
 */
import { test, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';

const BASE = process.env.BASE_URL ?? 'http://localhost:3100';
const MOBILE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 ' +
  '(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

/**
 * 页眉汉堡按钮的选择器：**新旧两套 aria-label 都认**。
 *
 * 2026-10-19 页眉改版把 `aria-label="Toggle mobile menu"` 换成了中文
 * `aria-label="打开导航菜单"`（对屏幕阅读器更友好）。测试里写死的英文标签
 * 于是全部命中不到，4 条移动端用例以 30s 超时失败 —— 报错是"找不到按钮"，
 * 看起来像"菜单坏了"，实际只是选择器过期。
 *
 * 用逗号并集同时接受两套：后续再改文案不会连带打挂交互回归；如果真把汉堡
 * 入口删了，两边都命中不到，测试仍然会红。
 */
const MENU_BUTTON =
  "button[aria-label='打开导航菜单'], button[aria-label='Toggle mobile menu']";

/** 命令面板的触发按钮，同理（`Search` → `搜索AI工具`）。 */
const SEARCH_BUTTON = "button[aria-label='搜索AI工具'], button[aria-label='Search']";

/** 「页面已水合」的判定锚点：页眉里任意一个可交互按钮（汉堡或搜索）。 */
const HYDRATION_ANCHOR = `${MENU_BUTTON}, ${SEARCH_BUTTON}`;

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
  // 用 node:net 直接探 TCP 端口，而不是 fetch。
  //
  // 踩过的坑：`serve` 在 Windows 上只监听 IPv6 的 ::1，而 Node 的 fetch 解析
  // `localhost` 时可能先走 IPv4 的 127.0.0.1，于是连接被拒 —— 探测失败、整个
  // 套件静默跳过，而服务器其实是好的（curl 打得通，因为它会试 ::1）。
  // TCP 直连两种地址，任一通即算就绪。
  serverUp = await probePort(BASE);
  if (!serverUp) skipReason = `本地服务器不可达（${BASE}）—— 先跑 npx serve out -l 3100`;
});

/** 探测 BASE 的 TCP 端口，IPv4/IPv6 都试。 */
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

/**
 * 在**测试体内**决定跳过，而不是用 describe 的 skip 选项。
 *
 * 原因：`describe(name, { skip })` 的 skip 值在**套件定义时**就求值了，那时
 * `before` 还没运行 —— 于是 chromium/serverUp 都还是初始值，整套测试被静默
 * 跳过（实测 3 个 suite 全部 SKIP、0 个执行）。这里改成在每个 test 开头检查，
 * 用 `t.skip()` 在运行时跳过。
 */
function ready(t) {
  if (!chromium || !serverUp) {
    t.skip(skipReason ?? '环境未就绪');
    return false;
  }
  return true;
}

/**
 * 起浏览器。优先用系统已装的 Chrome/Edge（`channel`），避免为了跑测试再下载
 * 一份 Playwright 自带的 Chromium —— 那要多下约 150MB，而 CI 与本机通常都已经
 * 有浏览器了。都找不到时退回 Playwright 自带的（`npx playwright install` 装过就有）。
 */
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

/**
 * 等 React hydrate 完成再交互。
 *
 * 为什么需要：在 hydrate 之前点击，元素上**还没有 onClick**，点击自然没反应 ——
 * 会被误判成"按钮坏了"。2026-10-16 验证线上时就这么误报过一次：本地服务器
 * 毫秒级响应看不出问题，而线上首页 6MB、本机线路还丢包，hydration 要等几秒，
 * 当时 `hydrated: false` 就点了，菜单/面板双双"打不开"，等网络空闲后全部正常。
 *
 * 判据用 React 的内部属性：客户端组件挂载后，元素上会出现 `__react*` 键。
 */
async function waitHydrated(page, timeoutMs = 60_000) {
  try {
    await page.waitForLoadState('networkidle', { timeout: timeoutMs });
  } catch {
    /* 慢网络上 networkidle 可能等不到，继续用下面的轮询兜底 */
  }
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ok = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      return Object.keys(el).some((k) => k.startsWith('__react'));
    }, HYDRATION_ANCHOR);
    if (ok) return true;
    await page.waitForTimeout(300);
  }
  return false;
}

/**
 * 把「媒体文件缺失导致的 404」从错误列表里滤掉。
 *
 * 为什么需要：`public/assets/{icons,shots,tags,news}`（约 4200 个文件 / 327 MB）
 * 被 gitignore，**CI 与任何干净检出都没有它们**。缺媒体时页面本身完全正常
 * （图片路径是烘焙进 HTML 的字符串，浏览器取不到就 404），但每条 404 都会往
 * 控制台写一条 "Failed to load resource: 404"。
 *
 * 2026-10-19 把交互测试接进 CI 时第一次暴露：本机有媒体 → 0 错误；干净检出
 * → 100+ 条 404，断言 `deepEqual(errors, [])` 直接红。这不是产品缺陷，
 * 是测试把「环境缺媒体」误判成了「页面有错」。
 *
 * 只滤 `Failed to load resource` 且状态 404 的那一类；JS 异常、React 水合
 * 错误、SVG 属性错误等仍然照常断言 —— 那些才是测试真正要守的东西。
 */
function realErrors(errors) {
  return errors.filter(
    (e) =>
      !/Failed to load resource.*404|Failed to load resource.*Not Found/i.test(e) &&
      // 资讯页会直连 AIHOT 拉最新；headless Chromium 会被 AIHOT 的边缘
      // 防护拦成 567（真实 Edge 实测 200）。这是第三方网络错误，页面已
      // 回退到构建快照，不应算作本站的 console 错误。
      !/aihot\.news/i.test(e) &&
      !/ERR_FAILED/i.test(e) &&
      // AIHOT 的边缘防护对 headless 浏览器返回 567（真实浏览器 200）。
      !/status of 567/i.test(e),
  );
}

/** 起一个浏览器上下文，收集 console error / pageerror。 */
async function openPage(viewport, mobile) {
  const browser = await launchBrowser();
  const ctx = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    userAgent: mobile ? MOBILE_UA : undefined,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200));
  });
  return { browser, ctx, page, errors };
}

/** 橙色实心主操作必须真实落到品牌橙底 + 墨字，不能只靠类名存在。 */
async function assertOrangeInk(locator, label) {
  const colors = await locator.evaluate((el) => ({
    backgroundColor: getComputedStyle(el).backgroundColor,
    color: getComputedStyle(el).color,
  }));
  assert.deepEqual(
    colors,
    { backgroundColor: 'rgb(242, 105, 60)', color: 'rgb(11, 11, 12)' },
    `${label} 应为品牌橙底 + 墨字`,
  );
}

/** hover 也不能把橙底稀释到普通文本 AA 门槛以下。 */
async function assertSolidOrangeHover(locator, label) {
  await locator.hover();
  await locator.page().waitForTimeout(300);
  await assertTextContrast(locator, `${label} hover`);
  const colors = await locator.evaluate((el) => ({
    backgroundColor: getComputedStyle(el).backgroundColor,
    color: getComputedStyle(el).color,
  }));
  assert.deepEqual(
    colors,
    { backgroundColor: 'rgb(242, 105, 60)', color: 'rgb(11, 11, 12)' },
    `${label} hover 应保持实心品牌橙底 + 墨字`,
  );
}

/**
 * 按元素及其祖先链的真实计算色校验普通文本 AA 对比度。
 *
 * 半透明背景必须先与祖先链上的背景合成，再算相对亮度；直接把 rgba 的
 * 三个 RGB 通道当不透明色使用，会得到偏高的假对比度。
 */
async function assertTextContrast(locator, label, minimum = 4.5) {
  const ratio = await locator.evaluate((el) => {
    const parse = (value) => {
      const channels = value.match(/[\d.]+/g).map(Number);
      const [r, g, b, a = 1] = channels;
      return [r, g, b, a];
    };
    const composite = (foreground, background) => [
      foreground[0] * foreground[3] + background[0] * (1 - foreground[3]),
      foreground[1] * foreground[3] + background[1] * (1 - foreground[3]),
      foreground[2] * foreground[3] + background[2] * (1 - foreground[3]),
    ];
    const luminance = (rgb) => {
      const [r, g, b] = rgb.map((channel) => {
        const srgb = channel / 255;
        return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };

    const ancestors = [];
    for (let node = el; node; node = node.parentElement) ancestors.push(node);
    let background = [255, 255, 255];
    for (const node of ancestors.reverse()) {
      background = composite(parse(getComputedStyle(node).backgroundColor), background);
    }
    const foreground = composite(parse(getComputedStyle(el).color), background);
    const foregroundLuminance = luminance(foreground);
    const backgroundLuminance = luminance(background);
    return (
      (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
      (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
    );
  });
  assert.ok(ratio >= minimum, `${label} 文字对比度应 >= ${minimum}:1，实际 ${ratio.toFixed(2)}:1`);
}

/** hover 后按真实计算色校验普通文本 AA 对比度。 */
async function assertHoverContrast(locator, label, minimum = 4.5) {
  await locator.hover();
  await locator.page().waitForTimeout(300);
  await assertTextContrast(locator, `${label} hover`, minimum);
}

/** 四个实心主 CTA 共用同一道基态/hover 颜色与可读性门禁。 */
async function assertPrimaryCta(locator, label) {
  await assertOrangeInk(locator, label);
  await assertTextContrast(locator, label);
  await assertSolidOrangeHover(locator, label);
}

describe('移动端交互', () => {
  test('首页在四档视口无横向滚动，hero 主 CTA 可见', async (t) => {
    if (!ready(t)) return;
    const viewports = [
      { width: 390, height: 664 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ];

    for (const viewport of viewports) {
      const { browser, page } = await openPage(viewport, viewport.width < 800);
      try {
        await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
        await page.evaluate(async () => { await document.fonts.ready; });
        await page.waitForTimeout(300);
        const cta = page.locator('[data-testid="hero-tools-cta"]').first();
        assert.ok(await cta.isVisible(), `${viewport.width}px hero 主 CTA 应可见`);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        assert.ok(overflow <= 0, `${viewport.width}px 首页横向溢出 ${overflow}px`);
      } finally {
        await browser.close();
      }
    }
  });

  test('移动菜单含六个一级入口，社区可达', async (t) => {
    if (!ready(t)) return;
    const { browser, page } = await openPage({ width: 390, height: 844 }, true);
    try {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.locator(MENU_BUTTON).first().click();
      await page.waitForTimeout(400);

      for (const href of ['/tools', '/categories', '/decide', '/news', '/free-tokens', '/community', '/favorites']) {
        const link = page.locator(`a[href='${href}']:visible`).first();
        assert.ok(await link.isVisible(), `移动菜单缺少 ${href}`);
      }

      await page.locator("a[href='/community']:visible").first().click();
      await page.waitForURL('**/community');
      assert.equal(
        await page.locator("button[aria-label='关闭导航菜单']").count(),
        0,
        '导航后菜单应自动关闭',
      );
    } finally {
      await browser.close();
    }
  });

  test('汉堡菜单能打开、含六个一级入口、能关闭', async (t) => {
    if (!ready(t)) return;
    const { browser, page, errors } = await openPage({ width: 390, height: 844 }, true);
    try {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.waitForTimeout(600);

      await page.locator(MENU_BUTTON).first().click();
      await page.waitForTimeout(400);
      const close = page.locator("button[aria-label='关闭导航菜单']");
      assert.equal(await close.count(), 1, '菜单应出现');
      assert.ok(await close.first().isVisible(), '菜单面板应可见');
      assert.equal(
        await page.locator(MENU_BUTTON).first().getAttribute('aria-expanded'),
        'true',
        '菜单打开后 aria-expanded 应为 true',
      );
      assert.equal(
        await page.evaluate(() => getComputedStyle(document.body).overflow),
        'hidden',
        '菜单打开时应锁住背景滚动',
      );
      assert.equal(
        await page.evaluate(() => document.activeElement?.getAttribute('aria-label')),
        '关闭导航菜单',
        '打开菜单后焦点应移到关闭按钮',
      );

      for (const href of ['/tools', '/categories', '/decide', '/news', '/free-tokens', '/community', '/favorites']) {
        assert.ok(
          (await page.locator(`a[href='${href}']:visible`).count()) > 0,
          `菜单应含 ${href}`,
        );
      }

      await close.first().click();
      await page.waitForTimeout(300);
      assert.equal(await close.count(), 0, '关闭按钮应关掉菜单');
      assert.equal(
        await page.locator(MENU_BUTTON).first().getAttribute('aria-expanded'),
        'false',
        '菜单关闭后 aria-expanded 应为 false',
      );
      assert.notEqual(
        await page.evaluate(() => getComputedStyle(document.body).overflow),
        'hidden',
        '菜单关闭后应解除背景滚动锁',
      );

      await page.locator(MENU_BUTTON).first().click();
      await page.waitForTimeout(300);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      assert.equal(await close.count(), 0, 'Esc 应关掉菜单');

      assert.deepEqual(realErrors(errors), [], '移动端首页不应有 console 错误');
    } finally {
      await browser.close();
    }
  });

  test('点菜单里的场景链接能导航且菜单自动关闭', async (t) => {
    if (!ready(t)) return;
    const { browser, page } = await openPage({ width: 390, height: 844 }, true);
    try {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.locator(MENU_BUTTON).first().click();
      await page.waitForTimeout(400);

      const link = page.locator("a[href='/categories']:visible").first();
      assert.ok(await link.isVisible(), '菜单里应有 /categories 链接');
      await link.click();
      await page.waitForURL(/\/categories$/, { timeout: 15000 });
      await page.waitForTimeout(400);

      assert.equal(
        await page.locator("button[aria-label='关闭导航菜单']").count(),
        0,
        '导航后菜单应自动关闭',
      );
    } finally {
      await browser.close();
    }
  });


  test('资讯频道所有页面在 320/390/1440 下都无横向滚动', async (t) => {
    if (!ready(t)) return;
    const PAGES = [
      '/',
      '/news',
      '/news/daily',
      '/news/daily/2026-10-17',
      '/news/daily/archive',
      '/news/weekly',
      '/news/monthly',
      '/news/hot',
      '/tools',
      '/categories',
    ];
    const VIEWPORTS = [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ];

    for (const vp of VIEWPORTS) {
      const mobile = vp.width < 800;
      const { browser, page } = await openPage(vp, mobile);
      try {
        for (const path of PAGES) {
          await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
          await page.waitForTimeout(600);
          const { scrollW, clientW } = await page.evaluate(() => ({
            scrollW: document.documentElement.scrollWidth,
            clientW: document.documentElement.clientWidth,
          }));
          assert.ok(
            scrollW <= clientW + 1,
            `${vp.width}px 视口下 ${path} 横向溢出：${scrollW} > ${clientW}`,
          );
        }
      } finally {
        await browser.close();
      }
    }
  });

  /**
   * 跨天访问不得触发水合错误（2026-10-19 修复的线上缺陷）。
   *
   * 缺陷原样：`/news` 的分组标题用 `dayBucketLabel(key)`，默认参数是
   * `new Date()`。服务端预渲染在**构建那天**算出「今天 / 昨天 / 2 天前」并写进
   * HTML，客户端水合在**访问那天**再算一遍 —— 只要跨过北京时间午夜，两者就
   * 不同，React 报 #418（文本不匹配）并丢弃整棵服务端 DOM 重渲染。
   *
   * 为什么这条测试必须**拨时钟**：构建当天标签恰好一致，所以"部署后立刻复验
   * pageerror=0"永远测不出来 —— 这个 bug 就是这样藏到线上、并且每天更明显
   * （访问日比构建日晚 N 天，标签整体错 N 天）。把浏览器时钟往后拨 26 小时，
   * 模拟"部署后第二天"，才能稳定复现。
   *
   * 断言两条：① 不该有 #418；② 分组标签必须跟着**访问时刻**走（拨到 +26h 后
   * 仍显示「今天 / 昨天」这种相对说法，而不是构建那天的旧标签）。
   */
  test('跨天访问 /news 不触发水合错误（时钟 +26h）', async (t) => {
    if (!ready(t)) return;
    const { browser, page, errors } = await openPage({ width: 1440, height: 900 }, false);
    try {
      // Playwright 的时钟控制在页面脚本执行前生效。
      const target = new Date(Date.now() + 26 * 60 * 60 * 1000);
      await page.clock.install({ time: target });

      await page.goto(BASE + '/news', { waitUntil: 'domcontentloaded' });
      // 水合需要时间；固定等一段，避免 networkidle 在慢机器上永久挂住。
      await page.waitForTimeout(4000);

      const hydrationErrors = errors.filter(
        (e) => /#418|#423|hydrat|did not match|Text content does not match/i.test(e),
      );
      assert.deepEqual(
        hydrationErrors,
        [],
        `跨天访问不应有水合错误，实际：${hydrationErrors.join(' | ')}`,
      );

      // 分组标题必须在拨过的时钟下给出相对说法，且第一条不可能是「今天」
      // 之前构建日的数据 —— 这里只断言标签形态，避免依赖具体抓取日期。
      const labels = await page.$$eval('section h2', (els) =>
        els.map((e) => e.textContent.trim()).filter(Boolean).slice(0, 3),
      );
      assert.ok(labels.length > 0, '应至少有一个日期分组标题');
      assert.ok(
        labels.every((l) => /今天|昨天|天前|更早|时间未知/.test(l)),
        `分组标题应是相对标签，实际：${labels.join(' / ')}`,
      );
    } finally {
      await browser.close();
    }
  });

  /**
   * 2026-12-01 回归：`.page-enter` 的 `animation-fill-mode: both` 会在动画
   * 结束后保留 `transform: matrix(1,0,0,1,0,0)`，为后代建立 containing block。
   * `#tools-filter-sheet` 是 `position: fixed`，于是被钉在文档底部；点「筛选」
   * 时页面会滚到最底部，抽屉落在视口外。
   *
   * 断言四件事：不滚页、抽屉完整在视口内、已 portal 到 body、Esc 能关。
   */
  test('390 /tools 筛选抽屉在视口内打开，不滚动页面', async (t) => {
    if (!ready(t)) return;
    const { browser, page } = await openPage({ width: 390, height: 844 }, true);
    try {
      await page.goto(BASE + '/tools', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.waitForTimeout(500);

      await page.getByRole('button', { name: '筛选', exact: true }).click();
      await page.waitForTimeout(700);

      const state = await page.evaluate(() => {
        const sheet = document.querySelector('#tools-filter-sheet');
        const rect = sheet?.getBoundingClientRect();
        return {
          scrollY: window.scrollY,
          rect: rect ? { top: rect.top, bottom: rect.bottom, height: rect.height } : null,
          isBodyChild: sheet?.parentElement === document.body,
        };
      });

      assert.equal(state.scrollY, 0, `打开筛选不应滚动页面，实际 scrollY=${state.scrollY}`);
      assert.ok(state.rect, '筛选抽屉应存在');
      assert.ok(state.rect.height > 300, `抽屉高度应大于 300px，实际 ${state.rect.height}`);
      assert.ok(state.rect.top >= 0, `抽屉顶边应在视口内，实际 top=${state.rect.top}`);
      assert.ok(
        state.rect.bottom <= 845,
        `抽屉底边应不超出视口，实际 bottom=${state.rect.bottom}`,
      );
      assert.ok(state.isBodyChild, '抽屉应 portal 到 document.body，脱离 .page-enter');

      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      assert.equal(
        await page.locator('#tools-filter-sheet').count(),
        0,
        'Esc 应关闭筛选抽屉',
      );
    } finally {
      await browser.close();
    }
  });
});

describe('品牌橙主 CTA 可读性', () => {
  test('四个实心主 CTA 的基态与 hover 均满足 AA', async (t) => {
    if (!ready(t)) return;
    const targets = [
      {
        label: '首页 hero「开始尝试」',
        path: '/',
        ink: true,
        locate: (page) => page.getByRole('link', { name: '开始尝试', exact: true }),
      },
      {
        label: '首页「浏览全部工具」',
        path: '/',
        plain: true,
        locate: (page) => page.getByRole('link', { name: /浏览全部\s*\d+\s*个工具/ }),
      },
      {
        label: '404「搜索全部工具」',
        path: '/no-such-page-xyz',
        ink: true,
        locate: (page) => page.getByRole('link', { name: '搜索全部工具', exact: true }),
      },
      {
        label: '集合页「查看所有集合」',
        path: '/collections/ai-digital-human-tools',
        locate: (page) => page.getByRole('link', { name: '查看所有集合', exact: true }),
      },
    ];

    for (const target of targets) {
      await t.test(target.label, async () => {
        const { browser, page } = await openPage({ width: 1440, height: 900 }, false);
        try {
          await page.goto(BASE + target.path, { waitUntil: 'domcontentloaded' });
          await waitHydrated(page);
          await page.evaluate(async () => { await document.fonts.ready; });
          const cta = target.locate(page);
          assert.equal(await cta.count(), 1, `${target.label} 应唯一存在`);
          if (target.ink) {
            const colors = await cta.evaluate((el) => ({
              background: getComputedStyle(el).backgroundColor,
              color: getComputedStyle(el).color,
            }));
            assert.equal(colors.background, 'rgb(10, 10, 10)', `${target.label} 应为墨底`);
            assert.equal(colors.color, 'rgb(255, 255, 255)', `${target.label} 应为白字`);
            await assertTextContrast(cta, target.label);
          } else if (target.plain) {
            await assertTextContrast(cta, target.label);
          } else {
            await assertPrimaryCta(cta, target.label);
          }
        } finally {
          await browser.close();
        }
      });
    }
  });
});

describe('404 页', () => {
  test('无 SVG 属性错误，给出搜索与分类出口，返回首页链接可用', async (t) => {
    if (!ready(t)) return;
    const { browser, page, errors } = await openPage({ width: 390, height: 844 }, true);
    try {
      const resp = await page.goto(BASE + '/no-such-page-xyz', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);

      assert.equal(resp.status(), 404, '应返回 404 状态码');
      const svgErrs = errors.filter((e) => /svg|Expected length/i.test(e));
      assert.deepEqual(svgErrs, [], '不应有 SVG 属性错误（height="auto" 那处）');

      // 2026-10-18 重做后：404 从「只有一个返回首页」变成三条出路。
      //
      // 注意选择器要限定在 404 的正文容器里：`a[href='/tools']` 在整页里有
      // 三个（页眉「查看全部」、移动底栏「工具」、404 正文主按钮），
      // 而移动端的页眉导航是 `hidden lg:flex` —— 直接 `.first()` 会命中一个
      // 不可见元素，断言就变成「页眉在不在」而不是「404 有没有给出路」。
      const main = page.locator('main').first();
      const toolsLink = main.locator("a[href='/tools']").first();
      assert.ok(await toolsLink.isVisible(), '404 应给出「搜索全部工具」出口');

      const catLinks = await main.locator("a[href^='/categories/']").count();
      assert.ok(catLinks >= 3, `404 应给出分类入口，实际 ${catLinks} 个`);

      const home = main.locator("a[href='/']").first();
      assert.ok(await home.isVisible(), '应有返回首页链接');
      await home.click();
      await page.waitForTimeout(2500);
      assert.ok(page.url().replace(/\/$/, '') === BASE.replace(/\/$/, ''), '点击应回到首页');
    } finally {
      await browser.close();
    }
  });
});

describe('桌面端交互', () => {
  test('桌面页眉社区入口可到达 /community', async (t) => {
    if (!ready(t)) return;
    const { browser, page } = await openPage({ width: 1440, height: 900 }, false);
    try {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      const link = page.getByTestId('community-nav-link');
      assert.ok(await link.isVisible(), '桌面页眉应显示社区入口');
      assert.equal(await page.getByTestId('community-sidebar-link').count(), 0, '侧栏不应重复社区入口');
      const favorites = page.locator("header a[aria-label='我的收藏']");
      assert.ok(await favorites.isVisible(), '页眉应有收藏入口');
      await link.click();
      await page.waitForURL('**/community');
      assert.match(page.url(), /\/community$/);
    } finally {
      await browser.close();
    }
  });

  test('页眉六个一级入口都可达', async (t) => {
    if (!ready(t)) return;
    const { browser, page, errors } = await openPage({ width: 1440, height: 900 }, false);
    try {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.waitForTimeout(600);

      for (const [testId, href] of [
        ['decide-nav-link', '/decide'],
        ['news-nav-link', '/news'],
        ['community-nav-link', '/community'],
      ]) {
        const link = page.getByTestId(testId);
        assert.ok(await link.isVisible(), `页眉应显示 ${href}`);
        assert.equal(await link.getAttribute('href'), href, `${testId} 应指向 ${href}`);
      }
      assert.ok(await page.locator("header a[href='/tools']").first().isVisible(), '页眉应有工具入口');
      assert.ok(await page.locator("header a[href='/categories']").first().isVisible(), '页眉应有场景入口');
      assert.ok(await page.locator("header a[href='/free-tokens']").first().isVisible(), '页眉应有羊毛入口');

      assert.deepEqual(realErrors(errors), [], '桌面端首页不应有 console 错误');
    } finally {
      await browser.close();
    }
  });

  /**
   * 换掉假登录之后新增的断言：右上角应该是真的「我的收藏」，点进去是真实页面。
   *
   * 原先这里测的是「登录/注册」弹窗能开能关 —— 那个弹窗的正文写着
   * 「复刻版本未包含账号系统，登录与注册暂不可用」，是首访最伤信任的一处。
   * 现在按钮直接链到 /favorites，所以断言也换成「链接存在且能到达」。
   */
  test('页眉一级入口同高，移动搜索与菜单达到 44px', async (t) => {
    if (!ready(t)) return;
    const { browser, page } = await openPage({ width: 1440, height: 900 }, false);
    try {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      const items = ['decide-nav-link', 'news-nav-link', 'community-nav-link'];
      const heights = [];
      for (const id of items) {
        const box = await page.getByTestId(id).boundingBox();
        assert.ok(box, `页眉入口 ${id} 应可见`);
        heights.push(box.height);
      }
      assert.ok(heights.every((h) => h >= 32), `页眉一级入口高度应至少 32px，实际 ${heights.join(',')}`);
      assert.ok(Math.max(...heights) - Math.min(...heights) <= 1, `页眉一级入口应同高，实际 ${heights.join(',')}`);

      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      for (const name of ['搜索 AI 工具', '打开导航菜单']) {
        const box = await page.locator(`button[aria-label='${name}']`).first().boundingBox();
        assert.ok(box, `移动页眉按钮 ${name} 应可见`);
        assert.ok(box.width >= 44 && box.height >= 44, `${name} 点击目标应至少 44×44，实际 ${box.width}×${box.height}`);
      }
    } finally {
      await browser.close();
    }
  });

  test('页眉当前页有 aria-current 与可见下划线', async (t) => {
    if (!ready(t)) return;
    const { browser, page } = await openPage({ width: 1440, height: 900 }, false);
    try {
      await page.goto(BASE + '/tools', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);

      const tools = page.locator("header nav a[href='/tools']");
      const news = page.locator("header nav a[href='/news']");
      assert.equal(await tools.getAttribute('aria-current'), 'page', '/tools 当前项应有 aria-current');
      assert.equal(await news.getAttribute('aria-current'), null, '/news 非当前项不应有 aria-current');

      const deco = await tools.evaluate((el) => {
        const cs = getComputedStyle(el, '::after');
        return { bg: cs.backgroundColor, height: parseFloat(cs.height), content: cs.content };
      });
      assert.notEqual(deco.bg, 'rgba(0, 0, 0, 0)', '当前项应有可见的下划线');
      assert.ok(deco.height >= 1.5, `当前项下划线应至少 1.5px，实际 ${deco.height}`);
      assert.ok(deco.content !== 'none', '当前项 ::after 应存在');

      await page.goto(BASE + '/news', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      assert.equal(
        await page.locator("header nav a[href='/news']").getAttribute('aria-current'),
        'page',
        '/news 当前项应有 aria-current',
      );
      assert.equal(
        await page.locator("header nav a[href='/tools']").getAttribute('aria-current'),
        null,
        '/tools 在 /news 上不应是当前项',
      );
    } finally {
      await browser.close();
    }
  });

  test('工具目录是行式索引，不依赖全局侧栏', async (t) => {
    if (!ready(t)) return;
    const { browser, page } = await openPage({ width: 1024, height: 900 }, false);
    try {
      await page.goto(BASE + '/tools', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      assert.equal(
        await page.locator('[data-testid="sidebar-all-categories"]').count(),
        0,
        '侧栏已下线',
      );
      const rows = page.locator('a[href^="/tools/"]').filter({ has: page.locator('h3') });
      const first = await rows.nth(0).boundingBox();
      const second = await rows.nth(1).boundingBox();
      assert.ok(first && second, '工具行应可见');
      assert.ok(Math.abs(first.x - second.x) <= 1, '行式索引左缘应对齐');
      assert.ok(second.y > first.y + first.height - 2, '两行应上下排列，而不是并排');
      assert.ok(first.width >= 800, `行应占满内容宽度，实际 ${first.width}px`);
    } finally {
      await browser.close();
    }
  });

  test('右上角是「我的收藏」，可到达 /favorites 并看到空态', async (t) => {
    if (!ready(t)) return;
    const { browser, page, errors } = await openPage({ width: 1440, height: 900 }, false);
    try {
      await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.waitForTimeout(1500);

      const favLink = page.locator("a[href='/favorites']").first();
      assert.ok(await favLink.isVisible(), '页眉应有「我的收藏」入口');
      // 只禁旧假登录弹窗的特征句；资讯正文可能合法使用“复刻”一词。
      const body = await page.evaluate(() => document.body.innerText);
      assert.ok(!body.includes('复刻版本未包含账号系统'), '页面上不应出现旧假登录弹窗文案');

      await favLink.click();
      await page.waitForTimeout(1500);
      assert.ok(page.url().includes('/favorites'), '应导航到 /favorites');
      assert.ok(
        (await page.locator('body').innerText()).includes('还没有收藏'),
        '没有收藏时应显示空态',
      );
      assert.deepEqual(realErrors(errors), [], '/favorites 不应有 console 错误');
    } finally {
      await browser.close();
    }
  });

  /**
   * 筛选状态进 URL + 返回恢复 —— 这轮修的最重的体验问题。
   *
   * 原实现只在挂载时读一次 URL，用户操作不写回；筛到 297 条后点进详情再
   * 按返回，计数会变回 2081、输入框清空。这里断言三件事：
   *   1. 输入关键词后地址栏带上 ?q=；
   *   2. 点分类 chip 后地址栏带上 ?cat=；
   *   3. 刷新页面后筛选态还在（这是「可分享」的最直接证明）。
   */
  test('筛选写进 URL：输入与分类都更新地址栏，刷新后仍生效', async (t) => {
    if (!ready(t)) return;
    const { browser, page, errors } = await openPage({ width: 1440, height: 900 }, false);
    try {
      await page.goto(BASE + '/tools', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.waitForTimeout(1500);

      const input = page.locator("input[placeholder*='搜索工具名称']");
      await input.fill('视频');
      await page.waitForTimeout(700); // 250ms 防抖 + 余量

      assert.match(page.url(), /[?&]q=/, `输入后地址栏应带 q，实际：${page.url()}`);

      await page.getByTestId('filter-menu-cats').click();
      const chip = page.locator("button[aria-pressed]:has-text('AI视频/动画')").first();
      assert.ok(await chip.isVisible(), '分类下拉应显示在页面上');
      await chip.click();
      await page.waitForTimeout(500);
      assert.match(page.url(), /[?&]cat=ai-video-animation/, `点分类后应带 cat，实际：${page.url()}`);

      // 刷新后状态从 URL 还原
      await page.reload({ waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.waitForTimeout(1500);
      assert.equal(await input.inputValue(), '视频', '刷新后输入框应回填');
      await page.getByTestId('filter-menu-cats').click();
      const chipAfterReload = page.locator("button[aria-pressed]:has-text('AI视频/动画')").first();
      assert.equal(
        await chipAfterReload.getAttribute('aria-pressed'),
        'true',
        '刷新后分类 chip 应保持选中',
      );

      assert.deepEqual(realErrors(errors), [], '筛选过程不应有 console 错误');
    } finally {
      await browser.close();
    }
  });

  /**
   * 决策 → 工具栈：/decide 的三个候选必须能一次存进本机收藏。
   *
   * 这一步没有服务端参与，全部落在 localStorage；断言的正是「点一下之后
   * 三个 slug 真的在 store 里」，以及页面给出可读的反馈（不是静默）。
   * 它还守着一条容易复发的错：如果把批量收藏改成 toggleFavorite 的语义，
   * 已收藏的那一个会被**取消**，added 数就从 3 变成 2。
   */
  test('/decide 的三个候选能一次加进工具栈', async (t) => {
    if (!ready(t)) return;
    const { browser, page, errors } = await openPage({ width: 1440, height: 900 }, false);
    try {
      await page.goto(BASE + '/decide?task=video', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.waitForTimeout(1200);

      const picks = await page.locator('[data-testid^=decide-pick-] h3').count();
      assert.equal(picks, 3, '「做视频」场景应给出 3 个候选');

      await page.locator('button:has-text("把这三个加进我的工具栈")').click();
      await page.waitForTimeout(600);

      const slugs = await page.evaluate(() => {
        const raw = window.localStorage.getItem('tryworld:favorites');
        if (!raw) return [];
        const data = JSON.parse(raw);
        return (data.items || []).map((i) => i.slug);
      });
      assert.equal(slugs.length, 3, `应存下 3 个，实际 ${slugs.join(',')}`);

      const status = await page.locator('[role=status]').first().innerText();
      assert.match(status, /已加进工具栈/, '应有可见反馈，而不是静默写入');

      assert.deepEqual(realErrors(errors), [], '加进工具栈的过程不应有 console 错误');
    } finally {
      await browser.close();
    }
  });

  /**
   * 分享链接 → 收件人一键收进自己的收藏。
   *
   * 这是「分享」这件事的产品断言：链路不是「复制一条链接」就结束，而是
   * 收件人打开后能把这几个工具变成自己的。静态站没有服务端，所以这里
   * 同时证明了「链接即状态」在真实浏览器里成立。
   */
  test('/stack 的分享链接能一键收进本机收藏', async (t) => {
    if (!ready(t)) return;
    const { browser, page, errors } = await openPage({ width: 1440, height: 900 }, false);
    try {
      await page.goto(BASE + '/stack?ids=lovart-ai,cursor,midjourney', {
        waitUntil: 'domcontentloaded',
      });
      await waitHydrated(page);
      await page.waitForTimeout(1200);

      const cards = await page.locator('a[href^="/tools/"]').count();
      assert.ok(cards >= 3, `分享页应渲染 3 个工具，实际 ${cards}`);

      await page.locator('button:has-text("保存这 3 个到我的收藏")').click();
      await page.waitForTimeout(700);

      await page.goto(BASE + '/favorites', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.waitForTimeout(1200);

      const body = await page.evaluate(() => document.body.innerText);
      assert.ok(/共\s*3\s*个收藏/.test(body), '收藏页应显示 3 个收藏');
      assert.ok(body.includes('Lovart'), '收藏页应出现分享链接里的工具');

      assert.deepEqual(realErrors(errors), [], '导入过程不应有 console 错误');
    } finally {
      await browser.close();
    }
  });

  /**
   * 分享 2 个工具 → 收件人第一眼看到对比表。
   *
   * 「这两个该选哪个」是最常见的分享动机，所以 2–4 个时必须直接给对比表，
   * 而不是两张要来回看的卡。这条同时守着「表只有一处实现」：`/favorites`
   * 与 `/stack` 用的是同一个组件，行序必须还是那九行。
   */
  test('/stack 分享 2 个工具时直接给并排对比表', async (t) => {
    if (!ready(t)) return;
    const { browser, page, errors } = await openPage({ width: 1440, height: 900 }, false);
    try {
      await page.goto(BASE + '/stack?ids=lovart-ai,cursor', { waitUntil: 'domcontentloaded' });
      await waitHydrated(page);
      await page.waitForTimeout(1200);

      const table = page.locator('table');
      assert.equal(await table.count(), 1, '两个工具时应有且仅有一张对比表');

      // 九行固定顺序：读第一列的项目名，逐项比对
      const labels = await page.locator('tbody th').allInnerTexts();
      assert.deepEqual(
        labels.map((x) => x.trim()),
        ['分类', '价格档', '免费额度', '起价', '平台', '最近收录更新', '编辑判断·适合', '编辑判断·不适合', '与同类差异'],
        '对比表行序必须固定（换了对比对象，眼睛还在同一行）',
      );

      const heading = await page.locator('h1').innerText();
      assert.match(heading, /分享/, '仍应是分享落地页');

      assert.deepEqual(realErrors(errors), [], '分享页不应有 console 错误');
    } finally {
      await browser.close();
    }
  });

});
