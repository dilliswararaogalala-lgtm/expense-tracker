import api from "./api";
import type { AuthResponse, LoginRequest, RegisterRequest } from "@/types/auth";

export const authService = {
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const res = await api.post<{ success: boolean; data: AuthResponse }>("/auth/register", data);
    return res.data.data;
  },

  async login(data: LoginRequest): Promise<AuthResponse> {
    const res = await api.post<{ success: boolean; data: AuthResponse }>("/auth/login", data);
    return res.data.data;
  },

  async refresh(): Promise<AuthResponse> {
    const res = await api.post<{ success: boolean; data: AuthResponse }>("/auth/refresh");
    return res.data.data;
  },

  async logout(): Promise<void> {
    await api.post("/auth/logout");
  },
};
