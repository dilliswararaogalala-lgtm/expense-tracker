import { z } from "zod";

export const createIncomeSchema = z.object({
  amount: z.number({ required_error: "Amount is required" }).positive("Amount must be positive"),
  categoryId: z.string().min(1, "Category is required"),
  transactionDate: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : new Date())),
  description: z.string().max(500, "Description too long").default(""),
  source: z.string().max(200, "Source too long").default(""),
});

export const updateIncomeSchema = z.object({
  amount: z.number().positive("Amount must be positive").optional(),
  categoryId: z.string().min(1).optional(),
  transactionDate: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : undefined)),
  description: z.string().max(500).optional(),
  source: z.string().max(200).optional(),
});

export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;
export type UpdateIncomeInput = z.infer<typeof updateIncomeSchema>;
