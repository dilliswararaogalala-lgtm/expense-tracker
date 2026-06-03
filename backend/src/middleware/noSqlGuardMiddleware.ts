import type { MiddlewareHandler } from "hono";

// Recursively check if any object key starts with '$'
function containsOperator(value: unknown): boolean {
  if (value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some(containsOperator);
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (key.startsWith("$")) return true;
    if (containsOperator((value as Record<string, unknown>)[key])) return true;
  }
  return false;
}

export const noSqlGuard: MiddlewareHandler = async (c, next) => {
  const contentType = c.req.header("content-type") ?? "";
  if (contentType.includes("application/json")) {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      return next();
    }
    if (containsOperator(body)) {
      return c.json({ success: false, message: "Invalid request" }, 400);
    }
    // Re-attach the parsed body so downstream handlers can still read it
    // Hono caches the body after first read — no further action needed
  }
  return next();
};
