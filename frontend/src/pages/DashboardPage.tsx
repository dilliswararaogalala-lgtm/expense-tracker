import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, TrendingDown, Scale } from "lucide-react";

export function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="container py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {user?.name}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {[
          {
            title: "Total Income",
            value: "$0.00",
            icon: <TrendingUp className="h-4 w-4 text-green-500" />,
            desc: "This month",
          },
          {
            title: "Total Expenses",
            value: "$0.00",
            icon: <TrendingDown className="h-4 w-4 text-red-500" />,
            desc: "This month",
          },
          {
            title: "Balance",
            value: "$0.00",
            icon: <Scale className="h-4 w-4 text-blue-500" />,
            desc: "Net this month",
          },
          {
            title: "Transactions",
            value: "0",
            icon: <Wallet className="h-4 w-4 text-purple-500" />,
            desc: "This month",
          },
        ].map(({ title, value, icon, desc }) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
              {icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{value}</div>
              <p className="text-xs text-muted-foreground mt-1">{desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm py-8 text-center">
            No transactions yet. Add your first expense or income to get started.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
