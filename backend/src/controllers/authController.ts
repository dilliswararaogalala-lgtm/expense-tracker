import type { Context } from "hono";
import { setCookie, getCookie, deleteCookie } from "hono/cookie";
import { registerSchema, loginSchema } from "../validation/authSchemas.ts";
import { authService } from "../services/authService.ts";

function refreshCookieOpts(rememberMe = false) {
  return {
    httpOnly: true,
    secure: Deno.env.get("NODE_ENV") === "production",
    sameSite: "Lax" as const,
    maxAge: rememberMe ? 30 * 24 * 60 * 60 : 7 * 24 * 60 * 60,
    path: "/",
  };
}

type AppError = { status: number; message: string };

export const authController = {
  async register(c: Context) {
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ success: false, message: "Invalid JSON body" }, 400);

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ success: false, message: parsed.error.issues[0].message }, 400);
    }

    try {
      const { accessToken, refreshToken, user } = await authService.register(parsed.data);
      setCookie(c, "refreshToken", refreshToken, refreshCookieOpts());
      return c.json({ success: true, data: { accessToken, user } }, 201);
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 409 | 500);
    }
  },

  async login(c: Context) {
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ success: false, message: "Invalid JSON body" }, 400);

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ success: false, message: parsed.error.issues[0].message }, 400);
    }

    try {
      const { accessToken, refreshToken, user, rememberMe } = await authService.login(parsed.data);
      setCookie(c, "refreshToken", refreshToken, refreshCookieOpts(rememberMe));
      return c.json({ success: true, data: { accessToken, user } });
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 401 | 500);
    }
  },

  async refresh(c: Context) {
    const refreshToken = getCookie(c, "refreshToken");
    if (!refreshToken) {
      return c.json({ success: false, message: "No refresh token provided" }, 401);
    }

    try {
      const { accessToken, user } = await authService.refresh(refreshToken);
      return c.json({ success: true, data: { accessToken, user } });
    } catch (err) {
      const e = err as AppError;
      deleteCookie(c, "refreshToken");
      return c.json({ success: false, message: e.message }, (e.status ?? 401) as 401 | 500);
    }
  },

  async logout(c: Context) {
    const refreshToken = getCookie(c, "refreshToken");
    if (refreshToken) await authService.logout(refreshToken);
    deleteCookie(c, "refreshToken");
    return c.json({ success: true, data: null });
  },
};
