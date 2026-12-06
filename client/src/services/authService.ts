import { apiRequest } from "@/lib/api";
import type {
  AuthResponse,
  HealthResponse,
  LoginInput,
  LogoutResponse,
  RegisterInput,
} from "@/types/auth";

export const authService = {
  register(input: RegisterInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/register", {
      method: "POST",
      body: input,
    });
  },

  login(input: LoginInput): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: input,
    });
  },

  logout(): Promise<LogoutResponse> {
    return apiRequest<LogoutResponse>("/auth/logout", {
      method: "POST",
    });
  },

  getMe(): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/me", {
      method: "GET",
      cache: "no-store",
    });
  },

  getHealth(): Promise<HealthResponse> {
    return apiRequest<HealthResponse>("/health", {
      method: "GET",
      cache: "no-store",
    });
  },

  updateProfile(name: string): Promise<AuthResponse> {
    return apiRequest<AuthResponse>("/auth/profile", {
      method: "PATCH",
      body: { name },
    });
  },

  changePassword(currentPassword: string, newPassword: string): Promise<LogoutResponse> {
    return apiRequest<LogoutResponse>("/auth/change-password", {
      method: "POST",
      body: { currentPassword, newPassword },
    });
  },

  forgotPassword(email: string): Promise<{
    success: boolean;
    message: string;
    devResetToken?: string;
  }> {
    return apiRequest("/auth/forgot-password", {
      method: "POST",
      body: { email },
    });
  },

  resetPassword(payload: {
    email: string;
    token: string;
    newPassword: string;
  }): Promise<LogoutResponse> {
    return apiRequest<LogoutResponse>("/auth/reset-password", {
      method: "POST",
      body: payload,
    });
  },
};
