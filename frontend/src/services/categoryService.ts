import api from "./api";
import type { Category, CreateCategoryRequest, UpdateCategoryRequest } from "@/types/category";

export const categoryService = {
  async getAll(): Promise<Category[]> {
    const res = await api.get<{ success: boolean; data: Category[] }>("/categories");
    return res.data.data;
  },

  async create(data: CreateCategoryRequest): Promise<Category> {
    const res = await api.post<{ success: boolean; data: Category }>("/categories", data);
    return res.data.data;
  },

  async update(id: string, data: UpdateCategoryRequest): Promise<Category> {
    const res = await api.put<{ success: boolean; data: Category }>(`/categories/${id}`, data);
    return res.data.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/categories/${id}`);
  },
};
