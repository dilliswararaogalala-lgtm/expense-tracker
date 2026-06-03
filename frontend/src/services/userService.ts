import api from "./api";
import type { UserProfile } from "@/types/report";

export const userService = {
  async getProfile(): Promise<UserProfile> {
    const res = await api.get<{ success: boolean; data: UserProfile }>("/users/profile");
    return res.data.data;
  },

  async updateProfile(data: { name?: string; email?: string }): Promise<UserProfile> {
    const res = await api.put<{ success: boolean; data: UserProfile }>("/users/profile", data);
    return res.data.data;
  },

  async changePassword(data: { currentPassword: string; newPassword: string }): Promise<void> {
    await api.put("/users/password", data);
  },
};
