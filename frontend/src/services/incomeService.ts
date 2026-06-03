import api from "./api";
import type { Income, IncomePage, CreateIncomeRequest, UpdateIncomeRequest } from "@/types/income";

export const incomeService = {
  async getAll(page = 0, size = 20): Promise<IncomePage> {
    const res = await api.get<{ success: boolean; data: IncomePage }>(
      `/income?page=${page}&size=${size}`,
    );
    return res.data.data;
  },

  async create(data: CreateIncomeRequest): Promise<Income> {
    const res = await api.post<{ success: boolean; data: Income }>("/income", data);
    return res.data.data;
  },

  async update(id: string, data: UpdateIncomeRequest): Promise<Income> {
    const res = await api.put<{ success: boolean; data: Income }>(`/income/${id}`, data);
    return res.data.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/income/${id}`);
  },
};
