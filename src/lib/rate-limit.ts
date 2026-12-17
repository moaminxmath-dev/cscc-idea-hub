/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
// ============================================================================
// Rate Limiter - In-memory store (single-instance only)
// ============================================================================

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

function createRateLimiter(options: RateLimitOptions) {
  const store = new Map<string, RateLimitEntry>();
  const { limit, windowMs } = options;

  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt < now) store.delete(key);
    }
  }, windowMs);

  if (typeof cleanupInterval.unref === 'function') {
    cleanupInterval.unref();
  }

  return {
    check(key: string): RateLimitResult {
      const now = Date.now();
      const entry = store.get(key);

      if (!entry || entry.resetAt < now) {
        const newEntry: RateLimitEntry = {
          count: 1,
          resetAt: now + windowMs,
        };
        store.set(key, newEntry);
        return { allowed: true, remaining: limit - 1, resetAt: newEntry.resetAt };
      }

      if (entry.count >= limit) {
        return { allowed: false, remaining: 0, resetAt: entry.resetAt };
      }

      entry.count++;
      return { allowed: true, remaining: limit - entry.count, resetAt: entry.resetAt };
    },

    reset() {
      store.clear();
    },
  };
}

export function checkRateLimit(key: string, _limit: number, _windowMs: number): { success: boolean; remaining: number; resetAt: number } {
  const result = defaultLimiter.check(key);
  return { success: result.allowed, remaining: result.remaining, resetAt: result.resetAt };
}

const defaultLimiter = createRateLimiter({
  limit: 10,
  windowMs: 60_000,
});

export const invitationValidateLimiter = createRateLimiter({
  limit: 20,
  windowMs: 60_000,
});

export const invitationRedeemLimiter = createRateLimiter({
  limit: 5,
  windowMs: 60_000,
});

export function getClientIp(headersObj: any): string {
  try {
    if (!headersObj) return 'unknown';
    // If it's a promise, handle or fallback gracefully
    const h = typeof headersObj.get === 'function' ? headersObj : ('headers' in headersObj ? headersObj.headers : null);
    if (!h || typeof h.get !== 'function') return 'unknown';

    const forwarded = h.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim();

    const realIp = h.get('x-real-ip');
    if (realIp) return realIp;

    return 'unknown';
  } catch {
    return 'unknown';
  }
}
