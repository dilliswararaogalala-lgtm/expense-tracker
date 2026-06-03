import type { Context } from "hono";
import { createCategorySchema, updateCategorySchema } from "../validation/categorySchemas.ts";
import { categoryService } from "../services/categoryService.ts";

type AppError = { status: number; message: string };

export const categoryController = {
  async list(c: Context) {
    const userId = c.get("userId");
    const categories = await categoryService.getCategories(userId);
    return c.json({ success: true, data: categories });
  },

  async create(c: Context) {
    const userId = c.get("userId");
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ success: false, message: "Invalid JSON body" }, 400);

    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ success: false, message: parsed.error.issues[0].message }, 400);
    }

    try {
      const category = await categoryService.createCategory(userId, parsed.data);
      return c.json({ success: true, data: category }, 201);
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 409 | 500);
    }
  },

  async update(c: Context) {
    const userId = c.get("userId");
    const categoryId = c.req.param("id")!;
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ success: false, message: "Invalid JSON body" }, 400);

    const parsed = updateCategorySchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ success: false, message: parsed.error.issues[0].message }, 400);
    }

    try {
      const category = await categoryService.updateCategory(userId, categoryId, parsed.data);
      return c.json({ success: true, data: category });
    } catch (err) {
      const e = err as AppError;
      return c.json(
        { success: false, message: e.message },
        (e.status ?? 500) as 404 | 409 | 500,
      );
    }
  },

  async delete(c: Context) {
    const userId = c.get("userId");
    const categoryId = c.req.param("id")!;

    try {
      await categoryService.deleteCategory(userId, categoryId);
      return c.json({ success: true, data: null });
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 404 | 500);
    }
  },
};
