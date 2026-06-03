import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Download, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from "recharts";
import { reportService } from "@/services/reportService";
import { useAuth } from "@/hooks/useAuth";
import type { MonthlyReport, CategoryReport } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function fmt(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}
function pct(n: number) { return `${n > 0 ? "+" : ""}${n.toFixed(1)}%`; }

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
function firstOfMonth(m: string) { return `${m}-01`; }
function lastOfMonth(m: string) {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo, 0).toISOString().slice(0, 10);
}

function ChangeIndicator({ current, previous, label }: { current: number; previous: number; label: string }) {
  const diff = previous === 0 ? 0 : ((current - previous) / Math.abs(previous)) * 100;
  const up = diff > 0;
  const neutral = diff === 0;
  return (
    <div className="flex items-center gap-1 text-xs">
      {neutral ? <Minus className="h-3 w-3 text-muted-foreground" /> :
        up ? <ArrowUpRight className="h-3 w-3 text-red-500" /> :
          <ArrowDownRight className="h-3 w-3 text-green-500" />}
      <span className={neutral ? "text-muted-foreground" : up ? "text-red-500" : "text-green-500"}>
        {neutral ? "No change" : `${pct(diff)} vs prev month`}
      </span>
    </div>
  );
}

interface CustomTooltipProps { active?: boolean; payload?: { name: string; value: number }[]; label?: string }
function BarTip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-lg space-y-0.5">
      <p className="font-medium">{label}</p>
      {payload.map((p) => <p key={p.name}>{p.name}: {fmt(p.value)}</p>)}
    </div>
  );
}
function PieTip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-lg">
      <p className="font-medium">{p.name}</p>
      <p>{fmt(p.value)}</p>
    </div>
  );
}

export function ReportsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"monthly" | "category">("monthly");

  // Monthly report state
  const [month, setMonth] = useState(currentMonth());
  const [monthly, setMonthly] = useState<MonthlyReport | null>(null);
  const [monthlyLoading, setMonthlyLoading] = useState(true);

  // Category report state
  const [catStartDate, setCatStartDate] = useState(firstOfMonth(currentMonth()));
  const [catEndDate, setCatEndDate] = useState(lastOfMonth(currentMonth()));
  const [catType, setCatType] = useState<"ALL" | "EXPENSE" | "INCOME">("EXPENSE");
  const [catReport, setCatReport] = useState<CategoryReport | null>(null);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  // Export state
  const [expStartDate, setExpStartDate] = useState(firstOfMonth(currentMonth()));
  const [expEndDate, setExpEndDate] = useState(lastOfMonth(currentMonth()));
  const [expType, setExpType] = useState<"ALL" | "EXPENSE" | "INCOME">("ALL");

  const loadMonthly = useCallback(async (m: string) => {
    setMonthlyLoading(true);
    try { setMonthly(await reportService.getMonthly(m)); }
    catch { setMonthly(null); }
    finally { setMonthlyLoading(false); }
  }, []);

  useEffect(() => { loadMonthly(month); }, [month, loadMonthly]);

  const loadCategoryReport = async () => {
    setCatLoading(true);
    setCatError(null);
    try { setCatReport(await reportService.getByCategory(catStartDate, catEndDate, catType)); }
    catch (e: unknown) { setCatError(e instanceof Error ? e.message : "Failed to load report"); }
    finally { setCatLoading(false); }
  };

  const handleExport = async () => {
    try {
      const { default: api } = await import("@/services/api");
      const res = await api.get(
        `/reports/export?startDate=${expStartDate}&endDate=${expEndDate}&type=${expType}`,
        { responseType: "blob" },
      );
      const blob = new Blob([res.data as BlobPart], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `expense-report-${expStartDate}-${expEndDate}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      alert("Export failed. Please try again.");
    }
  };

  const tabs = [{ id: "monthly", label: "Monthly Report" }, { id: "category", label: "By Category" }] as const;

  return (
    <div className="container py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Reports</h1>
        <p className="text-muted-foreground">Detailed financial analysis — {user?.name}</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg bg-muted p-1 w-fit mb-6">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === t.id ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Monthly Report ─────────────────────────────────────────────── */}
      {tab === "monthly" && (
        <div className="space-y-6">
          {/* Month selector */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setMonth(prevMonth(month))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium w-36 text-center">{monthLabel(month)}</span>
            <Button variant="outline" size="sm" onClick={() => setMonth(nextMonth(month))} disabled={month >= currentMonth()}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {monthlyLoading ? (
            <div className="grid gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}><CardContent className="pt-4"><div className="h-16 rounded bg-muted animate-pulse" /></CardContent></Card>
              ))}
            </div>
          ) : monthly ? (
            <>
              {/* Summary + MoM */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Income", value: monthly.totalIncome, prev: monthly.previousMonth.totalIncome, color: "text-green-600", icon: <TrendingUp className="h-4 w-4 text-green-500" /> },
                  { label: "Expenses", value: monthly.totalExpenses, prev: monthly.previousMonth.totalExpenses, color: "text-red-600", icon: <TrendingDown className="h-4 w-4 text-red-500" /> },
                  { label: "Net Balance", value: monthly.netBalance, prev: monthly.previousMonth.netBalance, color: monthly.netBalance >= 0 ? "text-green-600" : "text-red-600", icon: null },
                  { label: "Savings Rate", value: null, prev: null, color: "text-purple-600", icon: null, raw: `${monthly.savingsRate}%` },
                ].map(({ label, value, prev, color, icon, raw }) => (
                  <Card key={label}>
                    <CardHeader className="pb-1 flex flex-row items-center justify-between">
                      <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
                      {icon}
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className={`text-xl font-bold ${color}`}>{raw ?? fmt(value!)}</div>
                      {value !== null && prev !== null && (
                        <ChangeIndicator current={value} previous={prev} label={label} />
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Daily bar chart */}
              <Card>
                <CardHeader><CardTitle>Daily Breakdown</CardTitle></CardHeader>
                <CardContent>
                  {monthly.dailyBreakdown.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">No data</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={monthly.dailyBreakdown} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={(d) => new Date(d + "T12:00:00").getDate().toString()} />
                        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} width={48} />
                        <Tooltip content={<BarTip />} />
                        <Bar dataKey="income" name="Income" fill="#22c55e" radius={[2, 2, 0, 0]} />
                        <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Expenses + Income tables */}
              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader><CardTitle>Expenses by Category</CardTitle></CardHeader>
                  <CardContent>
                    {monthly.expensesByCategory.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No expenses this month</p>
                    ) : (
                      <table className="w-full text-sm">
                        <thead><tr className="text-left text-muted-foreground border-b">
                          <th className="pb-2">Category</th>
                          <th className="pb-2 text-right">Amount</th>
                          <th className="pb-2 text-right">Txns</th>
                          <th className="pb-2 text-right">%</th>
                        </tr></thead>
                        <tbody>
                          {monthly.expensesByCategory.map((r) => (
                            <tr key={r.categoryName} className="border-b last:border-0">
                              <td className="py-2 flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ background: r.color }} />
                                {r.categoryName}
                              </td>
                              <td className="py-2 text-right font-medium">{fmt(r.amount)}</td>
                              <td className="py-2 text-right text-muted-foreground">{r.transactionCount}</td>
                              <td className="py-2 text-right text-muted-foreground">{r.percentage}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle>Income by Source</CardTitle></CardHeader>
                  <CardContent>
                    {monthly.incomeBySource.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No income this month</p>
                    ) : (
                      <table className="w-full text-sm">
                        <thead><tr className="text-left text-muted-foreground border-b">
                          <th className="pb-2">Source</th>
                          <th className="pb-2 text-right">Amount</th>
                          <th className="pb-2 text-right">Txns</th>
                        </tr></thead>
                        <tbody>
                          {monthly.incomeBySource.map((r) => (
                            <tr key={r.categoryName} className="border-b last:border-0">
                              <td className="py-2 flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ background: r.color }} />
                                {r.categoryName}
                              </td>
                              <td className="py-2 text-right font-medium text-green-600">{fmt(r.amount)}</td>
                              <td className="py-2 text-right text-muted-foreground">{r.transactionCount}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Failed to load report.</p>
          )}

          {/* Export */}
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Download className="h-4 w-4" />Export CSV</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>From</Label>
                  <Input type="date" value={expStartDate} onChange={(e) => setExpStartDate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>To</Label>
                  <Input type="date" value={expEndDate} onChange={(e) => setExpEndDate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Type</Label>
                  <div className="flex rounded-md border overflow-hidden text-sm h-10">
                    {(["ALL", "EXPENSE", "INCOME"] as const).map((t) => (
                      <button key={t} type="button" onClick={() => setExpType(t)}
                        className={`flex-1 px-2 transition-colors ${expType === t ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
                        {t === "ALL" ? "All" : t === "EXPENSE" ? "Expense" : "Income"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <Button onClick={handleExport} className="gap-2">
                <Download className="h-4 w-4" />Download CSV
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Category Report ─────────────────────────────────────────────── */}
      {tab === "category" && (
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>From</Label>
                  <Input type="date" value={catStartDate} onChange={(e) => setCatStartDate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>To</Label>
                  <Input type="date" value={catEndDate} onChange={(e) => setCatEndDate(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Type</Label>
                  <div className="flex rounded-md border overflow-hidden text-sm h-10">
                    {(["EXPENSE", "INCOME", "ALL"] as const).map((t) => (
                      <button key={t} type="button" onClick={() => setCatType(t)}
                        className={`flex-1 px-2 transition-colors ${catType === t ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
                        {t === "ALL" ? "All" : t === "EXPENSE" ? "Expense" : "Income"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <Button onClick={loadCategoryReport} disabled={catLoading}>
                {catLoading ? "Loading…" : "Generate Report"}
              </Button>
              {catError && <p className="text-sm text-destructive">{catError}</p>}
            </CardContent>
          </Card>

          {catReport && (
            catReport.categories.length === 0 ? (
              <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">No data for selected range and type.</CardContent></Card>
            ) : (
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Table */}
                <Card>
                  <CardHeader><CardTitle>Category Breakdown</CardTitle></CardHeader>
                  <CardContent>
                    <table className="w-full text-sm">
                      <thead><tr className="text-left text-muted-foreground border-b">
                        <th className="pb-2">Category</th>
                        <th className="pb-2 text-right">Amount</th>
                        <th className="pb-2 text-right">Txns</th>
                        <th className="pb-2 text-right">%</th>
                      </tr></thead>
                      <tbody>
                        {catReport.categories.map((r) => (
                          <tr key={`${r.categoryName}-${r.type}`} className="border-b last:border-0">
                            <td className="py-2">
                              <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ background: r.color }} />
                                <span>{r.categoryName}</span>
                                {catType === "ALL" && <span className="text-xs text-muted-foreground">({r.type})</span>}
                              </div>
                              <div className="mt-1 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${r.percentage}%`, background: r.color }} />
                              </div>
                            </td>
                            <td className="py-2 text-right font-medium">{fmt(r.amount)}</td>
                            <td className="py-2 text-right text-muted-foreground">{r.transactionCount}</td>
                            <td className="py-2 text-right text-muted-foreground">{r.percentage}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </CardContent>
                </Card>

                {/* Pie chart */}
                <Card>
                  <CardHeader><CardTitle>Distribution</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={catReport.categories} dataKey="amount" nameKey="categoryName"
                          cx="50%" cy="45%" innerRadius={55} outerRadius={95}>
                          {catReport.categories.map((r, i) => <Cell key={i} fill={r.color} />)}
                        </Pie>
                        <Tooltip content={<PieTip />} />
                        <Legend formatter={(v) => <span className="text-xs">{v}</span>} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
