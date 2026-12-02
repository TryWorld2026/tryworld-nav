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
    a: { prose: 'A', description: 'A', pricing: '免费' },
    b: { prose: 'B', description: 'B', pricing: '免费' },
  }));
  writeFileSync(join(root, 'data', 'verdict-index.json'), JSON.stringify({ count: 1, items: { a: {} } }));
  const docs = {
    'README.md': '| 编辑判断 | **1** 条（50.0%） |',
    'AGENTS.md': '2 个工具，1 条人工判断；勾选 2–4 个工具。',
    'CLAUDE.md': '2 个工具，1 条人工判断。',
    'docs/MAINTENANCE.md': '有判断的 1 条；当前 1 / 2；头部 100 个工具；基线 2,223 个工具。',
  };
  mkdirSync(join(root, 'docs'));
  for (const [file, text] of Object.entries(docs)) writeFileSync(join(root, file), text);
  return root;
}

function run(root) {
  return spawnSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8' });
}

test('census 文档计数与数据一致时通过', (t) => {
  const root = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const result = run(root);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /docCountDrift=\[\]/);
});

test('census 文档计数漂移时指出文件并失败', (t) => {
  const root = fixture();
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, 'README.md'), '3 个 AI 工具，1 条编辑判断。\n| 编辑判断 | **1** 条（50.0%） |');
  const result = run(root);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /docCountDrift=/);
  assert.match(result.stdout, /README\.md/);
  assert.match(result.stdout, /"found":3/);
  assert.match(result.stdout, /"expected":2/);
});
