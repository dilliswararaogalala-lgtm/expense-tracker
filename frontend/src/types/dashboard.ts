export interface TopCategory {
  name: string;
  color: string;
  amount: number;
  percentage: number;
}

export interface DailyPoint {
  date: string;
  income: number;
  expenses: number;
}

export interface DashboardSummary {
  month: string;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  savingsRate: number;
  topCategories: TopCategory[];
  dailyBreakdown: DailyPoint[];
}
