import { Hono } from "hono";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { transactionController } from "../controllers/transactionController.ts";

export const transactionsRouter = new Hono();

transactionsRouter.use("*", authMiddleware);
transactionsRouter.get("/", transactionController.list);
