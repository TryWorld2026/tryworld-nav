import { test } from 'node:test';
import assert from 'node:assert/strict';

import worker from '../worker/index.mjs';

const MD = `# 大模型免费额度与免费 API：Token 羊毛\n\n- 更新：2026-11-30 09:03（北京时间）\n\n${'x'.repeat(600)}`;

function installMocks(upstream) {
  const originalFetch = globalThis.fetch;
  const originalCaches = globalThis.caches;
  const store = new Map();
  let calls = 0;

  globalThis.caches = {
    default: {
      match: async (req) => {
        const hit = store.get(req.url);
        return hit ? hit.clone() : undefined;
      },
      put: async (req, res) => {
        store.set(req.url, res);
      },
    },
  };
  globalThis.fetch = async () => {
    calls++;
    return upstream();
  };

  return {
    get calls() {
      return calls;
    },
    restore() {
      globalThis.fetch = originalFetch;
      if (originalCaches === undefined) delete globalThis.caches;
      else globalThis.caches = originalCaches;
    },
  };
}

test('Worker：/api/free-tokens.md 转发上游，并在第二次命中边缘缓存', async () => {
  const mocks = installMocks(() => new Response(MD, { status: 200 }));
  try {
    const pending = [];
    const ctx = { waitUntil: (p) => pending.push(p) };

    const first = await worker.fetch(
      new Request('https://nav.tryworld.com.cn/api/free-tokens.md'),
      {},
      ctx,
    );
    assert.equal(first.status, 200);
    assert.match(first.headers.get('content-type') ?? '', /text\/markdown/);
    assert.equal(first.headers.get('access-control-allow-origin'), '*');
    assert.equal(await first.text(), MD);
    await Promise.all(pending);

    const second = await worker.fetch(
      new Request('https://nav.tryworld.com.cn/api/free-tokens.md'),
      {},
      ctx,
    );
    assert.equal(second.status, 200);
    assert.equal(await second.text(), MD);
    assert.equal(mocks.calls, 1, '第二次请求应命中缓存，不再打上游');
  } finally {
    mocks.restore();
  }
});

test('Worker：非 /api 路径交回 Static Assets', async () => {
  const mocks = installMocks(() => new Response('should not be called'));
  try {
    const env = {
      ASSETS: {
        fetch: async (req) => new Response(`asset:${new URL(req.url).pathname}`),
      },
    };
    const res = await worker.fetch(new Request('https://nav.tryworld.com.cn/tools'), env, {});
    assert.equal(res.status, 200);
    assert.equal(await res.text(), 'asset:/tools');
    assert.equal(mocks.calls, 0);
  } finally {
    mocks.restore();
  }
});

test('Worker：上游失败返回 502，不缓存错误', async () => {
  const mocks = installMocks(() => new Response('down', { status: 503 }));
  try {
    const res = await worker.fetch(
      new Request('https://nav.tryworld.com.cn/api/free-tokens.md'),
      {},
      {},
    );
    assert.equal(res.status, 502);
    assert.match(await res.text(), /upstream 503/);
  } finally {
    mocks.restore();
  }
});
