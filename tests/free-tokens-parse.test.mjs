import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseFreeTokens } from '../src/lib/free-tokens-parse.ts';

const FIXTURE = `# 大模型免费额度与免费 API：Token 羊毛

- 更新：2026-11-30 09:03（北京时间）

## 每天都能领（2 个）

### 长亭 MonkeyCode 每日签到领 100 积分

- 提供方：长亭 MonkeyCode
- 能领多少：≈¥0.5（每天 · 100 积分）
- 怎么领：在 MonkeyCode 网页打开钱包，手动签到领取。
- 能用在：MonkeyCode 内按积分计费的模型。
- 门槛：限产品内使用、需手动签到
- 有效期：奖励积分长期有效
- 核实：2026-11-28 22:04（北京时间）；官方页面
- 去领：https://example.com/monkeycode

### 海绵音乐每天登录领 100 积分

- 提供方：海绵音乐
- 能领多少：100 积分（每天）
- 怎么领：登录自动发放。
- 核实：2026-11-28 22:02（北京时间）
- 去领：https://example.com/music

## 其他福利（1 个）

### 某提供方限时福利

- 提供方：某提供方
- 能领多少：¥10
- 怎么领：注册领取。
- 截止：2026-12-31 23:59
- 核实：2026-11-27

## 回答提示（1 个）

- 这不是羊毛，应该被跳过。
`;

test('parseFreeTokens：来源、更新时间、分组与字段', () => {
  const data = parseFreeTokens(FIXTURE);

  assert.equal(data.source, 'AIHOT');
  assert.equal(data.sourceUrl, 'https://aihot.news/free-tokens');
  assert.equal(data.sourceMd, 'https://aihot.news/free-tokens.md');
  assert.equal(data.updatedAt, '2026-11-30 09:03');
  assert.equal(data.total, 3);

  assert.deepEqual(
    data.groups.map((g) => [g.key, g.items.length]),
    [
      ['daily', 2],
      ['other', 1],
    ],
  );

  const first = data.groups[0].items[0];
  assert.equal(first.provider, '长亭 MonkeyCode');
  assert.equal(first.deadline, null);
  assert.equal(first.verifiedAt, '2026-11-28 22:04');
  assert.equal(first.url, 'https://example.com/monkeycode');

  const limited = data.groups[1].items[0];
  assert.equal(limited.deadline, '2026-12-31 23:59');
  assert.equal(limited.verifiedAt, '2026-11-27');
  assert.equal(limited.url, null);
});

test('parseFreeTokens：兼容半角括号，空 Markdown 不抛错', () => {
  const ascii = parseFreeTokens('## 每月都能领(1 个)\n\n### 测试\n\n- 提供方：测试方\n');
  assert.equal(ascii.groups[0].key, 'monthly');
  assert.equal(ascii.total, 1);

  const empty = parseFreeTokens('');
  assert.equal(empty.updatedAt, null);
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.groups, []);
});
