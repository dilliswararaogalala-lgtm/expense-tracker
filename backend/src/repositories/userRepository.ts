import { ObjectId, type Collection } from "mongodb";
import { getDB } from "../config/db.ts";
import type { User } from "../models/user.ts";

function col(): Collection<User> {
  return getDB().collection<User>("users");
}

export const userRepository = {
  async findByEmail(email: string): Promise<User | null> {
    return col().findOne({ email: email.toLowerCase() });
  },

  async findById(id: string): Promise<User | null> {
    return col().findOne({ _id: new ObjectId(id) });
  },

  async create(user: Omit<User, "_id">): Promise<User> {
    const result = await col().insertOne(user as User);
    return { ...user, _id: result.insertedId };
  },

  async addRefreshTokenHash(userId: string, hash: string): Promise<void> {
    await col().updateOne(
      { _id: new ObjectId(userId) },
      { $push: { refreshTokenHashes: hash }, $set: { updatedAt: new Date() } },
    );
  },

  async removeRefreshTokenHash(userId: string, hash: string): Promise<void> {
    await col().updateOne(
      { _id: new ObjectId(userId) },
      { $pull: { refreshTokenHashes: hash }, $set: { updatedAt: new Date() } },
    );
  },

  async hasRefreshTokenHash(userId: string, hash: string): Promise<boolean> {
    const doc = await col().findOne({
      _id: new ObjectId(userId),
      refreshTokenHashes: hash,
    });
    return doc !== null;
  },

  async updateProfile(userId: string, updates: { name?: string; email?: string }): Promise<User | null> {
    return col().findOneAndUpdate(
      { _id: new ObjectId(userId) },
      { $set: { ...updates, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
  },

  async updatePassword(userId: string, hashedPassword: string): Promise<void> {
    await col().updateOne(
      { _id: new ObjectId(userId) },
      { $set: { password: hashedPassword, updatedAt: new Date() } },
    );
  },
};
