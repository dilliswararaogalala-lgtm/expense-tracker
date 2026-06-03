import { Hono } from "hono";
import { authController } from "../controllers/authController.ts";

export const authRouter = new Hono();

authRouter.post("/register", authController.register);
authRouter.post("/login", authController.login);
authRouter.post("/refresh", authController.refresh);
authRouter.post("/logout", authController.logout);
