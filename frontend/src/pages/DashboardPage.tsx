import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Scale, Percent } from "lucide-react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { dashboardService } from "@/services/dashboardService";
import type { DashboardSummary } from "@/types/dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function fmt(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

function monthLabel(m: string) {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function prevMonth(m: string) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 2);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function nextMonth(m: string) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function currentMonth() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`;
}

function SkeletonCard() {
  return (
    <Card>
      <CardHeader className="pb-2"><div className="h-4 w-24 rounded bg-muted animate-pulse" /></CardHeader>
      <CardContent><div className="h-8 w-32 rounded bg-muted animate-pulse" /></CardContent>
    </Card>
  );
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { name: string; value: number; payload: { color?: string } }[];
}

function PieTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm shadow-lg">
      <p className="font-medium">{p.name}</p>
      <p>{fmt(p.value)}</p>
    </div>
  );
}

function BarTooltip({ active, payload, label }: CustomTooltipProps & { label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-sm shadow-lg">
      <p className="font-medium mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.payload.color }}>
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  );
}

export function DashboardPage() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (m: string) => {
    setLoading(true);
    try { setData(await dashboardService.getSummary(m)); }
    catch { setData(null); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(month); }, [month, load]);

  const cards = data ? [
    { title: "Total Income", value: fmt(data.totalIncome), icon: <TrendingUp className="h-4 w-4 text-green-500" />, color: "text-green-600" },
    { title: "Total Expenses", value: fmt(data.totalExpenses), icon: <TrendingDown className="h-4 w-4 text-red-500" />, color: "text-red-600" },
    { title: "Net Balance", value: fmt(data.netBalance), icon: <Scale className="h-4 w-4 text-blue-500" />, color: data.netBalance >= 0 ? "text-green-600" : "text-red-600" },
    { title: "Savings Rate", value: `${data.savingsRate}%`, icon: <Percent className="h-4 w-4 text-purple-500" />, color: "text-purple-600" },
  ] : [];

  return (
    <div className="container py-8">
      {/* Month selector */}
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Monthly financial summary</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setMonth(prevMonth(month))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium w-36 text-center">{monthLabel(month)}</span>
          <Button variant="outline" size="sm" onClick={() => setMonth(nextMonth(month))}
            disabled={month >= currentMonth()}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {loading ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />) :
          cards.map(({ title, value, icon, color }) => (
            <Card key={title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
                {icon}
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${color}`}>{value}</div>
              </CardContent>
            </Card>
          ))}
      </div>

      {!loading && data && (
        <>
          {/* Top categories + Donut chart */}
          <div className="grid gap-6 lg:grid-cols-2 mb-6">
            {/* Donut chart */}
            <Card>
              <CardHeader><CardTitle>Expense Breakdown</CardTitle></CardHeader>
              <CardContent>
                {data.topCategories.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No expense data for this month</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={data.topCategories} dataKey="amount" nameKey="name"
                        cx="50%" cy="45%" innerRadius={60} outerRadius={100}>
                        {data.topCategories.map((cat, i) => (
                          <Cell key={i} fill={cat.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<PieTooltip />} />
                      <Legend formatter={(v) => <span className="text-xs">{v}</span>} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Top categories list */}
            <Card>
              <CardHeader><CardTitle>Top Spending Categories</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {data.topCategories.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">No spending this month</p>
                ) : data.topCategories.map((cat) => (
                  <div key={cat.name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="flex items-center gap-2">
                        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: cat.color }} />
                        {cat.name}
                      </span>
                      <span className="font-medium">{fmt(cat.amount)} <span className="text-muted-foreground">({cat.percentage}%)</span></span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${cat.percentage}%`, background: cat.color }} />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Daily bar chart */}
          <Card>
            <CardHeader><CardTitle>Daily Activity</CardTitle></CardHeader>
            <CardContent>
              {data.dailyBreakdown.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No activity data for this month</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.dailyBreakdown} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }}
                      tickFormatter={(d) => new Date(d + "T12:00:00").getDate().toString()} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} width={48} />
                    <Tooltip content={<BarTooltip />} />
                    <Bar dataKey="income" name="Income" fill="#22c55e" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {!loading && !data && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground text-sm">
            Failed to load dashboard data.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
