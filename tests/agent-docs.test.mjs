/**
 * Agent-document guards.
 *
 * The root instruction file is expensive: it is prepended to every agent
 * session. Keep it small, keep every path and command real, and keep catalog
 * numbers out of prose (they belong to data/ and are printed by census).
 *
 *   node --test tests/agent-docs.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT = process.cwd();
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const size = (p) => statSync(join(ROOT, p)).size;

const BUDGETS = {
  'AGENTS.md': 4_000,
  'CLAUDE.md': 400,
  'README.md': 16_000,
  'docs/MAINTENANCE.md': 13_000,
  'DEPLOY.md': 22_000,
};

test('agent instruction files stay within their context budget', () => {
  for (const [file, max] of Object.entries(BUDGETS)) {
    assert.ok(size(file) <= max, `${file} 已 ${size(file)} bytes，预算 ${max}`);
  }
});

test('CLAUDE.md is only a pointer to AGENTS.md', () => {
  const text = read('CLAUDE.md');
  assert.match(text, /AGENTS\.md/, 'CLAUDE.md 必须指向 AGENTS.md');
  assert.ok(text.length <= 400, 'CLAUDE.md 不要复制 AGENTS.md 的内容');
});

test('catalog and verdict counts are not copied into prose', () => {
  const tools = JSON.parse(read('data/tools.json')).length;
  const verdicts = Object.keys(JSON.parse(read('data/verdicts.json'))).length;
  const values = new Set([
    String(tools),
    tools.toLocaleString('en-US'),
    String(verdicts),
    verdicts.toLocaleString('en-US'),
  ]);
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'README.md', 'docs/MAINTENANCE.md']) {
    const text = read(file);
    for (const value of values) {
      const re = new RegExp(`(?<![\\d,.])${value.replaceAll(',', ',?')}(?![\\d,.])`);
      assert.doesNotMatch(
        text,
        re,
        `${file} 里写死了当前计数 ${value}；用 census 输出或「约 N」表述，别让文档跟着数据漂移`,
      );
    }
  }
});

test('every npm script referenced by a doc exists in package.json', () => {
  const scripts = new Set(Object.keys(JSON.parse(read('package.json')).scripts));
  const offenders = [];
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'README.md', 'DEPLOY.md', 'docs/MAINTENANCE.md']) {
    for (const match of read(file).matchAll(/npm run ([a-zA-Z0-9:_-]+)/g)) {
      if (!scripts.has(match[1])) offenders.push(`${file}: npm run ${match[1]}`);
    }
  }
  assert.deepEqual(offenders, [], `文档引用了不存在的 npm script：\n${offenders.join('\n')}`);
});

function repoPaths(text) {
  const paths = new Set();
  for (const match of text.matchAll(/`([^`\n]+)`/g)) {
    let token = match[1].trim().replace(/[),.;:]+$/, '');
    if (!token || /[*{}<>|=\s]/.test(token)) continue;
    if (/^(https?:|mailto:|#)/.test(token)) continue;
    const looksLikePath =
      /^(src|scripts|tests|data|docs|public|worker|app|lib|components)\//.test(token) ||
      /^[\w.-]+\.(md|ts|tsx|mjs|js|json|css|ps1|toml|svg|png|txt|yml|yaml)$/.test(token);
    if (!looksLikePath) continue;
    if (/^(\.next|out)\//.test(token)) continue;
    if (/^public\/assets\/(icons|shots|tags|news|thumbs)(\/|$)/.test(token)) continue; // media is not in git
    if (token === 'llms-full.txt' || token === 'public/llms-full.txt') continue; // 8 MB, generated, gitignored
    token = token.replace(/:.*$/, '');
    paths.add(token);
  }
  return [...paths];
}

function existsWithPrefix(p) {
  const candidates = [
    p,
    `src/${p}`,
    `scripts/${p}`,
    `docs/${p}`,
    `public/${p}`,
    `data/${p}`,
    `.github/workflows/${p}`,
    `public/assets/site/${p}`,
    `public/fonts/${p}`,
  ];
  return candidates.some((c) => existsSync(join(ROOT, c)));
}

test('every repository path mentioned in an agent doc exists', () => {
  const offenders = [];
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'README.md', 'DEPLOY.md', 'MIGRATION.md', 'docs/MAINTENANCE.md']) {
    for (const p of repoPaths(read(file))) {
      if (!existsWithPrefix(p)) offenders.push(`${file}: ${p}`);
    }
  }
  assert.deepEqual(offenders, [], `文档引用了不存在的路径：\n${offenders.join('\n')}`);
});

test('local markdown links resolve', () => {
  const offenders = [];
  for (const file of ['AGENTS.md', 'CLAUDE.md', 'README.md', 'DEPLOY.md', 'MIGRATION.md', 'docs/MAINTENANCE.md']) {
    const text = read(file);
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      const href = match[1].trim();
      if (/^(https?:|mailto:|#)/.test(href)) continue;
      const target = href.split('#')[0];
      if (!target) continue;
      if (!existsSync(resolve(ROOT, dirname(file), target))) {
        offenders.push(`${file}: ${href}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `本地链接指向不存在的文件：\n${offenders.join('\n')}`);
});

test('the root instruction file does not point at ephemeral work/ artifacts', () => {
  assert.doesNotMatch(
    read('AGENTS.md'),
    /`?work\/[^\s`]+/,
    'work/ 是未跟踪的一次性产物；根指令不要引用它',
  );
  assert.doesNotMatch(read('AGENTS.md'), /COORDINATION\.md/, '一次性协作板已失效');
});
