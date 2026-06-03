import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { connectDB } from "./src/config/db.ts";
import { securityHeaders } from "./src/middleware/securityHeadersMiddleware.ts";
import { noSqlGuard } from "./src/middleware/noSqlGuardMiddleware.ts";
import { healthRouter } from "./src/routes/health.ts";
import { authRouter } from "./src/routes/auth.ts";
import { categoriesRouter } from "./src/routes/categories.ts";
import { expensesRouter } from "./src/routes/expenses.ts";
import { incomeRouter } from "./src/routes/income.ts";
import { transactionsRouter } from "./src/routes/transactions.ts";
import { dashboardRouter } from "./src/routes/dashboard.ts";
import { reportsRouter } from "./src/routes/reports.ts";
import { usersRouter } from "./src/routes/users.ts";

await connectDB();

const app = new Hono();

app.use(
  "*",
  cors({
    origin: Deno.env.get("FRONTEND_URL") || "http://localhost:5173",
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use("*", logger());
app.use("*", securityHeaders);
app.use("*", noSqlGuard);

app.route("/api", healthRouter);
app.route("/api/auth", authRouter);
app.route("/api/categories", categoriesRouter);
app.route("/api/expenses", expensesRouter);
app.route("/api/income", incomeRouter);
app.route("/api/transactions", transactionsRouter);
app.route("/api/dashboard", dashboardRouter);
app.route("/api/reports", reportsRouter);
app.route("/api/users", usersRouter);

app.notFound((c) => c.json({ success: false, message: "Not found" }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ success: false, message: "Internal server error" }, 500);
});

const port = parseInt(Deno.env.get("PORT") || "3000");
console.log(`Server running on http://localhost:${port}`);

Deno.serve({ port }, app.fetch);
