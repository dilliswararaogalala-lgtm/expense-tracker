import { ObjectId } from "mongodb";
import { getDB } from "../config/db.ts";

export interface TopCategory {
  name: string;
  color: string;
  amount: number;
  percentage: number;
}

export interface DailyPoint {
  date: string;
  income: number;
  expenses: number;
}

export interface DashboardSummary {
  month: string;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  savingsRate: number;
  topCategories: TopCategory[];
  dailyBreakdown: DailyPoint[];
}

export const dashboardRepository = {
  async getSummary(userId: string, year: number, month: number): Promise<DashboardSummary> {
    const db = getDB();
    const userObjectId = new ObjectId(userId);

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);
    const dateFilter = { $gte: start, $lte: end };

    const categoryLookup = [
      { $lookup: { from: "categories", localField: "categoryId", foreignField: "_id", as: "cat" } },
      { $addFields: { catName: { $arrayElemAt: ["$cat.name", 0] }, catColor: { $arrayElemAt: ["$cat.color", 0] } } },
      { $unset: "cat" },
    ];

    const [incomeTotal, expensesByCategory, dailyExpenses, dailyIncome] = await Promise.all([
      // Total income for month
      db.collection("income").aggregate([
        { $match: { userId: userObjectId, transactionDate: dateFilter } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]).toArray(),

      // Expenses grouped by category
      db.collection("expenses").aggregate([
        { $match: { userId: userObjectId, transactionDate: dateFilter } },
        ...categoryLookup,
        { $group: { _id: "$categoryId", name: { $first: "$catName" }, color: { $first: "$catColor" }, amount: { $sum: "$amount" } } },
        { $sort: { amount: -1 } },
        { $limit: 5 },
      ]).toArray(),

      // Daily expenses
      db.collection("expenses").aggregate([
        { $match: { userId: userObjectId, transactionDate: dateFilter } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$transactionDate" } },
            total: { $sum: "$amount" },
          },
        },
      ]).toArray(),

      // Daily income
      db.collection("income").aggregate([
        { $match: { userId: userObjectId, transactionDate: dateFilter } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$transactionDate" } },
            total: { $sum: "$amount" },
          },
        },
      ]).toArray(),
    ]);

    const totalIncome = (incomeTotal[0]?.total as number) ?? 0;
    const totalExpenses = expensesByCategory.reduce((s, r) => s + (r.amount as number), 0);

    // Build daily breakdown map
    const dailyMap: Record<string, { income: number; expenses: number }> = {};
    for (const r of dailyExpenses) {
      const d = r._id as string;
      dailyMap[d] = { income: 0, expenses: r.total as number };
    }
    for (const r of dailyIncome) {
      const d = r._id as string;
      if (!dailyMap[d]) dailyMap[d] = { income: 0, expenses: 0 };
      dailyMap[d].income = r.total as number;
    }
    const dailyBreakdown: DailyPoint[] = Object.entries(dailyMap)
      .map(([date, v]) => ({ date, ...v }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const topCategories: TopCategory[] = expensesByCategory.map((r) => ({
      name: (r.name as string) ?? "Unknown",
      color: (r.color as string) ?? "#6b7280",
      amount: r.amount as number,
      percentage: totalExpenses > 0 ? Math.round(((r.amount as number) / totalExpenses) * 1000) / 10 : 0,
    }));

    const savingsRate = totalIncome > 0
      ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 1000) / 10
      : 0;

    const monthStr = `${year}-${String(month).padStart(2, "0")}`;

    return {
      month: monthStr,
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
      savingsRate,
      topCategories,
      dailyBreakdown,
    };
  },
};
