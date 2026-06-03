import { reportRepository } from "../repositories/reportRepository.ts";

type AppError = { status: number; message: string };
function appError(status: number, message: string): AppError {
  return { status, message };
}

function parseType(raw?: string): "EXPENSE" | "INCOME" | "ALL" {
  if (raw === "EXPENSE" || raw === "INCOME") return raw;
  return "ALL";
}

export const reportService = {
  async getMonthlyReport(userId: string, monthParam?: string) {
    const now = new Date();
    let year = now.getFullYear();
    let month = now.getMonth() + 1;
    if (monthParam) {
      const [y, m] = monthParam.split("-").map(Number);
      if (!isNaN(y) && !isNaN(m) && m >= 1 && m <= 12) { year = y; month = m; }
    }
    return reportRepository.getMonthlyReport(userId, year, month);
  },

  async getCategoryReport(userId: string, startDateStr?: string, endDateStr?: string, typeStr?: string) {
    if (!startDateStr || !endDateStr) throw appError(400, "startDate and endDate are required");
    const start = new Date(startDateStr);
    const end = new Date(endDateStr);
    end.setHours(23, 59, 59, 999);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) throw appError(400, "Invalid date format");
    if (start > end) throw appError(400, "startDate must be before endDate");
    return reportRepository.getCategoryReport(userId, start, end, parseType(typeStr));
  },

  async getExportData(userId: string, startDateStr?: string, endDateStr?: string, typeStr?: string) {
    if (!startDateStr || !endDateStr) throw appError(400, "startDate and endDate are required");
    const start = new Date(startDateStr);
    const end = new Date(endDateStr);
    end.setHours(23, 59, 59, 999);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) throw appError(400, "Invalid date format");
    return reportRepository.getExportData(userId, start, end, parseType(typeStr));
  },
};
