import api from "./api";
import type { TransactionPage, TransactionFilters } from "@/types/transaction";

export const transactionService = {
  async getAll(filters: TransactionFilters = {}): Promise<TransactionPage> {
    const params = new URLSearchParams();
    params.set("page", String(filters.page ?? 0));
    params.set("size", "20");
    if (filters.type) params.set("type", filters.type);
    if (filters.startDate) params.set("startDate", filters.startDate);
    if (filters.endDate) params.set("endDate", filters.endDate);
    if (filters.categoryId) params.set("categoryId", filters.categoryId);
    if (filters.search) params.set("search", filters.search);

    const res = await api.get<{ success: boolean; data: TransactionPage }>(
      `/transactions?${params.toString()}`,
    );
    return res.data.data;
  },
};
