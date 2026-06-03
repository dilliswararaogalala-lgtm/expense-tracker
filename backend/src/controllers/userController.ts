import type { Context } from "hono";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { userRepository } from "../repositories/userRepository.ts";

type AppError = { status: number; message: string };
function appError(status: number, message: string): AppError {
  return { status, message };
}

const updateProfileSchema = z.object({
  name: z.string().min(1, "Name is required").max(100).optional(),
  email: z.string().email("Invalid email").optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export const userController = {
  async getProfile(c: Context) {
    const userId = c.get("userId");
    const user = await userRepository.findById(userId);
    if (!user) return c.json({ success: false, message: "User not found" }, 404);
    return c.json({
      success: true,
      data: {
        id: user._id!.toString(),
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  },

  async updateProfile(c: Context) {
    const userId = c.get("userId");
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ success: false, message: "Invalid JSON body" }, 400);

    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ success: false, message: parsed.error.issues[0].message }, 400);
    }

    try {
      const updates: { name?: string; email?: string } = {};
      if (parsed.data.name) updates.name = parsed.data.name;
      if (parsed.data.email) {
        const email = parsed.data.email.toLowerCase();
        const existing = await userRepository.findByEmail(email);
        if (existing && existing._id!.toString() !== userId) {
          throw appError(409, "Email already in use");
        }
        updates.email = email;
      }

      const updated = await userRepository.updateProfile(userId, updates);
      if (!updated) return c.json({ success: false, message: "User not found" }, 404);

      return c.json({
        success: true,
        data: { id: updated._id!.toString(), name: updated.name, email: updated.email },
      });
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 409 | 500);
    }
  },

  async changePassword(c: Context) {
    const userId = c.get("userId");
    const body = await c.req.json().catch(() => null);
    if (!body) return c.json({ success: false, message: "Invalid JSON body" }, 400);

    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ success: false, message: parsed.error.issues[0].message }, 400);
    }

    const user = await userRepository.findById(userId);
    if (!user) return c.json({ success: false, message: "User not found" }, 404);

    const valid = await bcrypt.compare(parsed.data.currentPassword, user.password);
    if (!valid) return c.json({ success: false, message: "Current password is incorrect" }, 400);

    const hashed = await bcrypt.hash(parsed.data.newPassword, 12);
    await userRepository.updatePassword(userId, hashed);

    return c.json({ success: true, data: null });
  },
};
