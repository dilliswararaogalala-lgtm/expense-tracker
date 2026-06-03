import { Hono } from "hono";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { expenseController } from "../controllers/expenseController.ts";

export const expensesRouter = new Hono();

expensesRouter.use("*", authMiddleware);
expensesRouter.get("/", expenseController.list);
expensesRouter.post("/", expenseController.create);
expensesRouter.put("/:id", expenseController.update);
expensesRouter.delete("/:id", expenseController.remove);
