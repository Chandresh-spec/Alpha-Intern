import type { Metadata } from "next";
import { AppProviders } from "@/providers/AppProviders";
import { AppShell } from "@/components/layout/AppShell";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary";
import "./globals.css";

export const metadata: Metadata = {
  title: "Alpha Intern — Placement Preparation Platform",
  description:
    "Structured DSA, Core CS, System Design, Roadmaps, and Progress Tracking for SWE placements.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground">
        <AppProviders>
          <ErrorBoundary>
            <AppShell>{children}</AppShell>
          </ErrorBoundary>
        </AppProviders>
      </body>
    </html>
  );
}
