import "server-only";

// In-process token bucket (see the Rate Limiter chapter!). One Node process
// serves this app on Hostinger, so local buckets are accurate here; a multi-
// instance deployment would move these counters to Redis.

interface Bucket { tokens: number; last: number }
const buckets = new Map<string, Bucket>();

export interface Limit { capacity: number; perSecond: number }

export const LIMITS = {
  auth: { capacity: 10, perSecond: 10 / 60 }, // 10 burst, 10/min
  answer: { capacity: 30, perSecond: 2 }, // generous for fast players, blocks scripts
  sync: { capacity: 10, perSecond: 0.5 },
  read: { capacity: 60, perSecond: 5 },
  write: { capacity: 30, perSecond: 1 },
} satisfies Record<string, Limit>;

export function take(key: string, limit: Limit, now = Date.now()): { ok: boolean; retryAfter: number } {
  const b = buckets.get(key) ?? { tokens: limit.capacity, last: now };
  b.tokens = Math.min(limit.capacity, b.tokens + ((now - b.last) / 1000) * limit.perSecond);
  b.last = now;
  if (b.tokens < 1) {
    buckets.set(key, b);
    return { ok: false, retryAfter: Math.ceil((1 - b.tokens) / limit.perSecond) };
  }
  b.tokens -= 1;
  buckets.set(key, b);
  if (buckets.size > 50_000) {
    for (const [k, v] of buckets) if (now - v.last > 10 * 60_000) buckets.delete(k);
  }
  return { ok: true, retryAfter: 0 };
}
