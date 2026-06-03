import { Hono } from "hono";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { dashboardController } from "../controllers/dashboardController.ts";

export const dashboardRouter = new Hono();
dashboardRouter.use("*", authMiddleware);
dashboardRouter.get("/summary", dashboardController.summary);
