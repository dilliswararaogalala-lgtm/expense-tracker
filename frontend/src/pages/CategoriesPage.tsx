import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, Tag } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { categoryService } from "@/services/categoryService";
import type { Category, CategoryType } from "@/types/category";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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

const PRESET_COLORS = [
  "#ef4444", "#f97316", "#f59e0b", "#84cc16",
  "#22c55e", "#10b981", "#06b6d4", "#3b82f6",
  "#8b5cf6", "#a855f7", "#ec4899", "#6b7280",
];

const schema = z.object({
  name: z.string().min(1, "Name is required").max(50),
  type: z.enum(["EXPENSE", "INCOME"]),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  icon: z.string().default("tag"),
});

type FormValues = z.infer<typeof schema>;

function CategoryFormDialog({
  open,
  onClose,
  onSave,
  initial,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: FormValues) => Promise<void>;
  initial?: Category | null;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? "",
      type: (initial?.type as CategoryType) ?? "EXPENSE",
      color: initial?.color ?? "#6366f1",
      icon: initial?.icon ?? "tag",
    },
  });

  useEffect(() => {
    reset({
      name: initial?.name ?? "",
      type: (initial?.type as CategoryType) ?? "EXPENSE",
      color: initial?.color ?? "#6366f1",
      icon: initial?.icon ?? "tag",
    });
  }, [initial, reset]);

  const selectedColor = watch("color");
  const selectedType = watch("type");

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial ? "Edit Category" : "Add Category"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSave)} className="space-y-4">
          <div className="space-y-1">
            <Label>Name</Label>
            <Input placeholder="e.g. Food, Salary" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          {!initial && (
            <div className="space-y-1">
              <Label>Type</Label>
              <Select
                value={selectedType}
                onValueChange={(v) => setValue("type", v as CategoryType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXPENSE">Expense</SelectItem>
                  <SelectItem value="INCOME">Income</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValue("color", color)}
                  className="h-7 w-7 rounded-full border-2 transition-transform hover:scale-110"
                  style={{
                    backgroundColor: color,
                    borderColor: selectedColor === color ? "#000" : "transparent",
                  }}
                />
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({
  open,
  onClose,
  onConfirm,
  name,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  name: string;
}) {
  const [loading, setLoading] = useState(false);
  const handleConfirm = async () => {
    setLoading(true);
    await onConfirm();
    setLoading(false);
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Category</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          Are you sure you want to delete <strong>{name}</strong>? This cannot be undone.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={loading}>
            {loading ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CategoryRow({
  category,
  onEdit,
  onDelete,
}: {
  category: Category;
  onEdit: (c: Category) => void;
  onDelete: (c: Category) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border px-4 py-3">
      <div className="flex items-center gap-3">
        <div
          className="flex h-8 w-8 items-center justify-center rounded-full text-white"
          style={{ backgroundColor: category.color }}
        >
          <Tag className="h-4 w-4" />
        </div>
        <span className="font-medium text-sm">{category.name}</span>
        {category.isDefault && (
          <Badge variant="secondary" className="text-xs">
            Default
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" onClick={() => onEdit(category)}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onDelete(category)}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </div>
  );
}

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const loadCategories = async () => {
    try {
      const data = await categoryService.getAll();
      setCategories(data);
    } catch {
      setError("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSave = async (data: FormValues) => {
    if (editing) {
      await categoryService.update(editing._id, {
        name: data.name,
        color: data.color,
        icon: data.icon,
      });
    } else {
      await categoryService.create(data);
    }
    await loadCategories();
    setFormOpen(false);
    setEditing(null);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await categoryService.delete(deleting._id);
    await loadCategories();
    setDeleting(null);
  };

  const expense = categories.filter((c) => c.type === "EXPENSE");
  const income = categories.filter((c) => c.type === "INCOME");

  return (
    <div className="container py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Categories</h1>
          <p className="text-muted-foreground">Manage your expense and income categories</p>
        </div>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      </div>

      {loading && (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      )}

      {error && <p className="text-destructive text-sm">{error}</p>}

      {!loading && (
        <div className="grid md:grid-cols-2 gap-8">
          <section>
            <h2 className="font-semibold mb-3 text-red-600">
              Expense Categories ({expense.length})
            </h2>
            {expense.length === 0 ? (
              <p className="text-muted-foreground text-sm">No expense categories yet.</p>
            ) : (
              <div className="space-y-2">
                {expense.map((c) => (
                  <CategoryRow
                    key={c._id}
                    category={c}
                    onEdit={(cat) => { setEditing(cat); setFormOpen(true); }}
                    onDelete={setDeleting}
                  />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="font-semibold mb-3 text-green-600">
              Income Categories ({income.length})
            </h2>
            {income.length === 0 ? (
              <p className="text-muted-foreground text-sm">No income categories yet.</p>
            ) : (
              <div className="space-y-2">
                {income.map((c) => (
                  <CategoryRow
                    key={c._id}
                    category={c}
                    onEdit={(cat) => { setEditing(cat); setFormOpen(true); }}
                    onDelete={setDeleting}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <CategoryFormDialog
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSave={handleSave}
        initial={editing}
      />

      {deleting && (
        <DeleteDialog
          open={!!deleting}
          onClose={() => setDeleting(null)}
          onConfirm={handleDelete}
          name={deleting.name}
        />
      )}
    </div>
  );
}
