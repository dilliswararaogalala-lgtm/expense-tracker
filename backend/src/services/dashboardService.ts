import { dashboardRepository } from "../repositories/dashboardRepository.ts";

export const dashboardService = {
  async getSummary(userId: string, monthParam?: string) {
    const now = new Date();
    let year = now.getFullYear();
    let month = now.getMonth() + 1;

    if (monthParam) {
      const [y, m] = monthParam.split("-").map(Number);
      if (!isNaN(y) && !isNaN(m) && m >= 1 && m <= 12) {
        year = y;
        month = m;
      }
    }

    return dashboardRepository.getSummary(userId, year, month);
  },
};
