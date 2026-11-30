/**
 * 生成 1200×630 的站点 OG 图（`public/assets/site/og.png`）。
 *
 * 只在品牌名/主文案/标志变化时手动跑：`npm run gen:og`。
 * 不放进 `npm run build`，因为它不依赖数据，重新生成只会让产物每天变。
 *
 * 标志用 `public/assets/site/logo.png`（2026-11-30 起的蓝色 T 标），
 * 不再画旧的罗盘 SVG。
 */
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#FFFFFF"/>

  <text x="156" y="110" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="34" font-weight="600" fill="#0B0B0C">试界 TryWorld</text>

  <text x="80" y="330" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="96" font-weight="600" letter-spacing="-3" fill="#0B0B0C">尝试，即世界。</text>
  <text x="80" y="400" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="30" fill="#4C4C50">2081 个 AI 工具，363 条写清楚「不适合谁」的编辑判断。</text>
  <text x="80" y="446" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="26" fill="#8A8A8E">按你想做的事找，不按热度排行。</text>

  <rect x="80" y="500" width="190" height="54" rx="27" fill="#0B0B0C"/>
  <text x="175" y="535" text-anchor="middle" font-family="Microsoft YaHei, PingFang SC, sans-serif" font-size="20" fill="#FFFFFF">开始尝试 →</text>

  <text x="1120" y="535" text-anchor="end" font-family="Consolas, monospace" font-size="18" fill="#8A8A8E">nav.tryworld.com.cn</text>
</svg>`;

const mark = await sharp('public/assets/site/logo.png')
  .resize(56, 56, { fit: 'contain', background: '#FFFFFF' })
  .png()
  .toBuffer();

const png = await sharp(Buffer.from(svg), { density: 144 })
  .resize(1200, 630)
  .composite([{ input: mark, left: 80, top: 72 }])
  .png()
  .toBuffer();
writeFileSync('public/assets/site/og.png', png);
console.log('og.png', Math.round(png.length / 1024), 'KB');
