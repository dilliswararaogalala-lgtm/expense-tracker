import { Hono } from "hono";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { reportController } from "../controllers/reportController.ts";

export const reportsRouter = new Hono();
reportsRouter.use("*", authMiddleware);
reportsRouter.get("/monthly", reportController.monthly);
reportsRouter.get("/by-category", reportController.byCategory);
reportsRouter.get("/export", reportController.exportCsv);
