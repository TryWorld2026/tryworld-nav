/**
 * Beijing-time guards.
 *
 * The behavior is covered in tests/news*.test.mjs; this file stops the two
 * anti-patterns from coming back in source: slicing an ISO string to get a
 * calendar date, and parsing a date key with `new Date('YYYY-MM-DD')`.
 *
 *   node --test tests/timezone.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(p)) out.push(p);
  }
  return out;
}

function codeOnly(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

const rel = (p) => relative(ROOT, p).replaceAll('\\', '/');
const FILES = walk(SRC);

test('never derive a calendar date by slicing an ISO timestamp', () => {
  const offenders = [];
  for (const file of FILES) {
    const text = codeOnly(readFileSync(file, 'utf8'));
    for (const match of text.matchAll(/\b(publishedAt|generatedAt|latestAt|date|iso)\s*\.\s*slice\(\s*0\s*,\s*10\s*\)/g)) {
      offenders.push(`${rel(file)}: ${match[0]}`);
    }
  }
  assert.deepEqual(offenders, [], `ISO 时间戳不能切前 10 位当地址日期：\n${offenders.join('\n')}`);
});

test('never parse a YYYY-MM-DD date key with new Date()', () => {
  const offenders = [];
  for (const file of FILES) {
    const text = codeOnly(readFileSync(file, 'utf8'));
    for (const match of text.matchAll(/new\s+Date\(\s*['"]\d{4}-\d{2}-\d{2}['"]\s*\)/g)) {
      offenders.push(`${rel(file)}: ${match[0]}`);
    }
  }
  assert.deepEqual(offenders, [], `日期键要手工拆 Y/M/D（new Date 按 UTC 午夜解析）：\n${offenders.join('\n')}`);
});

test('every Intl.DateTimeFormat in src pins Asia/Shanghai', () => {
  const offenders = [];
  for (const file of FILES) {
    const text = codeOnly(readFileSync(file, 'utf8'));
    for (const match of text.matchAll(/new\s+Intl\.DateTimeFormat\([\s\S]*?\);/g)) {
      const pinned = /timeZone\s*:\s*['"]Asia\/Shanghai['"]/.test(match[0]) ||
        (/timeZone\s*:\s*TZ\b/.test(match[0]) && /const\s+TZ\s*=\s*['"]Asia\/Shanghai['"]/.test(text));
      if (!pinned) {
        offenders.push(`${rel(file)}: ${match[0].slice(0, 80).replaceAll('\n', ' ')}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `面向读者的时间格式必须固定北京时区：\n${offenders.join('\n')}`);
});
