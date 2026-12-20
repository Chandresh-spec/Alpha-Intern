import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Compass, Flame, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <section className="rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-emerald-500/10 px-6 py-16 text-center sm:px-12">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-xs font-medium text-primary">
          <span>100% Free V1 Placement Preparation Platform</span>
        </div>
        <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
          Master DSA, Core CS &amp; System Design with Structured Roadmaps
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Welcome to your complete placement preparation journey. Practice curated learning sheets,
          track daily consistency with GitHub-style heatmaps, and follow dynamic placement roadmaps.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/register">
            <Button size="lg" className="gap-2">
              Start Preparing Free <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/subjects">
            <Button size="lg" variant="outline">
              Explore Subjects
            </Button>
          </Link>
        </div>
      </section>

      <section className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <BookOpen className="h-6 w-6 text-primary" />
            <CardTitle className="mt-2">Dynamic Learning Sheets</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Structured DSA, OOPS, OS, DBMS, Computer Networks, and System Design sheets with videos, docs, and coding problems.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Compass className="h-6 w-6 text-primary" />
            <CardTitle className="mt-2">Guided Roadmaps</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Ordered preparation stages automatically synced with your topic and learning-sheet completion.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Flame className="h-6 w-6 text-emerald-500" />
            <CardTitle className="mt-2">365-Day Activity Heatmap</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Stay consistent every day with timezone-accurate daily activity tracking and subject completion charts.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <ShieldCheck className="h-6 w-6 text-primary" />
            <CardTitle className="mt-2">Session &amp; Account Security</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            OTP-verified accounts, rotating HttpOnly JWT sessions, active device management, and full privacy isolation.
          </CardContent>
        </Card>
      </section>

      <section className="mt-14 rounded-xl border bg-card p-6 sm:p-8">
        <h2 className="text-xl font-bold">Core Tracks Included in V1</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            "Data Structures and Algorithms",
            "Object-Oriented Programming",
            "Computer Networks",
            "Operating Systems",
            "Database Management Systems",
            "System Design",
          ].map((track) => (
            <div key={track} className="flex items-center gap-2.5 rounded-lg border bg-background px-4 py-3 text-sm font-medium">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              {track}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
