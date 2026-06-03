import { Hono } from "hono";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { categoryController } from "../controllers/categoryController.ts";

export const categoriesRouter = new Hono();

categoriesRouter.use("*", authMiddleware);
categoriesRouter.get("/", categoryController.list);
categoriesRouter.post("/", categoryController.create);
categoriesRouter.put("/:id", categoryController.update);
categoriesRouter.delete("/:id", categoryController.delete);
