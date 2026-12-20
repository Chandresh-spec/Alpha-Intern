"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Check,
  CheckCircle2,
  ChevronRight,
  Code2,
  Cpu,
  Database,
  Flame,
  Laptop,
  Layers,
  Network,
  Plus,
  Square,
  Target,
  Trash2,
} from "lucide-react";
import { learningService } from "@/services/learning";
import { ProtectedGuard } from "@/components/layout/ProtectedGuard";
import { ActivityHeatmap } from "@/components/learning/ActivityHeatmap";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/progress";

function SubjectBadgeIcon({ icon }: { icon?: string }) {
  const cls = "h-5 w-5 text-[#5B4EF5]";
  switch (icon) {
    case "code-2":
      return <Code2 className={cls} />;
    case "boxes":
      return <Boxes className={cls} />;
    case "database":
      return <Database className={cls} />;
    case "cpu":
      return <Cpu className={cls} />;
    case "network":
      return <Network className={cls} />;
    case "layers":
      return <Layers className={cls} />;
    default:
      return <BookOpen className={cls} />;
  }
}

function shortSubjectName(title: string): string {
  switch (title) {
    case "Data Structures and Algorithms":
      return "DSA";
    case "Object-Oriented Programming":
      return "OOPS";
    case "Database Management Systems":
      return "DBMS";
    case "Operating Systems":
      return "OS";
    default:
      return title;
  }
}

function DashboardContent() {
  const queryClient = useQueryClient();
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [addingTask, setAddingTask] = useState(false);

  const dashQuery = useQuery({
    queryKey: ["dashboard"],
    queryFn: learningService.getDashboard,
  });

  const planQuery = useQuery({
    queryKey: ["today-plan"],
    queryFn: learningService.getTodayPlan,
  });

  const togglePlanMutation = useMutation({
    mutationFn: ({ id, isCompleted }: { id: string; isCompleted: boolean }) =>
      learningService.togglePlanTask(id, isCompleted),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["today-plan"] });
    },
  });

  const addPlanMutation = useMutation({
    mutationFn: (title: string) => learningService.createPlanTask(title),
    onSuccess: () => {
      setNewTaskTitle("");
      setAddingTask(false);
      queryClient.invalidateQueries({ queryKey: ["today-plan"] });
    },
  });

  const deletePlanMutation = useMutation({
    mutationFn: (id: string) => learningService.deletePlanTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["today-plan"] });
    },
  });

  if (dashQuery.isLoading) {
    return (
      <div className="mx-auto max-w-[1360px] space-y-6">
        <Skeleton className="h-14 w-80" />
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <Skeleton className="h-36 w-full" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-40 w-full" />
              ))}
            </div>
          </div>
          <div className="space-y-6">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-52 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const data = dashQuery.data;
  if (!data) {
    return (
      <div className="p-10 text-center text-sm text-destructive">
        Unable to load dashboard data.
      </div>
    );
  }

  const firstName = data.student.full_name.split(" ")[0] || data.student.full_name;
  const planTasks = planQuery.data?.results || [];
  const planCompletedCount = planTasks.filter((t) => t.is_completed).length;

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      {/* Greeting Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Welcome back, {firstName}!
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{data.welcome_message}</p>
      </div>

      {/* Main 2-Column Dashboard Grid */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Left 8 columns */}
        <div className="space-y-6 xl:col-span-8">
          {/* Hero Lavender Card */}
          <div className="relative overflow-hidden rounded-2xl border border-indigo-200/70 bg-gradient-to-r from-[#EEF0FF] via-[#F4F5FF] to-[#E8EBFF] p-6 dark:border-indigo-500/20 dark:from-indigo-950/50 dark:via-indigo-950/30 dark:to-slate-900">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-2xl bg-white/90 shadow-sm dark:bg-slate-900/80">
                <Laptop className="h-10 w-10 text-[#5B4EF5]" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-[#3B33A6] dark:text-indigo-200">
                  Alpha Intern
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Your free, complete placement preparation platform for software engineering.
                </p>
                <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#5B4EF5]" /> Structured Learning
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#5B4EF5]" /> Practice Resources
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#5B4EF5]" /> Interview Readiness
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Subjects 3x2 Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Subjects</h2>
              <Link
                href="/roadmaps/complete-placement-roadmap"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B4EF5] hover:underline"
              >
                View Roadmap <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.subjects.map((subj) => {
                const pct = Math.round(subj.completion_percentage ?? 0);
                const totTopics = subj.total_topics ?? 0;
                const compTopics = subj.completed_topics ?? 0;

                return (
                  <Link key={subj.id} href={`/subjects/${subj.slug}`}>
                    <Card className="group flex h-full flex-col justify-between p-4 transition-all hover:border-[#5B4EF5]/50 hover:shadow-md">
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60">
                              <SubjectBadgeIcon icon={subj.icon} />
                            </span>
                            <span className="font-bold">{shortSubjectName(subj.title)}</span>
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                        </div>
                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {subj.description}
                        </p>
                      </div>

                      <div className="mt-4 space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#5B4EF5] to-[#7B6EFF] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold">{pct}%</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          <span>
                            {compTopics} / {totTopics} topics completed
                          </span>
                        </div>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Quick Stats */}
          <Card className="p-5">
            <div className="text-sm font-bold">Quick Stats</div>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#5B4EF5] dark:bg-indigo-950/60">
                  <Target className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xl font-bold">{data.progress.completed_topics}</div>
                  <div className="text-xs text-muted-foreground">Topics Completed</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#5B4EF5] dark:bg-indigo-950/60">
                  <Code2 className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xl font-bold">
                    {data.progress.problems_solved ?? data.progress.completed_resources}
                  </div>
                  <div className="text-xs text-muted-foreground">Problems Solved</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#5B4EF5] dark:bg-indigo-950/60">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xl font-bold">{data.progress.notes_saved ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Notes Saved</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-950/40">
                  <Flame className="h-5 w-5" />
                </span>
                <div>
                  <div className="text-xl font-bold">{data.progress.day_streak ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Day Streak</div>
                </div>
              </div>
            </div>
          </Card>

          {/* Continue Learning Strip (if recent items exist) */}
          {data.continue_learning.length > 0 && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold">Continue Learning</div>
                <Link href="/subjects" className="text-xs font-medium text-[#5B4EF5] hover:underline">
                  All subjects
                </Link>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {data.continue_learning.slice(0, 4).map((item) => (
                  <Link
                    key={item.resource_id}
                    href={`/subjects/${item.subject_slug}`}
                    className="flex items-center justify-between rounded-xl border bg-background px-3 py-2.5 text-xs hover:border-[#5B4EF5]/50"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{item.resource_title}</div>
                      <div className="truncate text-muted-foreground">
                        {shortSubjectName(item.subject_title)} · {item.topic_title}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right 4 columns */}
        <div className="space-y-6 xl:col-span-4">
          {/* Your Preparation Progress */}
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">Your Preparation Progress</span>
              <span className="text-lg font-bold text-[#5B4EF5]">
                {Math.round(data.progress.overall_completion_percentage)}%
              </span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#5B4EF5] to-[#7B6EFF] transition-all"
                style={{ width: `${data.progress.overall_completion_percentage}%` }}
              />
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Target className="h-3.5 w-3.5 text-[#5B4EF5]" />
              <span>
                Completed {data.progress.completed_topics} of {data.progress.total_topics} key topics
              </span>
            </div>
          </Card>

          {/* Today's Plan */}
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">Today&apos;s Plan</span>
              <span className="text-xs font-medium text-muted-foreground">
                {planCompletedCount} of {planTasks.length} done
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {planTasks.map((task) => (
                <div key={task.id} className="group flex items-center justify-between gap-2 text-sm">
                  <button
                    type="button"
                    onClick={() =>
                      togglePlanMutation.mutate({ id: task.id, isCompleted: !task.is_completed })
                    }
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    {task.is_completed ? (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[#5B4EF5] text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <span
                      className={`truncate text-xs ${
                        task.is_completed ? "text-muted-foreground line-through" : "font-medium"
                      }`}
                    >
                      {task.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePlanMutation.mutate(task.id)}
                    aria-label="Remove task"
                    className="opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                  </button>
                </div>
              ))}
            </div>

            {addingTask ? (
              <form
                className="mt-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newTaskTitle.trim()) addPlanMutation.mutate(newTaskTitle.trim());
                }}
              >
                <Input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Add study task..."
                  className="h-8 text-xs"
                  autoFocus
                />
                <button
                  type="submit"
                  className="rounded-md bg-[#5B4EF5] px-2.5 text-xs font-medium text-white"
                >
                  Add
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingTask(true)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#5B4EF5] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add study goal
              </button>
            )}
          </Card>

          {/* Your Activity Heatmap */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-bold">
                Your Activity{" "}
                <span className="font-normal text-muted-foreground">(Last 1 Year)</span>
              </div>
              <Link href="/progress" className="text-xs text-[#5B4EF5] hover:underline">
                Details
              </Link>
            </div>
            <CardContent className="p-0">
              <ActivityHeatmap data={data.heatmap} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedGuard>
      <DashboardContent />
    </ProtectedGuard>
  );
}
