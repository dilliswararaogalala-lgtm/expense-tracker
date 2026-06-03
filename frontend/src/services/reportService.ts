import api from "./api";
import type { MonthlyReport, CategoryReport } from "@/types/report";

export const reportService = {
  async getMonthly(month?: string): Promise<MonthlyReport> {
    const params = month ? `?month=${month}` : "";
    const res = await api.get<{ success: boolean; data: MonthlyReport }>(`/reports/monthly${params}`);
    return res.data.data;
  },

  async getByCategory(startDate: string, endDate: string, type: string): Promise<CategoryReport> {
    const res = await api.get<{ success: boolean; data: CategoryReport }>(
      `/reports/by-category?startDate=${startDate}&endDate=${endDate}&type=${type}`,
    );
    return res.data.data;
  },

  getExportUrl(startDate: string, endDate: string, type: string): string {
    const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";
    return `${base}/reports/export?startDate=${startDate}&endDate=${endDate}&type=${type}`;
  },
};
