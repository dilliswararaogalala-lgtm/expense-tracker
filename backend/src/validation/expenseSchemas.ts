import { z } from "zod";

export const createExpenseSchema = z.object({
  amount: z.number({ required_error: "Amount is required" }).positive("Amount must be positive"),
  categoryId: z.string().min(1, "Category is required"),
  transactionDate: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : new Date())),
  description: z.string().max(500, "Description too long").default(""),
  paymentMethod: z
    .enum(["CASH", "CARD", "BANK_TRANSFER", "OTHER"], {
      message: "Invalid payment method",
    })
    .default("CASH"),
});

export const updateExpenseSchema = z.object({
  amount: z.number().positive("Amount must be positive").optional(),
  categoryId: z.string().min(1).optional(),
  transactionDate: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : undefined)),
  description: z.string().max(500).optional(),
  paymentMethod: z.enum(["CASH", "CARD", "BANK_TRANSFER", "OTHER"]).optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
