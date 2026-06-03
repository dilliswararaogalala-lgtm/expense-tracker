import type { Category } from "./category";

export interface Income {
  _id: string;
  userId: string;
  amount: number;
  category: Pick<Category, "_id" | "name" | "color"> | null;
  transactionDate: string;
  description: string;
  source: string;
  createdAt: string;
  updatedAt: string;
}

export interface IncomePage {
  content: Income[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

export interface CreateIncomeRequest {
  amount: number;
  categoryId: string;
  transactionDate: string;
  description: string;
  source: string;
}

export type UpdateIncomeRequest = Partial<CreateIncomeRequest>;
