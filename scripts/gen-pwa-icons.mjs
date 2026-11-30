#!/usr/bin/env node
/**
 * 从品牌母版 `public/assets/site/logo.png` 生成全站图标（2026-11-30 改）。
 *
 * 旧版是从 `icon.svg` 的罗盘矢量重新栅格化；现在的标志是用户提供的蓝色 T 标
 * 位图（渐变，无法无损重绘成单色 SVG），所以统一从 512×512 的 `logo.png`
 * 派生：
 *
 *   logo-64.png            页眉 / 页脚（22px 显示，3x 余量）
 *   favicon-32.png         浏览器标签
 *   favicon.ico            16 / 32 / 48 / 64 四档
 *   apple-touch-icon.png   180×180，直角底（iOS 自己加圆角）
 *   icon-192.png            PWA
 *   icon-512.png            PWA
 *   icon-maskable-512.png   PWA maskable，内容占 80%，白底不透明
 *   icon.svg（src/app 与 public/assets/site 两份一致）：
 *                          内嵌 192px PNG 的 SVG 包装，保留 /icon.svg 路由
 *
 * 换标时：替换 `logo.png`，再跑 `npm run gen:pwa-icons`。
 * 注意 maskable 必须不透明；标准图标允许透明，但这里统一压白底，和站点一致。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'public', 'assets', 'site');
const MASTER = join(SITE, 'logo.png');
const WHITE = '#FFFFFF';

if (!existsSync(MASTER)) {
  console.error('找不到 public/assets/site/logo.png（品牌母版），无法生成图标');
  process.exit(1);
}

mkdirSync(SITE, { recursive: true });

/** 把母版缩进白底画布，`padRatio` 是四周留白占边长的比例。 */
async function raster(size, padRatio = 0.1) {
  const inner = Math.max(1, Math.round(size * (1 - padRatio * 2)));
  const art = await sharp(MASTER)
    .resize(inner, inner, { fit: 'contain', background: WHITE })
    .png()
    .toBuffer();
  return sharp({
    create: { width: size, height: size, channels: 3, background: WHITE },
  })
    .composite([{ input: art, gravity: 'center' }])
    .flatten({ background: WHITE })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer();
}

const written = [];

// 页眉/页脚：紧一点，避免 22px 下图形显得太小。
const logo64 = await raster(64, 0.02);
await sharp(logo64).toFile(join(SITE, 'logo-64.png'));
written.push('logo-64.png');

// 浏览器标签与 iOS 主屏。
const fav32 = await raster(32, 0.06);
await sharp(fav32).toFile(join(SITE, 'favicon-32.png'));
written.push('favicon-32.png');

const apple = await raster(180, 0.1);
await sharp(apple).toFile(join(SITE, 'apple-touch-icon.png'));
written.push('apple-touch-icon.png');

// PWA：标准图标留 10%，maskable 的内容占 80%（10% 安全边）。
for (const [file, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
]) {
  const buf = await raster(size, 0.1);
  await sharp(buf).toFile(join(SITE, file));
  written.push(file);
}
const maskable = await raster(512, 0.1);
await sharp(maskable).toFile(join(SITE, 'icon-maskable-512.png'));
written.push('icon-maskable-512.png');

// favicon.ico：16/32/48/64 四档，PNG 帧 + ICO 头。
const icoSizes = [16, 32, 48, 64];
const icoPngs = [];
for (const size of icoSizes) icoPngs.push(await raster(size, 0.06));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(icoPngs.length, 4);
const dirs = Buffer.alloc(16 * icoPngs.length);
let offset = 6 + 16 * icoPngs.length;
icoPngs.forEach((buf, i) => {
  const o = i * 16;
  dirs[o] = icoSizes[i];
  dirs[o + 1] = icoSizes[i];
  dirs.writeUInt16LE(1, o + 4);
  dirs.writeUInt16LE(32, o + 6);
  dirs.writeUInt32LE(buf.length, o + 8);
  dirs.writeUInt32LE(offset, o + 12);
  offset += buf.length;
});
writeFileSync(join(SITE, 'favicon.ico'), Buffer.concat([header, dirs, ...icoPngs]));
written.push('favicon.ico');

// /icon.svg：内嵌 128px PNG 的包装。保留这个路由，但不再维护罗盘矢量。
const svgPng = await raster(128, 0.04);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" fill="${WHITE}"/>
<image width="64" height="64" href="data:image/png;base64,${svgPng.toString('base64')}"/>
</svg>
`;
writeFileSync(join(ROOT, 'src', 'app', 'icon.svg'), svg);
writeFileSync(join(SITE, 'icon.svg'), svg);
written.push('src/app/icon.svg', 'icon.svg');

// 读回真实尺寸，避免又出现「manifest 写 256、文件实际 180」那类问题。
for (const file of written) {
  const path = file.startsWith('src/') ? join(ROOT, file) : join(SITE, file);
  if (file.endsWith('.ico')) {
    console.log(`${file.padEnd(30)} ${(readFileSync(path).length / 1024).toFixed(1)} KB (ico)`);
    continue;
  }
  if (file.endsWith('.svg')) {
    console.log(`${file.padEnd(30)} ${(readFileSync(path).length / 1024).toFixed(1)} KB (svg)`);
    continue;
  }
  const meta = await sharp(path).metadata();
  console.log(
    `${file.padEnd(30)} ${String(meta.width).padStart(4)}×${String(meta.height).padEnd(4)} ` +
      `${(readFileSync(path).length / 1024).toFixed(1)} KB`,
  );
}

console.log(`\n写出 ${written.length} 个品牌图标资源`);
