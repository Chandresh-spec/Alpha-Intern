"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/hooks/useAuth";
import { useLoginModal } from "@/providers/AppProviders";
import { Skeleton } from "@/components/ui/progress";
import type { UserRole } from "@/types/api";

interface ProtectedGuardProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedGuard({ children, allowedRoles }: ProtectedGuardProps) {
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();
  const { openLoginModal } = useLoginModal();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      openLoginModal();
    } else if (!isLoading && user && allowedRoles && !allowedRoles.includes(user.role)) {
      router.replace("/dashboard");
    }
  }, [isLoading, isError, user, allowedRoles, router, openLoginModal]);

  if (isLoading || !user) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10">
        {!isLoading && !user && (
          <div className="flex flex-col items-center justify-center rounded-2xl border bg-card px-6 py-10 text-center">
            <h2 className="text-xl font-bold">Sign in to continue</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Verify your email with a 6-digit OTP to unlock your personalized workspace.
            </p>
            <button
              type="button"
              onClick={openLoginModal}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-[#1152F3] px-5 text-sm font-semibold text-white transition hover:bg-[#0B41D1]"
            >
              Sign in with Email OTP
            </button>
          </div>
        )}
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
