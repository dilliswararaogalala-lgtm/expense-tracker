import { ObjectId } from "mongodb";
import { getDB } from "../config/db.ts";

export interface MonthTotals {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  savingsRate: number;
}

export interface CategoryBreakdownItem {
  categoryName: string;
  color: string;
  amount: number;
  transactionCount: number;
  percentage: number;
}

export interface DailyBreakdown {
  date: string;
  income: number;
  expenses: number;
}

export interface MonthlyReport extends MonthTotals {
  month: string;
  expensesByCategory: CategoryBreakdownItem[];
  incomeBySource: { categoryName: string; color: string; amount: number; transactionCount: number }[];
  dailyBreakdown: DailyBreakdown[];
  previousMonth: MonthTotals;
}

export interface CategoryReport {
  categories: (CategoryBreakdownItem & { type: string })[];
  startDate: string;
  endDate: string;
  type: string;
}

const categoryLookup = [
  { $lookup: { from: "categories", localField: "categoryId", foreignField: "_id", as: "cat" } },
  { $addFields: { catName: { $arrayElemAt: ["$cat.name", 0] }, catColor: { $arrayElemAt: ["$cat.color", 0] } } },
  { $unset: "cat" },
];

async function getMonthTotals(userId: ObjectId, start: Date, end: Date): Promise<MonthTotals> {
  const db = getDB();
  const dateFilter = { $gte: start, $lte: end };
  const [inc, exp] = await Promise.all([
    db.collection("income").aggregate([
      { $match: { userId, transactionDate: dateFilter } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]).toArray(),
    db.collection("expenses").aggregate([
      { $match: { userId, transactionDate: dateFilter } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]).toArray(),
  ]);
  const totalIncome = (inc[0]?.total as number) ?? 0;
  const totalExpenses = (exp[0]?.total as number) ?? 0;
  const netBalance = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 1000) / 10 : 0;
  return { totalIncome, totalExpenses, netBalance, savingsRate };
}

export const reportRepository = {
  async getMonthlyReport(userId: string, year: number, month: number): Promise<MonthlyReport> {
    const db = getDB();
    const userObjectId = new ObjectId(userId);
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59, 999);

    const prevDate = new Date(year, month - 2, 1);
    const prevStart = new Date(prevDate.getFullYear(), prevDate.getMonth(), 1);
    const prevEnd = new Date(prevDate.getFullYear(), prevDate.getMonth() + 1, 0, 23, 59, 59, 999);

    const dateFilter = { $gte: start, $lte: end };

    const [totals, prevTotals, expCats, incCats, dailyExp, dailyInc] = await Promise.all([
      getMonthTotals(userObjectId, start, end),
      getMonthTotals(userObjectId, prevStart, prevEnd),
      db.collection("expenses").aggregate([
        { $match: { userId: userObjectId, transactionDate: dateFilter } },
        ...categoryLookup,
        { $group: { _id: "$categoryId", categoryName: { $first: "$catName" }, color: { $first: "$catColor" }, amount: { $sum: "$amount" }, transactionCount: { $sum: 1 } } },
        { $sort: { amount: -1 } },
      ]).toArray(),
      db.collection("income").aggregate([
        { $match: { userId: userObjectId, transactionDate: dateFilter } },
        ...categoryLookup,
        { $group: { _id: "$categoryId", categoryName: { $first: "$catName" }, color: { $first: "$catColor" }, amount: { $sum: "$amount" }, transactionCount: { $sum: 1 } } },
        { $sort: { amount: -1 } },
      ]).toArray(),
      db.collection("expenses").aggregate([
        { $match: { userId: userObjectId, transactionDate: dateFilter } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$transactionDate" } }, total: { $sum: "$amount" } } },
      ]).toArray(),
      db.collection("income").aggregate([
        { $match: { userId: userObjectId, transactionDate: dateFilter } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$transactionDate" } }, total: { $sum: "$amount" } } },
      ]).toArray(),
    ]);

    const expensesTotal = totals.totalExpenses;
    const expensesByCategory: CategoryBreakdownItem[] = expCats.map((r) => ({
      categoryName: (r.categoryName as string) ?? "Unknown",
      color: (r.color as string) ?? "#6b7280",
      amount: r.amount as number,
      transactionCount: r.transactionCount as number,
      percentage: expensesTotal > 0 ? Math.round(((r.amount as number) / expensesTotal) * 1000) / 10 : 0,
    }));

    const incomeBySource = incCats.map((r) => ({
      categoryName: (r.categoryName as string) ?? "Unknown",
      color: (r.color as string) ?? "#22c55e",
      amount: r.amount as number,
      transactionCount: r.transactionCount as number,
    }));

    const dailyMap: Record<string, DailyBreakdown> = {};
    for (const r of dailyExp) {
      const d = r._id as string;
      dailyMap[d] = { date: d, income: 0, expenses: r.total as number };
    }
    for (const r of dailyInc) {
      const d = r._id as string;
      if (!dailyMap[d]) dailyMap[d] = { date: d, income: 0, expenses: 0 };
      dailyMap[d].income = r.total as number;
    }
    const dailyBreakdown = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

    return {
      month: `${year}-${String(month).padStart(2, "0")}`,
      ...totals,
      expensesByCategory,
      incomeBySource,
      dailyBreakdown,
      previousMonth: prevTotals,
    };
  },

  async getCategoryReport(
    userId: string,
    startDate: Date,
    endDate: Date,
    type: "EXPENSE" | "INCOME" | "ALL",
  ): Promise<CategoryReport> {
    const db = getDB();
    const userObjectId = new ObjectId(userId);
    const dateFilter = { $gte: startDate, $lte: endDate };

    const expPipeline = [
      { $match: { userId: userObjectId, transactionDate: dateFilter } },
      ...categoryLookup,
      { $group: { _id: "$categoryId", categoryName: { $first: "$catName" }, color: { $first: "$catColor" }, amount: { $sum: "$amount" }, transactionCount: { $sum: 1 }, type: { $first: "EXPENSE" } } },
    ];
    const incPipeline = [
      { $match: { userId: userObjectId, transactionDate: dateFilter } },
      ...categoryLookup,
      { $group: { _id: "$categoryId", categoryName: { $first: "$catName" }, color: { $first: "$catColor" }, amount: { $sum: "$amount" }, transactionCount: { $sum: 1 }, type: { $first: "INCOME" } } },
    ];

    let rows: Record<string, unknown>[] = [];
    if (type === "EXPENSE" || type === "ALL") {
      rows = [...rows, ...(await db.collection("expenses").aggregate(expPipeline).toArray())];
    }
    if (type === "INCOME" || type === "ALL") {
      rows = [...rows, ...(await db.collection("income").aggregate(incPipeline).toArray())];
    }

    rows.sort((a, b) => (b.amount as number) - (a.amount as number));
    const grandTotal = rows.reduce((s, r) => s + (r.amount as number), 0);

    const categories = rows.map((r) => ({
      categoryName: (r.categoryName as string) ?? "Unknown",
      color: (r.color as string) ?? "#6b7280",
      amount: r.amount as number,
      transactionCount: r.transactionCount as number,
      percentage: grandTotal > 0 ? Math.round(((r.amount as number) / grandTotal) * 1000) / 10 : 0,
      type: r.type as string,
    }));

    return {
      categories,
      startDate: startDate.toISOString().slice(0, 10),
      endDate: endDate.toISOString().slice(0, 10),
      type,
    };
  },

  async getExportData(
    userId: string,
    startDate: Date,
    endDate: Date,
    type: "EXPENSE" | "INCOME" | "ALL",
  ) {
    const db = getDB();
    const userObjectId = new ObjectId(userId);
    const dateFilter = { $gte: startDate, $lte: endDate };

    const expPipeline = [
      { $match: { userId: userObjectId, transactionDate: dateFilter } },
      ...categoryLookup,
      { $addFields: { type: "EXPENSE" } },
      { $sort: { transactionDate: -1 } },
    ];
    const incPipeline = [
      { $match: { userId: userObjectId, transactionDate: dateFilter } },
      ...categoryLookup,
      { $addFields: { type: "INCOME" } },
      { $sort: { transactionDate: -1 } },
    ];

    let rows: Record<string, unknown>[] = [];
    if (type === "EXPENSE" || type === "ALL") {
      rows = [...rows, ...(await db.collection("expenses").aggregate(expPipeline).toArray())];
    }
    if (type === "INCOME" || type === "ALL") {
      rows = [...rows, ...(await db.collection("income").aggregate(incPipeline).toArray())];
    }

    rows.sort((a, b) => {
      const da = new Date(a.transactionDate as Date).getTime();
      const db2 = new Date(b.transactionDate as Date).getTime();
      return db2 - da;
    });

    return rows;
  },
};
