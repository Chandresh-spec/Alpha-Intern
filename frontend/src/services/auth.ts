import { apiRequest } from "@/lib/api-client";
import type { UserProfile, UserSessionItem } from "@/types/api";

export const authService = {
  getCsrf: () => apiRequest<{ csrfToken: string }>("/auth/csrf/"),

  register: (data: {
    full_name: string;
    email: string;
    phone_number?: string;
    password: string;
  }) => apiRequest<{ message: string }>("/auth/register/", { method: "POST", body: JSON.stringify(data) }),

  verifyEmail: (data: { email: string; otp: string }) =>
    apiRequest<{ message: string }>("/auth/verify-email/", { method: "POST", body: JSON.stringify(data) }),

  resendOtp: (data: { email: string }) =>
    apiRequest<{ message: string }>("/auth/resend-otp/", { method: "POST", body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    apiRequest<{ user: UserProfile }>("/auth/login/", { method: "POST", body: JSON.stringify(data) }),

  logout: () => apiRequest<{ message: string }>("/auth/logout/", { method: "POST" }),

  logoutAll: () =>
    apiRequest<{ message: string; revoked_sessions: number }>("/auth/logout-all/", { method: "POST" }),

  forgotPassword: (data: { email: string }) =>
    apiRequest<{ message: string }>("/auth/forgot-password/", { method: "POST", body: JSON.stringify(data) }),

  resetPassword: (data: { email: string; otp: string; new_password: string }) =>
    apiRequest<{ message: string }>("/auth/reset-password/", { method: "POST", body: JSON.stringify(data) }),

  changePassword: (data: { old_password: string; new_password: string }) =>
    apiRequest<{ message: string }>("/auth/change-password/", { method: "POST", body: JSON.stringify(data) }),

  getMe: () => apiRequest<UserProfile>("/users/me/"),

  updateMe: (data: Partial<UserProfile>) =>
    apiRequest<UserProfile>("/users/me/", { method: "PATCH", body: JSON.stringify(data) }),

  deactivateMe: () => apiRequest<{ message: string }>("/users/me/", { method: "DELETE" }),

  getSessions: () => apiRequest<{ results: UserSessionItem[] }>("/auth/sessions/"),

  revokeSession: (sessionId: string) =>
    apiRequest<{ message: string }>(`/auth/sessions/${sessionId}/`, { method: "DELETE" }),
};
