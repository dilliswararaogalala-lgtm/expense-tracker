import { Hono } from "hono";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { incomeController } from "../controllers/incomeController.ts";

export const incomeRouter = new Hono();

incomeRouter.use("*", authMiddleware);
incomeRouter.get("/", incomeController.list);
incomeRouter.post("/", incomeController.create);
incomeRouter.put("/:id", incomeController.update);
incomeRouter.delete("/:id", incomeController.remove);
