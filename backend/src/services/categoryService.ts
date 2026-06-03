import { ObjectId } from "mongodb";
import { categoryRepository } from "../repositories/categoryRepository.ts";
import type { CreateCategoryInput, UpdateCategoryInput } from "../validation/categorySchemas.ts";

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: "Food", color: "#ef4444", icon: "utensils" },
  { name: "Transport", color: "#f97316", icon: "car" },
  { name: "Housing", color: "#84cc16", icon: "home" },
  { name: "Healthcare", color: "#06b6d4", icon: "heart" },
  { name: "Entertainment", color: "#8b5cf6", icon: "music" },
  { name: "Shopping", color: "#ec4899", icon: "shopping-bag" },
  { name: "Education", color: "#3b82f6", icon: "book" },
  { name: "Other", color: "#6b7280", icon: "tag" },
];

const DEFAULT_INCOME_CATEGORIES = [
  { name: "Salary", color: "#22c55e", icon: "briefcase" },
  { name: "Freelance", color: "#10b981", icon: "laptop" },
  { name: "Investment", color: "#f59e0b", icon: "trending-up" },
  { name: "Gift", color: "#a855f7", icon: "gift" },
  { name: "Other", color: "#6b7280", icon: "tag" },
];

type AppError = { status: number; message: string };
function appError(status: number, message: string): AppError {
  return { status, message };
}

export const categoryService = {
  async getCategories(userId: string) {
    return categoryRepository.findAllByUserId(userId);
  },

  async createCategory(userId: string, input: CreateCategoryInput) {
    const existing = await categoryRepository.findByNameAndType(userId, input.name, input.type);
    if (existing) throw appError(409, "Category name already exists for this type");

    const now = new Date();
    return categoryRepository.create({
      userId: new ObjectId(userId),
      name: input.name,
      type: input.type,
      color: input.color,
      icon: input.icon,
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    });
  },

  async updateCategory(userId: string, categoryId: string, input: UpdateCategoryInput) {
    const existing = await categoryRepository.findById(categoryId, userId);
    if (!existing) throw appError(404, "Category not found");

    if (input.name && input.name.toLowerCase() !== existing.name.toLowerCase()) {
      const duplicate = await categoryRepository.findByNameAndType(
        userId,
        input.name,
        existing.type,
      );
      if (duplicate) throw appError(409, "Category name already exists for this type");
    }

    return categoryRepository.update(categoryId, userId, input);
  },

  async deleteCategory(userId: string, categoryId: string): Promise<void> {
    const existing = await categoryRepository.findById(categoryId, userId);
    if (!existing) throw appError(404, "Category not found");

    const deleted = await categoryRepository.delete(categoryId, userId);
    if (!deleted) throw appError(500, "Failed to delete category");
  },

  async seedDefaultCategories(userId: string): Promise<void> {
    const count = await categoryRepository.countByUserId(userId);
    if (count > 0) return; // idempotency guard

    const now = new Date();
    const userObjectId = new ObjectId(userId);

    const categories = [
      ...DEFAULT_EXPENSE_CATEGORIES.map((c) => ({
        userId: userObjectId,
        name: c.name,
        type: "EXPENSE" as const,
        color: c.color,
        icon: c.icon,
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      })),
      ...DEFAULT_INCOME_CATEGORIES.map((c) => ({
        userId: userObjectId,
        name: c.name,
        type: "INCOME" as const,
        color: c.color,
        icon: c.icon,
        isDefault: true,
        createdAt: now,
        updatedAt: now,
      })),
    ];

    await categoryRepository.insertMany(categories);
  },
};
