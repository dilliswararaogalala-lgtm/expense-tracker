import type { Context } from "hono";
import { reportService } from "../services/reportService.ts";

type AppError = { status: number; message: string };

function toCsvRow(fields: string[]): string {
  return fields.map((f) => `"${String(f ?? "").replace(/"/g, '""')}"`).join(",");
}

export const reportController = {
  async monthly(c: Context) {
    const userId = c.get("userId");
    try {
      const data = await reportService.getMonthlyReport(userId, c.req.query("month"));
      return c.json({ success: true, data });
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 400 | 500);
    }
  },

  async byCategory(c: Context) {
    const userId = c.get("userId");
    try {
      const data = await reportService.getCategoryReport(
        userId,
        c.req.query("startDate"),
        c.req.query("endDate"),
        c.req.query("type"),
      );
      return c.json({ success: true, data });
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 400 | 500);
    }
  },

  async exportCsv(c: Context) {
    const userId = c.get("userId");
    try {
      const rows = await reportService.getExportData(
        userId,
        c.req.query("startDate"),
        c.req.query("endDate"),
        c.req.query("type"),
      );

      const headers = ["Date", "Type", "Category", "Description", "Amount", "Payment Method / Source"];
      const csvLines = [
        headers.join(","),
        ...rows.map((r) =>
          toCsvRow([
            new Date(r.transactionDate as Date).toISOString().slice(0, 10),
            r.type as string,
            (r.catName as string) ?? "",
            (r.description as string) ?? "",
            (r.amount as number).toFixed(2),
            (r.paymentMethod as string) ?? (r.source as string) ?? "",
          ])
        ),
      ];

      const today = new Date().toISOString().slice(0, 10);
      c.header("Content-Type", "text/csv");
      c.header("Content-Disposition", `attachment; filename="expense-report-${today}.csv"`);
      return c.text(csvLines.join("\n"));
    } catch (err) {
      const e = err as AppError;
      return c.json({ success: false, message: e.message }, (e.status ?? 500) as 400 | 500);
    }
  },
};
