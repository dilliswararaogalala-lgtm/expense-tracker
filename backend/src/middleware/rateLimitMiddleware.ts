import type { MiddlewareHandler } from "hono";

interface WindowEntry {
  count: number;
  windowStart: number;
}

// In-memory store: key → { count, windowStart }
const store = new Map<string, WindowEntry>();

function makeRateLimiter(maxRequests: number, windowMs: number): MiddlewareHandler {
  return async (c, next) => {
    const ip =
      c.req.header("x-forwarded-for")?.split(",")[0].trim() ??
      c.req.header("x-real-ip") ??
      "unknown";

    const now = Date.now();
    const entry = store.get(ip);

    if (!entry || now - entry.windowStart >= windowMs) {
      store.set(ip, { count: 1, windowStart: now });
      return next();
    }

    entry.count += 1;

    if (entry.count > maxRequests) {
      const retryAfter = Math.ceil((entry.windowStart + windowMs - now) / 1000);
      c.header("Retry-After", String(retryAfter));
      return c.json(
        { success: false, message: "Too many requests. Please try again later." },
        429,
      );
    }

    return next();
  };
}

// 5 attempts per 60 seconds for auth endpoints
export const loginRateLimit = makeRateLimiter(5, 60_000);
