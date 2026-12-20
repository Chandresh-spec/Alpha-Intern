"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Bell,
  BookOpen,
  Code2,
  Compass,
  CreditCard,
  FileText,
  Layers,
  LogOut,
  Menu,
  Moon,
  PlaySquare,
  Sun,
  UploadCloud,
  Users,
} from "lucide-react";
import { ProtectedGuard } from "@/components/layout/ProtectedGuard";
import { useCurrentUser, useLogout } from "@/hooks/useAuth";
import { useTheme } from "@/providers/AppProviders";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function AdminShell({
  children,
  adminOnly = false,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
}) {
  const pathname = usePathname();
  const { data: user } = useCurrentUser();
  const logout = useLogout();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isPlatformAdmin = user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN");

  const contentLinks = [
    { href: "/admin/subjects", label: "Subjects", icon: BookOpen },
    { href: "/admin/topics", label: "Topics", icon: Layers },
    { href: "/admin/resources", label: "Resources", icon: PlaySquare },
    { href: "/admin/learning-sheets", label: "Learning Sheets", icon: FileText },
    { href: "/admin", label: "Content Studio", icon: UploadCloud },
  ];

  const platformLinks = [
    ...(isPlatformAdmin ? [{ href: "/admin/users", label: "Users", icon: Users }] : []),
    { href: "/admin/roadmaps", label: "Roadmap", icon: Compass },
    ...(isPlatformAdmin
      ? [{ href: "/admin/payments", label: "Dummy Payments", icon: CreditCard }]
      : []),
  ];

  const monitoringLinks = isPlatformAdmin
    ? [
        { href: "/admin/audit-logs", label: "Audit Log", icon: Activity },
        { href: "/admin/settings", label: "Settings & Stats", icon: BarChart3 },
      ]
    : [];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F142B] text-slate-300">
      <div className="border-b border-white/10 px-5 py-5">
        <Link href="/admin" className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#5B4EF5] to-[#7C6BFF] text-white">
            <Code2 className="h-5 w-5" />
          </span>
          <span className="text-base font-bold tracking-tight text-white">Alpha Intern</span>
        </Link>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4 text-sm">
        <div>
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition-colors",
              pathname === "/admin"
                ? "bg-gradient-to-r from-[#5B4EF5] to-[#6E60FF] text-white shadow-sm"
                : "text-slate-300 hover:bg-white/5 hover:text-white"
            )}
          >
            <BarChart3 className="h-4 w-4" />
            Dashboard
          </Link>
        </div>

        <div>
          <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Content Management
          </div>
          <div className="space-y-0.5">
            {contentLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition-colors",
                    active
                      ? "bg-gradient-to-r from-[#5B4EF5] to-[#6E60FF] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Platform
          </div>
          <div className="space-y-0.5">
            {platformLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition-colors",
                    active
                      ? "bg-gradient-to-r from-[#5B4EF5] to-[#6E60FF] text-white shadow-sm"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        {monitoringLinks.length > 0 && (
          <div>
            <div className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Monitoring
            </div>
            <div className="space-y-0.5">
              {monitoringLinks.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 font-medium transition-colors",
                      active
                        ? "bg-gradient-to-r from-[#5B4EF5] to-[#6E60FF] text-white shadow-sm"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="rounded-xl bg-white/5 p-3">
          <div className="text-xs font-bold text-white">Alpha Intern</div>
          <div className="mt-0.5 text-[10px] text-slate-400">
            Placement Preparation for SDE Students
          </div>
        </div>
        <Link
          href="/dashboard"
          className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Student Workspace
        </Link>
      </div>
    </div>
  );

  return (
    <ProtectedGuard
      allowedRoles={
        adminOnly ? ["ADMIN", "SUPER_ADMIN"] : ["CONTENT_MANAGER", "ADMIN", "SUPER_ADMIN"]
      }
    >
      <div className="flex min-h-screen bg-background text-foreground">
        <aside className="hidden w-60 shrink-0 lg:block">{sidebarContent}</aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="w-64">{sidebarContent}</div>
            <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-card px-4 sm:px-6">
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                onClick={() => setMobileOpen(true)}
                aria-label="Open admin menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <Link href="/admin" className="font-semibold text-foreground">
                Admin Dashboard
              </Link>
              <span>&gt;</span>
              <span>Content Management</span>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>
              <Link href="/admin/audit-logs">
                <Button variant="ghost" size="icon" aria-label="Audit logs">
                  <Bell className="h-4 w-4" />
                </Button>
              </Link>
              <div className="flex items-center gap-2 rounded-full border bg-background py-1 pl-1.5 pr-3 text-xs font-semibold">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#5B4EF5] text-white">
                  A
                </span>
                <span>{user?.full_name || "Admin"}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={logout} title="Logout">
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </ProtectedGuard>
  );
}
