"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import { LoginModal } from "@/components/auth/LoginModal";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "success" | "destructive";
}

interface ToastContextValue {
  toast: (item: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within AppProviders");
  }
  return ctx;
}

interface ThemeContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within AppProviders");
  }
  return ctx;
}

interface LoginModalContextValue {
  isOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
}

const LoginModalContext = createContext<LoginModalContextValue | null>(null);

export function useLoginModal() {
  const ctx = useContext(LoginModalContext);
  if (!ctx) {
    throw new Error("useLoginModal must be used within AppProviders");
  }
  return ctx;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: (failureCount, error) => {
              if (error instanceof ApiError && [401, 403, 404, 429].includes(error.status)) {
                return false;
              }
              return failureCount < 2;
            },
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: false,
          },
        },
      })
  );

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const openLoginModal = useCallback(() => setLoginModalOpen(true), []);
  const closeLoginModal = useCallback(() => setLoginModalOpen(false), []);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem("alpha_theme") : null;
    const initial = saved === "dark" ? "dark" : "light";
    setTheme(initial);
    document.documentElement.classList.toggle("dark", initial === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      window.localStorage.setItem("alpha_theme", next);
      return next;
    });
  }, []);

  const toast = useCallback((item: Omit<ToastItem, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { ...item, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeContext.Provider value={{ theme, toggleTheme }}>
        <ToastContext.Provider value={{ toast }}>
          <LoginModalContext.Provider
            value={{ isOpen: loginModalOpen, openLoginModal, closeLoginModal }}
          >
            {children}
            <LoginModal
              open={loginModalOpen}
              onClose={closeLoginModal}
              onSuccess={() =>
                toast({ title: "Welcome back!", description: "You are now signed in.", variant: "success" })
              }
            />
          </LoginModalContext.Provider>
          <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
            {toasts.map((t) => (
              <div
                key={t.id}
                role="status"
                className={`rounded-lg border px-4 py-3 shadow-lg transition-all ${
                  t.variant === "destructive"
                    ? "border-destructive bg-destructive text-destructive-foreground"
                    : t.variant === "success"
                    ? "border-emerald-500/40 bg-emerald-950/90 text-emerald-100"
                    : "border-border bg-card text-card-foreground"
                }`}
              >
                <div className="text-sm font-semibold">{t.title}</div>
                {t.description && <div className="mt-1 text-xs opacity-90">{t.description}</div>}
              </div>
            ))}
          </div>
        </ToastContext.Provider>
      </ThemeContext.Provider>
    </QueryClientProvider>
  );
}
