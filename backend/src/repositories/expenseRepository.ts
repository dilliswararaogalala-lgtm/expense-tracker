import { ObjectId, type Collection } from "mongodb";
import { getDB } from "../config/db.ts";
import type { Expense } from "../models/expense.ts";

function col(): Collection<Expense> {
  return getDB().collection<Expense>("expenses");
}

export interface ExpensePage {
  content: ExpenseWithCategory[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

export interface ExpenseWithCategory extends Omit<Expense, "categoryId"> {
  category: { _id: string; name: string; color: string } | null;
}

export const expenseRepository = {
  async findPageByUserId(
    userId: string,
    page: number,
    size: number,
  ): Promise<ExpensePage> {
    const userObjectId = new ObjectId(userId);
    const skip = page * size;

    const [countResult, rows] = await Promise.all([
      col().countDocuments({ userId: userObjectId }),
      col()
        .aggregate<ExpenseWithCategory>([
          { $match: { userId: userObjectId } },
          { $sort: { transactionDate: -1 } },
          { $skip: skip },
          { $limit: size },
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
        ])
        .toArray(),
    ]);

    return {
      content: rows,
      totalElements: countResult,
      totalPages: Math.ceil(countResult / size),
      currentPage: page,
      pageSize: size,
    };
  },

  async findById(id: string): Promise<Expense | null> {
    return col().findOne({ _id: new ObjectId(id) });
  },

  async create(expense: Omit<Expense, "_id">): Promise<Expense> {
    const result = await col().insertOne(expense as Expense);
    return { ...expense, _id: result.insertedId };
  },

  async update(
    id: string,
    updates: Partial<
      Pick<Expense, "amount" | "categoryId" | "transactionDate" | "description" | "paymentMethod">
    >,
  ): Promise<Expense | null> {
    return col().findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { ...updates, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
  },

  async delete(id: string): Promise<boolean> {
    const result = await col().deleteOne({ _id: new ObjectId(id) });
    return result.deletedCount > 0;
  },
};
