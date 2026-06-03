import type { Context } from "hono";
import { transactionService } from "../services/transactionService.ts";

type AppError = { status: number; message: string };

export const transactionController = {
  async list(c: Context) {
    const userId = c.get("userId");
    const page = Math.max(0, parseInt(c.req.query("page") ?? "0", 10) || 0);
    const size = Math.min(100, Math.max(1, parseInt(c.req.query("size") ?? "20", 10) || 20));

    try {
      const result = await transactionService.getTransactions(userId, page, size, {
        type: c.req.query("type"),
        startDate: c.req.query("startDate"),
        endDate: c.req.query("endDate"),
        categoryId: c.req.query("categoryId"),
        search: c.req.query("search"),
      });
      return c.json({ success: true, data: result });
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 400 | 500);
    }
  },
};
