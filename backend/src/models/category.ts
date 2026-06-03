import type { ObjectId } from "mongodb";

export type CategoryType = "EXPENSE" | "INCOME";

export interface Category {
  _id?: ObjectId;
  userId: ObjectId;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}
