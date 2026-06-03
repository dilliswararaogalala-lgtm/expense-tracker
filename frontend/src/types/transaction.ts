import type { Category } from "./category";

export type TransactionType = "EXPENSE" | "INCOME";

export interface Transaction {
  _id: string;
  type: TransactionType;
  amount: number;
  category: Pick<Category, "_id" | "name" | "color"> | null;
  transactionDate: string;
  description: string;
  source?: string;
  paymentMethod?: string;
}

export interface TransactionSummary {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
}

export interface TransactionPage {
  content: Transaction[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  summary: TransactionSummary;
}

export interface TransactionFilters {
  type?: TransactionType | "";
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  search?: string;
  page?: number;
}
