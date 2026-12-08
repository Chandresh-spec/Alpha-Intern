import { env } from "@/config/env";
import { apiRequest, simulateDelay } from "./api-client";
import { mockUser } from "@/mocks/user-and-plans";
import { User } from "@/types";

export interface LoginPayload {
  email: string;
  password?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export const authService = {
  async login(payload: LoginPayload): Promise<{ user: User }> {
    if (env.useMockApi) {
      await simulateDelay(450);
      return {
        user: {
          ...mockUser,
          email: payload.email,
        },
      };
    }
    return apiRequest<{ user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async register(payload: RegisterPayload): Promise<{ user: User }> {
    if (env.useMockApi) {
      await simulateDelay(500);
      return {
        user: {
          ...mockUser,
          name: payload.name,
          email: payload.email,
        },
      };
    }
    return apiRequest<{ user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async verifyOtp(email: string, otp: string): Promise<{ verified: boolean }> {
    if (env.useMockApi) {
      await simulateDelay(400);
      return { verified: otp.length === 6 };
    }
    return apiRequest<{ verified: boolean }>("/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });
  },
};
