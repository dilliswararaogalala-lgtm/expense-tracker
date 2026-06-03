import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, ChevronLeft, ChevronRight, X, TrendingUp, TrendingDown, SlidersHorizontal, Check, ChevronDown } from "lucide-react";
import { transactionService } from "@/services/transactionService";
import { categoryService } from "@/services/categoryService";
import type { Transaction, TransactionPage, TransactionType } from "@/types/transaction";
import type { Category } from "@/types/category";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

// ── OptionPicker ──────────────────────────────────────────────────────────────
interface PickerOption { value: string; label: string; color?: string }

function OptionPicker({ options, value, onChange, placeholder = "Select…" }: {
  options: PickerOption[]; value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => { if (!containerRef.current?.contains(e.target as Node)) setOpen(false); };
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", handle);
    document.addEventListener("keydown", handleKey);
    return () => { document.removeEventListener("mousedown", handle); document.removeEventListener("keydown", handleKey); };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)}
        className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
        {selected ? (
          <span className="flex items-center gap-2">
            {selected.color && <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: selected.color }} />}
            {selected.label}
          </span>
        ) : <span className="text-muted-foreground">{placeholder}</span>}
        <ChevronDown className={`h-4 w-4 opacity-50 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 rounded-md border shadow-lg"
          style={{ zIndex: 100, backgroundColor: "hsl(var(--popover))", color: "hsl(var(--popover-foreground))" }}>
          <div className="max-h-[200px] overflow-y-auto p-1">
            {options.map((opt) => (
              <button key={opt.value} type="button"
                onClick={() => { onChange(opt.value); setOpen(false); }}
                className={`flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground ${value === opt.value ? "bg-accent/50" : ""}`}>
                {opt.color && <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: opt.color }} />}
                <span className="flex-1 text-left">{opt.label}</span>
                {value === opt.value && <Check className="h-4 w-4 text-primary" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
function formatAmount(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function Highlight({ text, keyword }: { text: string; keyword: string }) {
  if (!keyword || keyword.length < 2) return <>{text}</>;
  const regex = new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="bg-yellow-200 dark:bg-yellow-800 rounded-sm px-0.5">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className={`text-2xl font-bold ${color}`}>{formatAmount(value)}</p>
      </CardContent>
    </Card>
  );
}

export function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<TransactionPage | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(searchParams.get("search") ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Derive filter state from URL
  const filters = useMemo(() => ({
    type: (searchParams.get("type") ?? "") as TransactionType | "",
    startDate: searchParams.get("startDate") ?? "",
    endDate: searchParams.get("endDate") ?? "",
    categoryId: searchParams.get("categoryId") ?? "",
    search: searchParams.get("search") ?? "",
    page: parseInt(searchParams.get("page") ?? "0", 10),
  }), [searchParams]);

  const setFilter = useCallback((key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      if (key !== "page") next.delete("page");
      return next;
    });
  }, [setSearchParams]);

  const clearFilter = useCallback((key: string) => setFilter(key, ""), [setFilter]);

  const clearAll = useCallback(() => {
    setSearchInput("");
    setSearchParams({});
  }, [setSearchParams]);

  // Debounce search input → URL
  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setFilter("search", val.trim());
    }, 300);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await transactionService.getAll(filters));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to load transactions";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { categoryService.getAll().then(setCategories).catch(() => {}); }, []);

  const allCategoryOptions: PickerOption[] = [
    { value: "", label: "All categories" },
    ...categories.map((c) => ({ value: c._id, label: c.name, color: c.color })),
  ];

  // Active filter chips
  const activeFilters: { key: string; label: string }[] = [];
  if (filters.type) activeFilters.push({ key: "type", label: filters.type === "EXPENSE" ? "Expenses only" : "Income only" });
  if (filters.startDate) activeFilters.push({ key: "startDate", label: `From ${filters.startDate}` });
  if (filters.endDate) activeFilters.push({ key: "endDate", label: `To ${filters.endDate}` });
  if (filters.categoryId) {
    const cat = categories.find((c) => c._id === filters.categoryId);
    if (cat) activeFilters.push({ key: "categoryId", label: cat.name });
  }
  if (filters.search) activeFilters.push({ key: "search", label: `"${filters.search}"` });

  return (
    <div className="container py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Transactions</h1>
        <p className="text-muted-foreground">Complete history of income and expenses</p>
      </div>

      {/* Summary cards */}
      {data && (
        <div className="grid gap-4 sm:grid-cols-3 mb-6">
          <SummaryCard label="Total Income" value={data.summary.totalIncome} color="text-green-600" />
          <SummaryCard label="Total Expenses" value={data.summary.totalExpenses} color="text-red-600" />
          <SummaryCard label="Net Balance" value={data.summary.netBalance}
            color={data.summary.netBalance >= 0 ? "text-green-600" : "text-red-600"} />
        </div>
      )}

      {/* Search + Filters */}
      <Card className="mb-4">
        <CardContent className="pt-4 space-y-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search by description…"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>

          {/* Filter row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* Type toggle */}
            <div className="flex rounded-md border overflow-hidden text-sm">
              {(["", "INCOME", "EXPENSE"] as const).map((t) => (
                <button key={t} type="button"
                  onClick={() => setFilter("type", t)}
                  className={`flex-1 px-2 py-1.5 transition-colors ${filters.type === t ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}>
                  {t === "" ? "All" : t === "INCOME" ? "Income" : "Expense"}
                </button>
              ))}
            </div>

            {/* Category */}
            <OptionPicker
              options={allCategoryOptions}
              value={filters.categoryId}
              onChange={(v) => setFilter("categoryId", v)}
              placeholder="All categories"
            />

            {/* Start date */}
            <Input type="date" placeholder="From date" value={filters.startDate}
              onChange={(e) => setFilter("startDate", e.target.value)} className="h-9 text-sm" />

            {/* End date */}
            <Input type="date" placeholder="To date" value={filters.endDate}
              onChange={(e) => setFilter("endDate", e.target.value)} className="h-9 text-sm" />
          </div>

          {/* Active filter chips */}
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {activeFilters.map((f) => (
                <span key={f.key}
                  className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {f.label}
                  <button onClick={() => {
                    clearFilter(f.key);
                    if (f.key === "search") setSearchInput("");
                  }} className="ml-0.5 hover:opacity-75">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <button onClick={clearAll} className="text-xs text-muted-foreground hover:text-foreground underline">
                Clear all
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <div className="mb-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
      )}

      {/* Results */}
      {loading ? (
        <div className="flex justify-center py-16 text-muted-foreground text-sm">Loading…</div>
      ) : data && data.totalElements > 0 ? (
        <>
          <div className="space-y-2">
            {data.content.map((txn) => (
              <TransactionRow key={txn._id} txn={txn} keyword={filters.search} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={filters.page === 0}
                onClick={() => setFilter("page", String(filters.page - 1))}>
                <ChevronLeft className="h-4 w-4" />Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {filters.page + 1} of {data.totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={filters.page >= data.totalPages - 1}
                onClick={() => setFilter("page", String(filters.page + 1))}>
                Next<ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <SlidersHorizontal className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <p className="font-medium">
              {activeFilters.length > 0 ? "No transactions match your filters" : "No transactions yet"}
            </p>
            {activeFilters.length > 0 && (
              <Button variant="link" className="mt-2 text-sm" onClick={clearAll}>Clear filters</Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function TransactionRow({ txn, keyword }: { txn: Transaction; keyword: string }) {
  const isIncome = txn.type === "INCOME";
  const icon = isIncome
    ? <TrendingUp className="h-4 w-4" style={{ color: txn.category?.color ?? "#22c55e" }} />
    : <TrendingDown className="h-4 w-4" style={{ color: txn.category?.color ?? "#ef4444" }} />;

  const label = txn.description || (isIncome ? txn.source : txn.paymentMethod) || txn.category?.name || txn.type;

  return (
    <div className="flex items-center justify-between rounded-lg border bg-card px-4 py-3 gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex-shrink-0 h-9 w-9 rounded-full flex items-center justify-center"
          style={{ background: txn.category?.color ? `${txn.category.color}20` : isIncome ? "#22c55e20" : "#ef444420" }}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-sm truncate">
            <Highlight text={label ?? ""} keyword={keyword} />
          </p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-muted-foreground">{formatDate(txn.transactionDate)}</span>
            {txn.category && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0"
                style={{ background: `${txn.category.color}20`, color: txn.category.color }}>
                {txn.category.name}
              </Badge>
            )}
            <Badge variant="outline" className={`text-xs px-1.5 py-0 ${isIncome ? "text-green-600 border-green-200" : "text-red-600 border-red-200"}`}>
              {txn.type}
            </Badge>
          </div>
        </div>
      </div>
      <span className={`font-semibold flex-shrink-0 ${isIncome ? "text-green-600" : "text-red-600"}`}>
        {isIncome ? "+" : "-"}{formatAmount(txn.amount)}
      </span>
    </div>
  );
}
