import type { Context } from "hono";
import { createExpenseSchema, updateExpenseSchema } from "../validation/expenseSchemas.ts";
import { expenseService } from "../services/expenseService.ts";

type AppError = { status: number; message: string };

export const expenseController = {
  async list(c: Context) {
    const userId = c.get("userId");
    const page = Math.max(0, parseInt(c.req.query("page") ?? "0", 10) || 0);
    const size = Math.min(100, Math.max(1, parseInt(c.req.query("size") ?? "20", 10) || 20));

    const result = await expenseService.getExpenses(userId, page, size);
    return c.json({ success: true, data: result });
  },

  async create(c: Context) {
    const userId = c.get("userId");
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ success: false, message: "Invalid JSON body" }, 400);

    const parsed = createExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ success: false, message: parsed.error.issues[0].message }, 400);
    }

    try {
      const expense = await expenseService.createExpense(userId, parsed.data);
      return c.json({ success: true, data: expense }, 201);
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 400 | 500);
    }
  },

  async update(c: Context) {
    const userId = c.get("userId");
    const expenseId = c.req.param("id")!;
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ success: false, message: "Invalid JSON body" }, 400);

    const parsed = updateExpenseSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ success: false, message: parsed.error.issues[0].message }, 400);
    }

    try {
      const expense = await expenseService.updateExpense(userId, expenseId, parsed.data);
      return c.json({ success: true, data: expense });
    } catch (err) {
      const e = err as AppError;
      return c.json(
        { success: false, message: e.message },
        (e.status ?? 500) as 400 | 403 | 404 | 500,
      );
    }
  },

  async remove(c: Context) {
    const userId = c.get("userId");
    const expenseId = c.req.param("id")!;

    try {
      await expenseService.deleteExpense(userId, expenseId);
      return c.json({ success: true, data: null });
    } catch (err) {
      const e = err as AppError;
      return c.json(
        { success: false, message: e.message },
        (e.status ?? 500) as 403 | 404 | 500,
      );
    }
  },
};
