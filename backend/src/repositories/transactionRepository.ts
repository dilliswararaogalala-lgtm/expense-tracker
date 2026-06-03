import { ObjectId } from "mongodb";
import { getDB } from "../config/db.ts";

export interface TransactionItem {
  _id: string;
  type: "EXPENSE" | "INCOME";
  amount: number;
  category: { _id: string; name: string; color: string } | null;
  transactionDate: Date;
  description: string;
  source?: string;
  paymentMethod?: string;
}

export interface TransactionPage {
  content: TransactionItem[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  summary: { totalIncome: number; totalExpenses: number; netBalance: number };
}

export interface TransactionFilters {
  type?: "EXPENSE" | "INCOME";
  startDate?: Date;
  endDate?: Date;
  categoryId?: string;
  search?: string;
}

type PipelineStage = Record<string, unknown>;

export const transactionRepository = {
  async findPage(
    userId: string,
    page: number,
    size: number,
    filters: TransactionFilters,
  ): Promise<TransactionPage> {
    const db = getDB();
    const userObjectId = new ObjectId(userId);

    // Build per-collection match conditions
    const dateFilter: Record<string, unknown> = {};
    if (filters.startDate) dateFilter["$gte"] = filters.startDate;
    if (filters.endDate) dateFilter["$lte"] = filters.endDate;

    const expenseMatch: Record<string, unknown> = { userId: userObjectId };
    const incomeMatch: Record<string, unknown> = { userId: userObjectId };
    if (Object.keys(dateFilter).length) {
      expenseMatch.transactionDate = dateFilter;
      incomeMatch.transactionDate = dateFilter;
    }
    if (filters.categoryId) {
      const catId = new ObjectId(filters.categoryId);
      expenseMatch.categoryId = catId;
      incomeMatch.categoryId = catId;
    }
    if (filters.search) {
      const regex = { $regex: filters.search, $options: "i" };
      expenseMatch.description = regex;
      incomeMatch.description = regex;
    }

    const categoryLookup: PipelineStage[] = [
      {
        $lookup: {
          from: "categories",
          localField: "categoryId",
          foreignField: "_id",
          as: "categoryArr",
        },
      },
      {
        $addFields: {
          category: {
            $cond: {
              if: { $gt: [{ $size: "$categoryArr" }, 0] },
              then: {
                _id: { $toString: { $arrayElemAt: ["$categoryArr._id", 0] } },
                name: { $arrayElemAt: ["$categoryArr.name", 0] },
                color: { $arrayElemAt: ["$categoryArr.color", 0] },
              },
              else: null,
            },
          },
        },
      },
      { $unset: "categoryArr" },
    ];

    const expensePipeline: PipelineStage[] = [
      { $match: expenseMatch },
      { $addFields: { type: "EXPENSE" } },
      ...categoryLookup,
    ];

    const incomePipeline: PipelineStage[] = [
      { $match: incomeMatch },
      { $addFields: { type: "INCOME" } },
      ...categoryLookup,
    ];

    // Choose starting collection and pipeline based on type filter
    let startColl: string;
    let pipeline: PipelineStage[];

    if (filters.type === "EXPENSE") {
      startColl = "expenses";
      pipeline = expensePipeline;
    } else if (filters.type === "INCOME") {
      startColl = "income";
      pipeline = incomePipeline;
    } else {
      // Both: start from expenses, union income
      startColl = "expenses";
      pipeline = [
        ...expensePipeline,
        { $unionWith: { coll: "income", pipeline: incomePipeline } },
      ];
    }

    const [summaryRows, facetResult] = await Promise.all([
      db.collection(startColl).aggregate([
        ...pipeline,
        { $group: { _id: "$type", total: { $sum: "$amount" } } },
      ]).toArray(),
      db.collection(startColl).aggregate([
        ...pipeline,
        { $sort: { transactionDate: -1 } },
        {
          $facet: {
            total: [{ $count: "n" }],
            rows: [{ $skip: page * size }, { $limit: size }],
          },
        },
      ]).toArray(),
    ]);

    const totalIncome = (summaryRows.find((r) => r._id === "INCOME")?.total as number) ?? 0;
    const totalExpenses = (summaryRows.find((r) => r._id === "EXPENSE")?.total as number) ?? 0;

    const facet = facetResult[0] ?? { total: [], rows: [] };
    const totalElements = (facet.total as { n: number }[])[0]?.n ?? 0;
    const rows = (facet.rows as TransactionItem[]).map((r) => ({
      ...r,
      _id: r._id.toString(),
    }));

    return {
      content: rows,
      totalElements,
      totalPages: Math.ceil(totalElements / size),
      currentPage: page,
      pageSize: size,
      summary: { totalIncome, totalExpenses, netBalance: totalIncome - totalExpenses },
    };
  },
};
