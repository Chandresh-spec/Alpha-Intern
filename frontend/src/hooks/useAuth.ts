"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { authService } from "@/services/auth";
import { ApiError } from "@/lib/api-client";

export const AUTH_ME_KEY = ["auth", "me"] as const;

export function useCurrentUser(enabled = true) {
  return useQuery({
    queryKey: AUTH_ME_KEY,
    queryFn: authService.getMe,
    enabled,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 401) return false;
      return failureCount < 1;
    },
    staleTime: 60_000,
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return async () => {
    try {
      await authService.logout();
    } finally {
      queryClient.clear();
      router.push("/login");
    }
  };
}
