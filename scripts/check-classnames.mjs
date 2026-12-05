#!/usr/bin/env node
/**
 * Tailwind silently drops opacity modifiers that are not on the default scale:
 * `border-foreground/8` and `bg-background/92` emit no CSS at all. There is no
 * compiler error, so this scan is the guard instead of a paragraph in AGENTS.md.
 *
 * Allowed: /0 /5 /10 ... /100. Arbitrary values keep working:
 * `bg-foreground/[0.03]`.
 *
 *   node scripts/check-classnames.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');
const ALLOWED = new Set(Array.from({ length: 21 }, (_, i) => i * 5));
const UTILITY =
  /(?:^|[\s"'`])((?:bg|text|border|ring|divide|from|via|to|placeholder|fill|stroke|shadow|outline|decoration|accent|caret)-[a-zA-Z0-9-]+)\/(\d{1,3})(?![\d[])/g;

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(p)) out.push(p);
  }
  return out;
}

const failures = [];
for (const file of walk(SRC)) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (/\b(?:purple|violet|fuchsia)-/.test(line)) {
      failures.push({
        file: relative(ROOT, file).replaceAll('\\', '/'),
        line: i + 1,
        token: 'brand-forbidden purple utility',
      });
    }
    for (const match of line.matchAll(UTILITY)) {
      const value = Number(match[2]);
      if (!ALLOWED.has(value)) {
        failures.push({
          file: relative(ROOT, file).replaceAll('\\', '/'),
          line: i + 1,
          token: `${match[1]}/${match[2]}`,
        });
      }
    }
  });
}

if (failures.length) {
  for (const f of failures) {
    console.error(`${f.file}:${f.line}  ${f.token}`);
  }
  console.error(`\n${failures.length} 个透明度修饰符不在 5 的刻度上，Tailwind 不会生成任何 CSS。`);
  process.exit(1);
}

console.log('classnames OK');
