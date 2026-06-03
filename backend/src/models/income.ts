import type { ObjectId } from "mongodb";

export interface Income {
  _id?: ObjectId;
  userId: ObjectId;
  amount: number;
  categoryId: ObjectId;
  transactionDate: Date;
  description: string;
  source: string;
  createdAt: Date;
  updatedAt: Date;
}
