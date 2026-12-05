import { describe, expect, it } from 'vitest';
import { cacheStore, createPinLimiter, memoryStore } from './ratelimit.js';

const key = 'ip:192.0.2.1';
const start = 1_800_000_000_000;

function fakeCache() {
  const entries = new Map();
  return {
    async match(url) {
      return entries.has(url) ? new Response(entries.get(url)) : undefined;
    },
    async put(url, response) {
      entries.set(url, await response.text());
    },
  };
}

it.each([
  ['memoryStore', memoryStore],
  ['cacheStore', () => cacheStore(fakeCache())],
])('%s allows five failures and resets after ten minutes', async (_name, makeStore) => {
  let now = start;
  const limiter = createPinLimiter({ stores: [makeStore()], now: () => now });

  for (const remaining of [4, 3, 2, 1, 0]) {
    expect(await limiter.check(key)).toEqual({ allowed: true, retryAfter: 0 });
    expect(await limiter.fail(key)).toBe(remaining);
  }

  expect(await limiter.check(key)).toEqual({ allowed: false, retryAfter: 600 });
  now += 600_001;
  expect(await limiter.check(key)).toEqual({ allowed: true, retryAfter: 0 });
  expect(await limiter.fail(key)).toBe(4);
});

it('uses the higher count across stores', async () => {
  const first = memoryStore();
  const second = memoryStore();
  const resetAt = start + 600_000;
  await first.set(key, { count: 1, resetAt });
  await second.set(key, { count: 4, resetAt });
  const limiter = createPinLimiter({ stores: [first, second], max: 4, now: () => start });

  expect(await limiter.check(key)).toEqual({ allowed: false, retryAfter: 600 });
});

it('still counts failures in memory when cache writes throw', async () => {
  const cache = fakeCache();
  cache.put = async () => { throw new Error('cache unavailable'); };
  const limiter = createPinLimiter({ stores: [memoryStore(), cacheStore(cache)], now: () => start });

  await expect(limiter.fail(key)).resolves.toBe(4);
  await expect(limiter.fail(key)).resolves.toBe(3);
});

it('keeps counting after failures from 6000 different keys', async () => {
  const limiter = createPinLimiter({ stores: [memoryStore()], now: () => start });
  for (let i = 0; i < 6000; i++) {
    await limiter.fail(`client-${i}`);
  }

  expect(await limiter.fail('client-5999')).toBe(3);
  expect(await limiter.fail('new-client')).toBe(4);
});

describe('reserve and refund (review fix)', () => {
  it('counts a try before the check and gives it back on success', async () => {
    let t = 0;
    const limiter = createPinLimiter({ stores: [memoryStore()], now: () => t });
    for (let i = 0; i < 5; i++) {
      const g = await limiter.reserve('k');
      expect(g.allowed).toBe(true);
    }
    expect((await limiter.reserve('k')).allowed).toBe(false);
    await limiter.refund('k');
    expect((await limiter.reserve('k')).allowed).toBe(true);
    t += 11 * 60 * 1000;
    expect((await limiter.reserve('k')).allowed).toBe(true);
  });
});
