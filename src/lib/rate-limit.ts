/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
// ============================================================================
// Rate Limiter - In-memory store (single-instance only)
// ============================================================================
// NOTE: This implementation uses an in-memory Map and works correctly
// only on a single instance. In a multi-instance deployment (e.g., Docker
// Swarm, Kubernetes, Vercel Edge Functions), requests may hit different
// instances and bypass the limit. For production multi-instance deployments,
// replace with a Redis-backed or external rate limiter.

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
  // Simple on-the-fly limiter or use default limiter cache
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

export function getClientIp(headersObj: Headers | Request): string {
  const headers = 'headers' in headersObj ? headersObj.headers : headersObj;
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();

  const realIp = headers.get('x-real-ip');
  if (realIp) return realIp;

  return 'unknown';
}

