import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(process.cwd(), 'out');

function page(rel) {
  const candidates = [
    join(OUT, rel),
    join(OUT, rel.replace(/\/?index\.html$/, '.html')),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return readFileSync(p, 'utf8');
  }
  return null;
}

function skipIfNoBuild(t) {
  if (!existsSync(OUT)) {
    t.skip('out/ 不存在 —— 先跑 npm run build');
    return true;
  }
  return false;
}

test('/community 静态页包含社区理念与诚实边界', (t) => {
  if (skipIfNoBuild(t)) return;
  const html = page('community.html');
  assert.ok(html, 'community.html 应存在');
  assert.match(html, /尝试，即世界/);
  assert.match(html, /EXPLORE BY TRYING/i);
  assert.match(html, /宁夏青年 AI 共创社区/);
  assert.match(html, /筹备推进中/);
  assert.match(html, /不承诺就业、实习或录用结果/);
  assert.match(html, /共建者入口即将开放/);
  assert.match(html, /rel="canonical"/);
});

test('/community 已登记 sitemap', (t) => {
  if (skipIfNoBuild(t)) return;
  const xml = page('sitemap.xml');
  assert.ok(xml, 'sitemap.xml 应存在');
  assert.match(xml, /https:\/\/nav\.tryworld\.com\.cn\/community<\/loc>/);
});
