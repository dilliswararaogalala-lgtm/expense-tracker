import { ObjectId } from "mongodb";
import { incomeRepository } from "../repositories/incomeRepository.ts";
import { categoryRepository } from "../repositories/categoryRepository.ts";
import type { CreateIncomeInput, UpdateIncomeInput } from "../validation/incomeSchemas.ts";

type AppError = { status: number; message: string };
function appError(status: number, message: string): AppError {
  return { status, message };
}

export const incomeService = {
  async getIncome(userId: string, page: number, size: number) {
    return incomeRepository.findPageByUserId(userId, page, size);
  },

  async createIncome(userId: string, input: CreateIncomeInput) {
    const category = await categoryRepository.findById(input.categoryId, userId);
    if (!category) throw appError(400, "Invalid category");
    if (category.type !== "INCOME") throw appError(400, "Category must be of type INCOME");

    const now = new Date();
    return incomeRepository.create({
      userId: new ObjectId(userId),
      amount: input.amount,
      categoryId: new ObjectId(input.categoryId),
      transactionDate: input.transactionDate ?? now,
      description: input.description,
      source: input.source,
      createdAt: now,
      updatedAt: now,
    });
  },

  async updateIncome(userId: string, incomeId: string, input: UpdateIncomeInput) {
    const existing = await incomeRepository.findById(incomeId);
    if (!existing) throw appError(404, "Income record not found");
    if (existing.userId.toString() !== userId) throw appError(403, "Forbidden");

    if (input.categoryId) {
      const category = await categoryRepository.findById(input.categoryId, userId);
      if (!category) throw appError(400, "Invalid category");
      if (category.type !== "INCOME") throw appError(400, "Category must be of type INCOME");
    }

    const updates: Parameters<typeof incomeRepository.update>[1] = {};
    if (input.amount !== undefined) updates.amount = input.amount;
    if (input.categoryId !== undefined) updates.categoryId = new ObjectId(input.categoryId);
    if (input.transactionDate !== undefined) updates.transactionDate = input.transactionDate;
    if (input.description !== undefined) updates.description = input.description;
    if (input.source !== undefined) updates.source = input.source;

    return incomeRepository.update(incomeId, updates);
  },

  async deleteIncome(userId: string, incomeId: string): Promise<void> {
    const existing = await incomeRepository.findById(incomeId);
    if (!existing) throw appError(404, "Income record not found");
    if (existing.userId.toString() !== userId) throw appError(403, "Forbidden");
    await incomeRepository.delete(incomeId);
  },
};
