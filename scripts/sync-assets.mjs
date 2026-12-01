#!/usr/bin/env node
/**
 * Upload `public/assets/**` to a Cloudflare R2 bucket.
 *
 * The catalog's media (product icons + screenshots + tag icons + news covers +
 * site icons + generated thumbnails — 400 MB across ~11,300 files) does not
 * belong in git. It goes to R2, is served from a public hostname, and the build
 * points at it through NEXT_PUBLIC_ASSET_BASE.
 *
 * Object keys are `assets/<path>` (e.g. `assets/icons/lovart-ai.png`) because
 * `asset()` builds `${BASE}/assets/icons/...`; uploading bare `icons/...`
 * would make every image 404 after the switch.
 *
 * Usage:
 *   node scripts/sync-assets.mjs --check     # local inventory only, no network
 *   node scripts/sync-assets.mjs --probe     # check R2 availability, no upload
 *   node scripts/sync-assets.mjs             # upload every file
 *
 * Requires wrangler (`npm i -D wrangler`) and either a `wrangler login` session
 * or CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID in the environment (CI sets
 * the latter).
 *
 * **R2 must be enabled on the Cloudflare account first.** On 2026-12-01 the
 * account returned code 10042 "Please enable R2 through the Cloudflare
 * Dashboard"; this script now says that explicitly instead of "could not reach
 * Cloudflare".
 *
 * Uploads are not incremental: wrangler's object interface has no bulk list, so
 * deciding what changed would cost as many round trips as uploading does. At
 * ~11,300 files (originals + thumbnails) this is a one-time / occasional
 * migration, not a per-deploy step. Uploads run with `R2_CONCURRENCY` workers
 * (default 6); each object is retried once.
 */
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = join(ROOT, 'public', 'assets');
const BUCKET = process.env.R2_BUCKET ?? 'tryworld-nav-assets';
const CHECK = process.argv.includes('--check');
const PROBE = process.argv.includes('--probe');
const CONCURRENCY = Math.max(1, Number(process.env.R2_CONCURRENCY ?? 6) || 6);
// Windows 上 spawnSync('npx') ENOENT、'npx.cmd' EINVAL；直接跑本地
// node_modules/wrangler/bin/wrangler.js 最稳，CI/Linux 也一致。
const WRANGLER_BIN = join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function wrangler(args) {
  return spawnSync(process.execPath, [WRANGLER_BIN, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
}

function wranglerAsync(args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [WRANGLER_BIN, ...args], { cwd: ROOT });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('close', (status) => resolve({ status, stdout, stderr }));
    child.on('error', (err) => resolve({ status: 1, stdout, stderr: String(err) }));
  });
}

const local = walk(ASSETS);
const bytes = local.reduce((n, p) => n + statSync(p).size, 0);
console.log(`local assets: ${local.length} files, ${(bytes / 1048576).toFixed(0)} MB`);
console.log(`target bucket: ${BUCKET}`);

if (CHECK) {
  console.log('\n--check: local inventory only; nothing uploaded.');
  process.exit(0);
}

const probe = wrangler(['r2', 'bucket', 'list']);
if (probe.status !== 0) {
  const out = `${probe.stdout ?? ''}\n${probe.stderr ?? ''}`;
  if (/enable R2|10042/i.test(out)) {
    console.error('\nR2 is not enabled on this Cloudflare account (code 10042).');
    console.error('Enable it in the dashboard: Storage & databases → R2 → Enable.');
    console.error('Then re-run: node scripts/sync-assets.mjs');
  } else {
    console.error('\nCould not reach Cloudflare. Either run `npx wrangler login`,');
    console.error('or set CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.');
  }
  process.exit(1);
}
if (PROBE) {
  console.log('\n--probe: R2 reachable; nothing uploaded.');
  process.exit(0);
}

let ok = 0;
let done = 0;
const failures = [];
let cursor = 0;
const started = Date.now();
const total = local.length;

async function putOne(p) {
  // `asset()` 生成的是 `${BASE}/assets/icons/...`；R2 自定义域名映射 bucket
  // 根目录，所以对象 key 必须带 `assets/` 前缀。只传 `icons/...` 会让所有
  // 图片在切换 ASSET_BASE 后 404 —— 这是 R2 未启用前最容易漏的一处。
  const key = `assets/${relative(ASSETS, p).split(sep).join('/')}`;
  const args = [
    'r2', 'object', 'put', `${BUCKET}/${key}`,
    '--file', p,
    // 文件名是稳定的（slug），替换图标会复用同一 key，所以不能 immutable；
    // 7 天 + stale-while-revalidate 足够挡住重复下载，换图最多一周生效。
    '--cache-control', 'public, max-age=604800, stale-while-revalidate=604800',
  ];
  let res = await wranglerAsync(args);
  if (res.status !== 0) {
    await new Promise((r) => setTimeout(r, 400));
    res = await wranglerAsync(args);
  }
  if (res.status === 0) ok++;
  else failures.push(key);
  done++;
  if (done % 100 === 0 || done === total) {
    const seconds = ((Date.now() - started) / 1000).toFixed(0);
    console.log(`  ${done}/${total}  ok=${ok} failed=${failures.length}  ${seconds}s`);
  }
}

async function worker() {
  while (cursor < total) {
    const p = local[cursor++];
    await putOne(p);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));

console.log(`\nuploaded: ${ok} | failed: ${failures.length} | ${((Date.now() - started) / 1000).toFixed(0)}s`);
if (failures.length) {
  console.error(failures.slice(0, 10).join('\n'));
  process.exit(1);
}
