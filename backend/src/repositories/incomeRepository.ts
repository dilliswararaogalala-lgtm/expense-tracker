import { ObjectId, type Collection } from "mongodb";
import { getDB } from "../config/db.ts";
import type { Income } from "../models/income.ts";

function col(): Collection<Income> {
  return getDB().collection<Income>("income");
}

export interface IncomePage {
  content: IncomeWithCategory[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

export interface IncomeWithCategory extends Omit<Income, "categoryId"> {
  category: { _id: string; name: string; color: string } | null;
}

export const incomeRepository = {
  async findPageByUserId(userId: string, page: number, size: number): Promise<IncomePage> {
    const userObjectId = new ObjectId(userId);
    const skip = page * size;

    const [countResult, rows] = await Promise.all([
      col().countDocuments({ userId: userObjectId }),
      col()
        .aggregate<IncomeWithCategory>([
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

  async findById(id: string): Promise<Income | null> {
    return col().findOne({ _id: new ObjectId(id) });
  },

  async create(income: Omit<Income, "_id">): Promise<Income> {
    const result = await col().insertOne(income as Income);
    return { ...income, _id: result.insertedId };
  },

  async update(
    id: string,
    updates: Partial<Pick<Income, "amount" | "categoryId" | "transactionDate" | "description" | "source">>,
  ): Promise<Income | null> {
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
