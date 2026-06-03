import { Hono } from "hono";
import { authMiddleware } from "../middleware/authMiddleware.ts";
import { userController } from "../controllers/userController.ts";

export const usersRouter = new Hono();
usersRouter.use("*", authMiddleware);
usersRouter.get("/profile", userController.getProfile);
usersRouter.put("/profile", userController.updateProfile);
usersRouter.put("/password", userController.changePassword);
