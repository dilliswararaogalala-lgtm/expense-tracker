export interface MonthTotals {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  savingsRate: number;
}

export interface CategoryBreakdownItem {
  categoryName: string;
  color: string;
  amount: number;
  transactionCount: number;
  percentage: number;
  type?: string;
}

export interface MonthlyReport extends MonthTotals {
  month: string;
  expensesByCategory: CategoryBreakdownItem[];
  incomeBySource: { categoryName: string; color: string; amount: number; transactionCount: number }[];
  dailyBreakdown: { date: string; income: number; expenses: number }[];
  previousMonth: MonthTotals;
}

export interface CategoryReport {
  categories: CategoryBreakdownItem[];
  startDate: string;
  endDate: string;
  type: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}
