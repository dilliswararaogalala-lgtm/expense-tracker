import api from "./api";
import type { DashboardSummary } from "@/types/dashboard";

export const dashboardService = {
  async getSummary(month?: string): Promise<DashboardSummary> {
    const params = month ? `?month=${month}` : "";
    const res = await api.get<{ success: boolean; data: DashboardSummary }>(`/dashboard/summary${params}`);
    return res.data.data;
  },
};
