import { ObjectId, type Collection } from "mongodb";
import { getDB } from "../config/db.ts";
import type { Category, CategoryType } from "../models/category.ts";

function col(): Collection<Category> {
  return getDB().collection<Category>("categories");
}

export const categoryRepository = {
  async findAllByUserId(userId: string): Promise<Category[]> {
    return col().find({ userId: new ObjectId(userId) }).toArray();
  },

  async findById(id: string, userId: string): Promise<Category | null> {
    return col().findOne({ _id: new ObjectId(id), userId: new ObjectId(userId) });
  },

  async findByNameAndType(
    userId: string,
    name: string,
    type: CategoryType,
  ): Promise<Category | null> {
    return col().findOne({
      userId: new ObjectId(userId),
      name: { $regex: new RegExp(`^${name}$`, "i") },
      type,
    });
  },

  async create(category: Omit<Category, "_id">): Promise<Category> {
    const result = await col().insertOne(category as Category);
    return { ...category, _id: result.insertedId };
  },

  async update(
    id: string,
    userId: string,
    updates: Partial<Pick<Category, "name" | "color" | "icon">>,
  ): Promise<Category | null> {
    return col().findOneAndUpdate(
      { _id: new ObjectId(id), userId: new ObjectId(userId) },
      { $set: { ...updates, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
  },

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await col().deleteOne({
      _id: new ObjectId(id),
      userId: new ObjectId(userId),
    });
    return result.deletedCount > 0;
  },

  async countByUserId(userId: string): Promise<number> {
    return col().countDocuments({ userId: new ObjectId(userId) });
  },

  async insertMany(categories: Omit<Category, "_id">[]): Promise<void> {
    if (categories.length === 0) return;
    await col().insertMany(categories as Category[]);
  },
};
