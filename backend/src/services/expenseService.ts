import { ObjectId } from "mongodb";
import { expenseRepository } from "../repositories/expenseRepository.ts";
import { categoryRepository } from "../repositories/categoryRepository.ts";
import type { CreateExpenseInput, UpdateExpenseInput } from "../validation/expenseSchemas.ts";

type AppError = { status: number; message: string };
function appError(status: number, message: string): AppError {
  return { status, message };
}

export const expenseService = {
  async getExpenses(userId: string, page: number, size: number) {
    return expenseRepository.findPageByUserId(userId, page, size);
  },

  async createExpense(userId: string, input: CreateExpenseInput) {
    const category = await categoryRepository.findById(input.categoryId, userId);
    if (!category) throw appError(400, "Invalid category");
    if (category.type !== "EXPENSE") throw appError(400, "Category must be of type EXPENSE");

    const now = new Date();
    return expenseRepository.create({
      userId: new ObjectId(userId),
      amount: input.amount,
      categoryId: new ObjectId(input.categoryId),
      transactionDate: input.transactionDate ?? now,
      description: input.description,
      paymentMethod: input.paymentMethod,
      createdAt: now,
      updatedAt: now,
    });
  },

  async updateExpense(userId: string, expenseId: string, input: UpdateExpenseInput) {
    const existing = await expenseRepository.findById(expenseId);
    if (!existing) throw appError(404, "Expense not found");
    if (existing.userId.toString() !== userId) throw appError(403, "Forbidden");

    if (input.categoryId) {
      const category = await categoryRepository.findById(input.categoryId, userId);
      if (!category) throw appError(400, "Invalid category");
      if (category.type !== "EXPENSE") throw appError(400, "Category must be of type EXPENSE");
    }

    const updates: Parameters<typeof expenseRepository.update>[1] = {};
    if (input.amount !== undefined) updates.amount = input.amount;
    if (input.categoryId !== undefined) updates.categoryId = new ObjectId(input.categoryId);
    if (input.transactionDate !== undefined) updates.transactionDate = input.transactionDate;
    if (input.description !== undefined) updates.description = input.description;
    if (input.paymentMethod !== undefined) updates.paymentMethod = input.paymentMethod;

    return expenseRepository.update(expenseId, updates);
  },

  async deleteExpense(userId: string, expenseId: string): Promise<void> {
    const existing = await expenseRepository.findById(expenseId);
    if (!existing) throw appError(404, "Expense not found");
    if (existing.userId.toString() !== userId) throw appError(403, "Forbidden");

    await expenseRepository.delete(expenseId);
  },
};
