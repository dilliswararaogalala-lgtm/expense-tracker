import type { ObjectId } from "mongodb";

export type PaymentMethod = "CASH" | "CARD" | "BANK_TRANSFER" | "OTHER";

export interface Expense {
  _id?: ObjectId;
  userId: ObjectId;
  amount: number;
  categoryId: ObjectId;
  transactionDate: Date;
  description: string;
  paymentMethod: PaymentMethod;
  createdAt: Date;
  updatedAt: Date;
}
