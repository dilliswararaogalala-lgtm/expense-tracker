import type { Context, Next } from "hono";
import { jwtVerify } from "jose";

export async function authMiddleware(c: Context, next: Next): Promise<Response | void> {
  const authHeader = c.req.header("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ success: false, message: "Unauthorized" }, 401);
  }

  const token = authHeader.slice(7);
  try {
    const secret = new TextEncoder().encode(
      Deno.env.get("JWT_SECRET") ?? "dev-access-secret-min-32-chars-long!",
    );
    const { payload } = await jwtVerify(token, secret);
    c.set("userId", payload.sub as string);
    c.set("userName", (payload as Record<string, unknown>).name as string);
    c.set("userEmail", (payload as Record<string, unknown>).email as string);
    await next();
  } catch {
    return c.json({ success: false, message: "Invalid or expired token" }, 401);
  }
}
