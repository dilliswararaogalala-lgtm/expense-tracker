import { transactionRepository, type TransactionFilters } from "../repositories/transactionRepository.ts";

type AppError = { status: number; message: string };
function appError(status: number, message: string): AppError {
  return { status, message };
}

export const transactionService = {
  async getTransactions(
    userId: string,
    page: number,
    size: number,
    rawFilters: {
      type?: string;
      startDate?: string;
      endDate?: string;
      categoryId?: string;
      search?: string;
    },
  ) {
    if (rawFilters.search && rawFilters.search.trim().length < 2) {
      throw appError(400, "Search term must be at least 2 characters");
    }

    const filters: TransactionFilters = {};

    if (rawFilters.type === "EXPENSE" || rawFilters.type === "INCOME") {
      filters.type = rawFilters.type;
    }
    if (rawFilters.startDate) {
      const d = new Date(rawFilters.startDate);
      if (!isNaN(d.getTime())) filters.startDate = d;
    }
    if (rawFilters.endDate) {
      const d = new Date(rawFilters.endDate);
      if (!isNaN(d.getTime())) {
        d.setHours(23, 59, 59, 999);
        filters.endDate = d;
      }
    }
    if (rawFilters.categoryId) filters.categoryId = rawFilters.categoryId;
    if (rawFilters.search?.trim()) filters.search = rawFilters.search.trim();

    return transactionRepository.findPage(userId, page, size, filters);
  },
};
