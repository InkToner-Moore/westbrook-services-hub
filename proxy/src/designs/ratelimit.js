// Wrong-PIN limiter: at most MAX wrong PINs per WINDOW per key (client IP).
//
// Never KV: its free tier allows 1,000 writes a day. Counts live in an in-memory map
// (per isolate) and, where the Cache API works (custom-domain routes, not
// *.workers.dev), in the colo cache too. The higher of the two counts wins, so a
// fresh isolate does not reset the count.

export const MAX_WRONG = 5;
export const WINDOW_MS = 10 * 60 * 1000;

export function memoryStore() {
  const map = new Map();
  return {
    async get(key, now) {
      const rec = map.get(key);
      if (!rec || rec.resetAt <= now) return null;
      return rec;
    },
    async set(key, rec) {
      map.set(key, rec);
      if (map.size > 5000) {
        // Drop the oldest entries; a busy isolate must not grow without bound.
        for (const k of map.keys()) {
          map.delete(k);
          if (map.size <= 4000) break;
        }
      }
    },
  };
}

export function cacheStore(cache) {
  const url = (key) => `https://pin-limit.invalid/${encodeURIComponent(key)}`;
  return {
    async get(key, now) {
      try {
        const res = await cache.match(url(key));
        if (!res) return null;
        const rec = await res.json();
        return rec && rec.resetAt > now ? rec : null;
      } catch {
        return null;
      }
    },
    async set(key, rec, now) {
      try {
        const ttl = Math.max(1, Math.ceil((rec.resetAt - now) / 1000));
        await cache.put(
          url(key),
          new Response(JSON.stringify(rec), { headers: { 'Cache-Control': `max-age=${ttl}`, 'Content-Type': 'application/json' } }),
        );
      } catch {
        // The Cache API is a no-op on workers.dev; memory still counts.
      }
    },
  };
}

export function createPinLimiter({ stores, max = MAX_WRONG, windowMs = WINDOW_MS, now = () => Date.now() }) {
  async function current(key) {
    const t = now();
    let best = null;
    for (const s of stores) {
      const rec = await s.get(key, t);
      if (rec && (!best || rec.count > best.count)) best = rec;
    }
    return best;
  }
  return {
    /** { allowed, retryAfter (seconds) } */
    async check(key) {
      const rec = await current(key);
      if (rec && rec.count >= max) return { allowed: false, retryAfter: Math.ceil((rec.resetAt - now()) / 1000) };
      return { allowed: true, retryAfter: 0 };
    },
    /**
     * Take one try before checking the PIN, so parallel guesses cannot all slip in
     * under the limit. Call refund() when the PIN was right.
     */
    async reserve(key) {
      const gate = await this.check(key);
      if (!gate.allowed) return gate;
      const left = await this.fail(key);
      return { allowed: true, retryAfter: 0, left };
    },
    async refund(key) {
      const t = now();
      const rec = await current(key);
      if (!rec || rec.count <= 0) return;
      const next = { count: rec.count - 1, resetAt: rec.resetAt };
      for (const s of stores) await s.set(key, next, t);
    },
    /** Count one wrong PIN. Returns how many tries are left. */
    async fail(key) {
      const t = now();
      const rec = await current(key);
      const next = rec ? { count: rec.count + 1, resetAt: rec.resetAt } : { count: 1, resetAt: t + windowMs };
      for (const s of stores) await s.set(key, next, t);
      return Math.max(0, max - next.count);
    },
  };
}

const sharedMemory = memoryStore();

/** The limiter the worker uses: memory plus the colo cache when available. */
export function defaultPinLimiter() {
  const stores = [sharedMemory];
  if (typeof caches !== 'undefined' && caches.default) stores.push(cacheStore(caches.default));
  return createPinLimiter({ stores });
}

export function clientKey(request) {
  return `ip:${request.headers.get('CF-Connecting-IP') || 'unknown'}`;
}
