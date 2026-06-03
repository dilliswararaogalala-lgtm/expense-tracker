import type { Context } from "hono";
import { dashboardService } from "../services/dashboardService.ts";

export const dashboardController = {
  async summary(c: Context) {
    const userId = c.get("userId");
    const month = c.req.query("month");
    const data = await dashboardService.getSummary(userId, month);
    return c.json({ success: true, data });
  },
};
