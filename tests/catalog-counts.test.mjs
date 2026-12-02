import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => JSON.parse(readFileSync(file, 'utf8'));

test('导航生成物携带与数据源一致的计数', () => {
  const tools = read('data/tools.json');
  const categories = read('data/categories.json');
  const verdicts = read('data/verdict-index.json');
  const nav = read('data/nav.json');
  assert.deepEqual(nav.counts, {
    tools: tools.length,
    categories: categories.length,
    verdicts: verdicts.count,
  });
});

test('判断索引记录目录规模，供决策打分使用', () => {
  const tools = read('data/tools.json');
  const verdicts = read('data/verdict-index.json');
  assert.equal(verdicts.catalogCount, tools.length);
});
