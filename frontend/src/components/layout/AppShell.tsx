"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  Bookmark,
  BookOpen,
  Boxes,
  ChevronDown,
  ChevronRight,
  Code2,
  Compass,
  Cpu,
  Database,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Network,
  Search,
  Settings,
  Shield,
  Sun,
  Target,
  User,
  X,
} from "lucide-react";
import { useCurrentUser, useLogout } from "@/hooks/useAuth";
import { learningService } from "@/services/learning";
import { useLoginModal, useTheme } from "@/providers/AppProviders";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

function SubjectIcon({ icon, className }: { icon?: string; className?: string }) {
  switch (icon) {
    case "code-2":
      return <Code2 className={className} />;
    case "boxes":
      return <Boxes className={className} />;
    case "database":
      return <Database className={className} />;
    case "cpu":
      return <Cpu className={className} />;
    case "network":
      return <Network className={className} />;
    case "layers":
      return <Layers className={className} />;
    default:
      return <BookOpen className={className} />;
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const isPureAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/verify-email") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password");

  const { data: user } = useCurrentUser(!isPureAuthPage);
  const logout = useLogout();
  const { theme, toggleTheme } = useTheme();
  const { openLoginModal } = useLoginModal();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [subjectsExpanded, setSubjectsExpanded] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const isAuthOrPublic =
    pathname === "/" ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/verify-email") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/legal");

  const isAdminRoute = pathname.startsWith("/admin");

  const subjectsQuery = useQuery({
    queryKey: ["nav-subjects"],
    queryFn: learningService.getSubjects,
    enabled: !isAuthOrPublic && !isAdminRoute,
    staleTime: 300_000,
  });

  const searchResultsQuery = useQuery({
    queryKey: ["global-search", searchQuery],
    queryFn: () => learningService.search(searchQuery),
    enabled: searchOpen && searchQuery.trim().length >= 2,
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const showPublicHeader =
    !isAdminRoute && !pathname.startsWith("/register") && !pathname.startsWith("/login");

  if (isAuthOrPublic || isAdminRoute) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        {showPublicHeader && (
          <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
              <Link href={user ? "/dashboard" : "/"} className="flex items-center gap-2.5 font-bold">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5B4EF5] text-sm font-extrabold text-white">
                  α
                </span>
                <span className="text-lg tracking-tight">Alpha Intern</span>
              </Link>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
                  {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>
                {user ? (
                  <Link href="/dashboard">
                    <Button size="sm">Go to Dashboard</Button>
                  </Link>
                ) : (
                  <>
                    <Button variant="ghost" size="sm" onClick={openLoginModal}>
                      Log in
                    </Button>
                    <Link href="/register">
                      <Button size="sm">Get Started</Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </header>
        )}
        <main className="flex-1">{children}</main>
      </div>
    );
  }

  const subjects = subjectsQuery.data?.results || [];
  const initials = user?.full_name
    ? user.full_name
        .split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "AI";
  const isStaffEditor = user && ["CONTENT_MANAGER", "ADMIN", "SUPER_ADMIN"].includes(user.role);

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-[#E5EBF2] bg-[#F3F6FA] text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
      <div className="px-5 py-5">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <svg
            viewBox="0 0 32 32"
            className="h-7 w-7 shrink-0 text-slate-900 dark:text-white"
            fill="none"
            aria-hidden="true"
          >
            <path d="M16 4L5 28H10.2L16 14.8L21.8 28H27L16 4Z" fill="currentColor" />
            <path d="M11.5 21H20.5L19 25H13L11.5 21Z" fill="currentColor" />
          </svg>
          <div>
            <div className="text-[15px] font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
              Alpha Intern
            </div>
            <div className="text-[10.5px] leading-tight text-slate-500 dark:text-slate-400">
              Placement Prep for SWE
            </div>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4 text-[13.5px]">
        <Link
          href="/dashboard"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors",
            pathname === "/dashboard"
              ? "bg-[#E3EEFF] text-[#0B5CFF] dark:bg-[#0B5CFF]/20 dark:text-blue-300"
              : "text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/5"
          )}
        >
          <LayoutDashboard className="h-4 w-4" />
          Dashboard
        </Link>

        {/* Subjects Collapsible Group */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setSubjectsExpanded((p) => !p)}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5" />
              Subjects
            </span>
            {subjectsExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>

          {subjectsExpanded && (
            <div className="mt-0.5 space-y-0.5 pl-1">
              {subjects.map((subj) => {
                const active = pathname === `/subjects/${subj.slug}`;
                return (
                  <Link
                    key={subj.id}
                    href={`/subjects/${subj.slug}`}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors",
                      active
                        ? "bg-[#E3EEFF] text-[#0B5CFF] dark:bg-[#0B5CFF]/20 dark:text-blue-300"
                        : "text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/5"
                    )}
                  >
                    <SubjectIcon icon={subj.icon} className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {subj.title === "Data Structures and Algorithms"
                        ? "DSA"
                        : subj.title === "Object-Oriented Programming"
                          ? "OOPS"
                          : subj.title === "Database Management Systems"
                            ? "DBMS"
                            : subj.title === "Operating Systems"
                              ? "OS"
                              : subj.title}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="my-2.5 border-t border-[#E5EBF2] dark:border-slate-800" />

        <Link
          href="/roadmaps/complete-placement-roadmap"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors",
            pathname.startsWith("/roadmaps")
              ? "bg-[#E3EEFF] text-[#0B5CFF] dark:bg-[#0B5CFF]/20 dark:text-blue-300"
              : "text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/5"
          )}
        >
          <Compass className="h-4 w-4" />
          Placement Roadmap
        </Link>

        <Link
          href="/practice"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors",
            pathname === "/practice"
              ? "bg-[#E3EEFF] text-[#0B5CFF] dark:bg-[#0B5CFF]/20 dark:text-blue-300"
              : "text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/5"
          )}
        >
          <Target className="h-4 w-4" />
          Practice
        </Link>

        <Link
          href="/subjects"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors",
            pathname === "/subjects"
              ? "bg-[#E3EEFF] text-[#0B5CFF] dark:bg-[#0B5CFF]/20 dark:text-blue-300"
              : "text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/5"
          )}
        >
          <BookOpen className="h-4 w-4" />
          Resources
        </Link>

        <Link
          href="/bookmarks"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors",
            pathname === "/bookmarks"
              ? "bg-[#E3EEFF] text-[#0B5CFF] dark:bg-[#0B5CFF]/20 dark:text-blue-300"
              : "text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/5"
          )}
        >
          <Bookmark className="h-4 w-4" />
          Bookmarks
        </Link>

        <Link
          href="/progress"
          onClick={() => setMobileOpen(false)}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium transition-colors",
            pathname === "/progress"
              ? "bg-[#E3EEFF] text-[#0B5CFF] dark:bg-[#0B5CFF]/20 dark:text-blue-300"
              : "text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-white/5"
          )}
        >
          <Layers className="h-4 w-4" />
          Progress
        </Link>

        {isStaffEditor && (
          <Link
            href="/admin"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-amber-600 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-white/5"
          >
            <Shield className="h-4 w-4" />
            Admin Console
          </Link>
        )}
      </nav>

      {/* Bottom User / Settings Area */}
      <div className="border-t border-[#E5EBF2] p-3 dark:border-slate-800">
        {user ? (
          <Link
            href="/profile"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-white/5"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B5CFF] text-xs font-bold text-white">
              {initials}
            </span>
            <span className="truncate">{user.full_name || user.email}</span>
          </Link>
        ) : (
          <Link
            href="/settings/security"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-white/5"
          >
            <Settings className="h-4 w-4" />
            Settings
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F9FC] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Drawer ("More") */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64">{sidebarContent}</div>
          <div className="flex-1 bg-black/40 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-[#E5EBF2] bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            {/* Mobile Logo */}
            <div className="flex items-center gap-2.5 lg:hidden">
              <Link href="/dashboard" className="flex items-center gap-2">
                <svg
                  viewBox="0 0 32 32"
                  className="h-6 w-6 shrink-0 text-slate-900 dark:text-white"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M16 4L5 28H10.2L16 14.8L21.8 28H27L16 4Z" fill="currentColor" />
                  <path d="M11.5 21H20.5L19 25H13L11.5 21Z" fill="currentColor" />
                </svg>
                <div className="leading-tight">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Alpha Intern
                  </div>
                  <div className="text-[10px] text-slate-500">Placement Prep for SWE</div>
                </div>
              </Link>
            </div>

            {/* Desktop Search */}
            <div className="hidden flex-1 lg:flex">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex w-full max-w-md items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm text-slate-400 transition-colors hover:border-[#0B5CFF]/40 dark:border-slate-700 dark:bg-slate-800"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="h-4 w-4 shrink-0" />
                  <span className="truncate">Search topics, problems, resources...</span>
                </span>
                <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300">
                  Ctrl K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Toggle theme">
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>

              <Link href="/progress" aria-label="Activity notifications">
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#0B5CFF]" />
                </Button>
              </Link>

              {user ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((p) => !p)}
                    className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1.5 text-sm font-medium transition hover:bg-slate-100 sm:pr-2.5 dark:hover:bg-slate-800"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B5CFF] text-xs font-bold text-white">
                      {initials}
                    </span>
                    <span className="hidden max-w-[130px] truncate text-slate-800 sm:inline dark:text-slate-100">
                      {user.full_name || user.email}
                    </span>
                    <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" />
                  </button>

                  {menuOpen && (
                    <div className="absolute right-0 mt-2 w-52 rounded-xl border border-[#E5EBF2] bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                      <Link
                        href="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <User className="h-4 w-4" /> Profile
                      </Link>
                      <Link
                        href="/settings/security"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Settings className="h-4 w-4" /> Security &amp; Sessions
                      </Link>
                      {isStaffEditor && (
                        <Link
                          href="/admin"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Shield className="h-4 w-4" /> Admin Console
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-destructive hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <LogOut className="h-4 w-4" /> Logout
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Button
                  size="sm"
                  onClick={openLoginModal}
                  className="bg-[#0B5CFF] text-white hover:bg-[#094AD1]"
                >
                  Sign in
                </Button>
              )}
            </div>
          </div>

          {/* Mobile Search Bar beneath Top Header (matches screenshot) */}
          <div className="border-t border-[#E5EBF2] px-4 py-2.5 lg:hidden dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex w-full items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-800"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate">Search topics, problems, resources...</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 sm:p-6 lg:p-8 lg:pb-10">{children}</main>

        {/* Mobile Bottom Navigation Bar (matches reference PDF) */}
        <nav
          aria-label="Mobile bottom navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#E5EBF2] bg-white/95 px-1 py-2 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
        >
          <Link
            href="/dashboard"
            className={cn(
              "flex flex-col items-center gap-0.5 text-[11px] font-medium",
              pathname === "/dashboard" ? "text-[#0B5CFF]" : "text-slate-500 dark:text-slate-400"
            )}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/subjects/dsa"
            className={cn(
              "flex flex-col items-center gap-0.5 text-[11px] font-medium",
              pathname.startsWith("/subjects/") ? "text-[#0B5CFF]" : "text-slate-500 dark:text-slate-400"
            )}
          >
            <Layers className="h-5 w-5" />
            <span>Subjects</span>
          </Link>
          <Link
            href="/practice"
            className={cn(
              "flex flex-col items-center gap-0.5 text-[11px] font-medium",
              pathname === "/practice" ? "text-[#0B5CFF]" : "text-slate-500 dark:text-slate-400"
            )}
          >
            <Target className="h-5 w-5" />
            <span>Practice</span>
          </Link>
          <Link
            href="/subjects"
            className={cn(
              "flex flex-col items-center gap-0.5 text-[11px] font-medium",
              pathname === "/subjects" ? "text-[#0B5CFF]" : "text-slate-500 dark:text-slate-400"
            )}
          >
            <BookOpen className="h-5 w-5" />
            <span>Resources</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400"
          >
            <Menu className="h-5 w-5" />
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* Ctrl+K Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-20"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-xl border bg-card shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b px-4 py-3">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subjects, topics, problems, or notes..."
                className="w-full bg-transparent text-sm outline-none"
              />
              <Button variant="ghost" size="icon" onClick={() => setSearchOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="max-h-80 overflow-y-auto p-3 text-sm">
              {searchQuery.trim().length < 2 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  Type at least 2 characters to search Alpha Intern...
                </p>
              ) : searchResultsQuery.isLoading ? (
                <p className="py-6 text-center text-xs text-muted-foreground">Searching...</p>
              ) : (
                <div className="space-y-3">
                  {(searchResultsQuery.data?.subjects || []).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(`/subjects/${s.slug}`);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-accent"
                    >
                      <span className="font-medium">{s.title}</span>
                      <span className="text-xs text-muted-foreground">Subject</span>
                    </button>
                  ))}
                  {(searchResultsQuery.data?.topics || []).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(`/subjects/${t.subject_slug}`);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-accent"
                    >
                      <span>{t.title}</span>
                      <span className="text-xs text-muted-foreground">{t.subject_title}</span>
                    </button>
                  ))}
                  {(searchResultsQuery.data?.resources || []).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        router.push(`/subjects/${r.subject_slug}`);
                      }}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-accent"
                    >
                      <span className="truncate">{r.title}</span>
                      <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                        {r.subject_title} · {r.resource_type}
                      </span>
                    </button>
                  ))}
                  {searchResultsQuery.data &&
                    searchResultsQuery.data.subjects.length === 0 &&
                    searchResultsQuery.data.topics.length === 0 &&
                    searchResultsQuery.data.resources.length === 0 && (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        No matching learning items found.
                      </p>
                    )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
