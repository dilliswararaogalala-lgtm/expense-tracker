import type { Category } from "./category";

export type PaymentMethod = "CASH" | "CARD" | "BANK_TRANSFER" | "OTHER";

export interface Expense {
  _id: string;
  userId: string;
  amount: number;
  category: Pick<Category, "_id" | "name" | "color"> | null;
  transactionDate: string;
  description: string;
  paymentMethod: PaymentMethod;
  createdAt: string;
  updatedAt: string;
}

export interface ExpensePage {
  content: Expense[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

export interface CreateExpenseRequest {
  amount: number;
  categoryId: string;
  transactionDate: string;
  description: string;
  paymentMethod: PaymentMethod;
}

export type UpdateExpenseRequest = Partial<CreateExpenseRequest>;
