import 'server-only';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const WINDOW_MS = 15 * 60 * 1000; // 15 menit
const MAX_FAILED_ATTEMPTS = 5;

const globalRateStore = globalThis as typeof globalThis & {
  __tpqWaliRateLimit?: Map<string, RateLimitEntry>;
};

function getStore(): Map<string, RateLimitEntry> {
  if (!globalRateStore.__tpqWaliRateLimit) {
    globalRateStore.__tpqWaliRateLimit = new Map<string, RateLimitEntry>();
  }
  return globalRateStore.__tpqWaliRateLimit;
}

export function getRateLimitStatus(ip: string): {
  blocked: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const store = getStore();
  const now = Date.now();
  const entry = store.get(ip);
  if (!entry || entry.resetAt <= now) {
    if (entry) store.delete(ip);
    return { blocked: false, remaining: MAX_FAILED_ATTEMPTS, retryAfterSeconds: 0 };
  }
  const blocked = entry.count >= MAX_FAILED_ATTEMPTS;
  return {
    blocked,
    remaining: Math.max(0, MAX_FAILED_ATTEMPTS - entry.count),
    retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

export function recordFailedAttempt(ip: string): {
  blocked: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const store = getStore();
  const now = Date.now();
  const existing = store.get(ip);
  if (!existing || existing.resetAt <= now) {
    store.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return {
      blocked: false,
      remaining: MAX_FAILED_ATTEMPTS - 1,
      retryAfterSeconds: Math.ceil(WINDOW_MS / 1000),
    };
  }
  existing.count += 1;
  store.set(ip, existing);
  const blocked = existing.count >= MAX_FAILED_ATTEMPTS;
  return {
    blocked,
    remaining: Math.max(0, MAX_FAILED_ATTEMPTS - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function clearRateLimit(ip: string): void {
  getStore().delete(ip);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return headers.get('x-real-ip') || '127.0.0.1';
}
