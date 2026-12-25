import { apiRequest } from "@/lib/api-client";
import type { UserProfile, UserSessionItem } from "@/types/api";

export const authService = {
  getCsrf: () => apiRequest<{ csrfToken: string }>("/auth/csrf/"),

  sendRegisterOtp: (data: { email: string }) =>
    apiRequest<{ message: string; expires_in: number; resend_cooldown: number }>(
      "/auth/register/send-otp/",
      { method: "POST", body: JSON.stringify(data) },
    ),

  verifyRegisterOtp: (data: { email: string; otp: string }) =>
    apiRequest<{ message: string; verification_token: string; expires_in: number }>(
      "/auth/register/verify-otp/",
      { method: "POST", body: JSON.stringify(data) },
    ),

  completeRegistration: (data: {
    email: string;
    verification_token: string;
    first_name: string;
    last_name: string;
    phone_number?: string;
    college: string;
    current_education: string;
    degree_branch?: string;
    graduation_year?: number | null;
    target_role?: string;
    address: string;
    city: string;
    state: string;
    pincode?: string;
    timezone?: string;
    password: string;
  }) =>
    apiRequest<{ message: string; user: UserProfile }>("/auth/register/complete/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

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

  sendLoginOtp: (data: { email: string }) =>
    apiRequest<{ message: string; expires_in: number; resend_cooldown: number }>(
      "/auth/login/send-otp/",
      { method: "POST", body: JSON.stringify(data) },
    ),

  verifyLoginOtp: (data: { email: string; otp: string }) =>
    apiRequest<{ user: UserProfile }>("/auth/login/verify-otp/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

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
