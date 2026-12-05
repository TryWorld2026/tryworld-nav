import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve('.');
const SCRIPT = join(ROOT, 'scripts', 'census.mjs');

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'tryworld-census-'));
  mkdirSync(join(root, 'data'));
  writeFileSync(join(root, 'data', 'tools.json'), JSON.stringify([{ slug: 'a' }, { slug: 'b' }]));
  writeFileSync(join(root, 'data', 'tool-extras.json'), JSON.stringify({
    a: { prose: 'A', description: 'A', pricing: '免费', related: ['a', 'missing'] },
    b: { prose: 'B', description: 'B', pricing: '免费', related: ['b'] },
  }));
  writeFileSync(join(root, 'data', 'verdict-index.json'), JSON.stringify({ count: 1, items: { a: {} } }));
  return root;
}

function run(root) {
  return spawnSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8' });
}

test('census 从数据算出计数，不读取文档', (t) => {
  const root = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  // 故意不放 README / AGENTS / CLAUDE：旧实现会在这里 ENOENT。
  const result = run(root);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^tools=2$/m);
  assert.match(result.stdout, /^verdicts=1$/m);
  assert.match(result.stdout, /^extrasInCatalog=2$/m);
});

test('census 报出跨目录死引用，但不因此失败', (t) => {
  const root = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const result = run(root);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /"related":\{"refs":3,"dead":1/);
});
