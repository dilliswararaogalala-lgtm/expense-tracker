import { useState, useEffect, useCallback } from "react";
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Receipt } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { expenseService } from "@/services/expenseService";
import { categoryService } from "@/services/categoryService";
import type { Expense, ExpensePage, PaymentMethod } from "@/types/expense";
import type { Category } from "@/types/category";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "OTHER", label: "Other" },
];

const formSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: "Amount must be a number" })
    .positive("Amount must be positive"),
  categoryId: z.string().min(1, "Category is required"),
  transactionDate: z.string().min(1, "Date is required"),
  description: z.string().max(500).default(""),
  paymentMethod: z.enum(["CASH", "CARD", "BANK_TRANSFER", "OTHER"]).default("CASH"),
});

type FormValues = z.infer<typeof formSchema>;

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatAmount(n: number): string {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function Toast({
  message,
  type,
  onDismiss,
}: {
  message: string;
  type: "success" | "error";
  onDismiss: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 3000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium shadow-lg transition-all ${
        type === "success"
          ? "bg-green-600 text-white"
          : "bg-destructive text-destructive-foreground"
      }`}
    >
      {message}
      <button onClick={onDismiss} className="ml-2 opacity-75 hover:opacity-100">
        ×
      </button>
    </div>
  );
}

function ExpenseFormDialog({
  open,
  onClose,
  onSave,
  categories,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: FormValues) => Promise<void>;
  categories: Category[];
  initial?: Expense | null;
}) {
  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: initial?.amount ?? (undefined as unknown as number),
      categoryId: initial?.category?._id ?? "",
      transactionDate: initial?.transactionDate
        ? initial.transactionDate.slice(0, 10)
        : today(),
      description: initial?.description ?? "",
      paymentMethod: (initial?.paymentMethod as PaymentMethod) ?? "CASH",
    },
  });

  useEffect(() => {
    reset({
      amount: initial?.amount ?? (undefined as unknown as number),
      categoryId: initial?.category?._id ?? "",
      transactionDate: initial?.transactionDate
        ? initial.transactionDate.slice(0, 10)
        : today(),
      description: initial?.description ?? "",
      paymentMethod: (initial?.paymentMethod as PaymentMethod) ?? "CASH",
    });
  }, [initial, reset]);

  const selectedCategory = watch("categoryId");
  const selectedPayment = watch("paymentMethod");

  const onSubmit = async (data: FormValues) => {
    await onSave(data);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit Expense" : "Add Expense"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="amount">Amount *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              {...register("amount")}
            />
            {errors.amount && (
              <p className="text-xs text-destructive">{errors.amount.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label>Category *</Label>
            <Select
              value={selectedCategory}
              onValueChange={(v) => setValue("categoryId", v, { shouldValidate: true })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {expenseCategories.map((cat) => (
                  <SelectItem key={cat._id} value={cat._id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ background: cat.color }}
                      />
                      {cat.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.categoryId && (
              <p className="text-xs text-destructive">{errors.categoryId.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label htmlFor="transactionDate">Date *</Label>
            <Input id="transactionDate" type="date" {...register("transactionDate")} />
            {errors.transactionDate && (
              <p className="text-xs text-destructive">{errors.transactionDate.message}</p>
            )}
          </div>

          <div className="space-y-1">
            <Label>Payment Method</Label>
            <Select
              value={selectedPayment}
              onValueChange={(v) =>
                setValue("paymentMethod", v as PaymentMethod, { shouldValidate: true })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_METHODS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              placeholder="Optional note"
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : initial ? "Update" : "Add Expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteConfirmDialog({
  open,
  onClose,
  onConfirm,
  isDeleting,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete Expense</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Are you sure you want to delete this expense? This action cannot be undone.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ExpensesPage() {
  const [page, setPage] = useState<ExpensePage | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  }, []);

  const loadExpenses = useCallback(async (pg: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await expenseService.getAll(pg);
      setPage(data);
    } catch {
      setError("Failed to load expenses");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExpenses(currentPage);
  }, [currentPage, loadExpenses]);

  useEffect(() => {
    categoryService.getAll().then(setCategories).catch(() => {});
  }, []);

  const handleAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const handleEdit = (expense: Expense) => {
    setEditing(expense);
    setFormOpen(true);
  };

  const handleSave = async (data: {
    amount: number;
    categoryId: string;
    transactionDate: string;
    description: string;
    paymentMethod: PaymentMethod;
  }) => {
    try {
      if (editing) {
        await expenseService.update(editing._id, data);
        showToast("Expense updated");
      } else {
        await expenseService.create(data);
        showToast("Expense added");
      }
      setFormOpen(false);
      await loadExpenses(currentPage);
    } catch {
      showToast("Failed to save expense", "error");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await expenseService.delete(deleteTarget._id);
      setDeleteTarget(null);
      showToast("Expense deleted");
      const newPage = page && page.content.length === 1 && currentPage > 0
        ? currentPage - 1
        : currentPage;
      setCurrentPage(newPage);
      await loadExpenses(newPage);
    } catch {
      showToast("Failed to delete expense", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const pageTotal = page?.content.reduce((sum, e) => sum + e.amount, 0) ?? 0;

  return (
    <div className="container py-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />
      )}

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Expenses</h1>
          <p className="text-muted-foreground">Track your spending</p>
        </div>
        <Button onClick={handleAdd}>
          <Plus className="h-4 w-4 mr-1" />
          Add Expense
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16 text-muted-foreground text-sm">Loading…</div>
      ) : page && page.totalElements > 0 ? (
        <>
          <Card className="mb-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Page Total
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{formatAmount(pageTotal)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {page.content.length} of {page.totalElements} expense
                {page.totalElements !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>

          <div className="space-y-2">
            {page.content.map((expense) => (
              <div
                key={expense._id}
                className="flex items-center justify-between rounded-lg border bg-card px-4 py-3 gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex-shrink-0 h-9 w-9 rounded-full flex items-center justify-center"
                    style={{
                      background: expense.category?.color
                        ? `${expense.category.color}20`
                        : "#6b728020",
                    }}
                  >
                    <Receipt
                      className="h-4 w-4"
                      style={{ color: expense.category?.color ?? "#6b7280" }}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">
                      {expense.description || expense.category?.name || "Expense"}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-muted-foreground">
                        {formatDate(expense.transactionDate)}
                      </span>
                      {expense.category && (
                        <Badge
                          variant="secondary"
                          className="text-xs px-1.5 py-0"
                          style={{
                            background: `${expense.category.color}20`,
                            color: expense.category.color,
                          }}
                        >
                          {expense.category.name}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground hidden sm:inline">
                        {PAYMENT_METHODS.find((m) => m.value === expense.paymentMethod)?.label}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="font-semibold text-red-600">
                    -{formatAmount(expense.amount)}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => handleEdit(expense)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                    onClick={() => setDeleteTarget(expense)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {page.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 0}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {currentPage + 1} of {page.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= page.totalPages - 1}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <Receipt className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <p className="font-medium">No expenses yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Click &quot;Add Expense&quot; to record your first expense.
            </p>
          </CardContent>
        </Card>
      )}

      <ExpenseFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSave={handleSave}
        categories={categories}
        initial={editing}
      />

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </div>
  );
}
