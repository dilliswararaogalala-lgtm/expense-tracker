import api from "./api";
import type {
  Expense,
  ExpensePage,
  CreateExpenseRequest,
  UpdateExpenseRequest,
} from "@/types/expense";

export const expenseService = {
  async getAll(page = 0, size = 20): Promise<ExpensePage> {
    const res = await api.get<{ success: boolean; data: ExpensePage }>(
      `/expenses?page=${page}&size=${size}`,
    );
    return res.data.data;
  },

  async create(data: CreateExpenseRequest): Promise<Expense> {
    const res = await api.post<{ success: boolean; data: Expense }>("/expenses", data);
    return res.data.data;
  },

  async update(id: string, data: UpdateExpenseRequest): Promise<Expense> {
    const res = await api.put<{ success: boolean; data: Expense }>(`/expenses/${id}`, data);
    return res.data.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/expenses/${id}`);
  },
};
