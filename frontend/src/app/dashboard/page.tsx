"use client";

import React, { useState } from "react";
import Image from "next/image";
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
import { getCourseThumbnail } from "@/lib/temp-course-images";
import { ProtectedGuard } from "@/components/layout/ProtectedGuard";
import { ActivityHeatmap } from "@/components/learning/ActivityHeatmap";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/progress";

function SubjectBadgeIcon({ icon }: { icon?: string }) {
  const cls = "h-4.5 w-4.5 text-[#0B5CFF] dark:text-blue-400";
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
      <div className="mx-auto max-w-[1320px] space-y-6">
        <Skeleton className="h-14 w-72" />
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-40 w-full rounded-2xl" />
              ))}
            </div>
          </div>
          <div className="space-y-6 xl:col-span-4">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-52 w-full rounded-2xl" />
            <Skeleton className="h-56 w-full rounded-2xl" />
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

  const displayName = data.student.full_name || data.student.email.split("@")[0];
  const firstName = displayName.split(" ")[0] || displayName;
  const planTasks = planQuery.data?.results || [];
  const planCompletedCount = planTasks.filter((t) => t.is_completed).length;
  const overallPct = Math.round(data.progress.overall_completion_percentage);

  const cardSurface =
    "rounded-2xl border border-[#E5EBF2] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900";

  return (
    <div className="mx-auto max-w-[1320px] space-y-6">
      {/* Greeting Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px] dark:text-white">
          Welcome back, {firstName}!
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{data.welcome_message}</p>
      </div>

      {/* Responsive Grid: Mobile order matches PDF (Hero -> Progress -> Plan -> Subjects -> Activity) */}
      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-12 xl:items-start">
        {/* Hero Card */}
        <div className={`order-1 p-5 sm:p-6 xl:col-span-8 ${cardSurface}`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#EEF4FF] sm:h-24 sm:w-28 dark:bg-[#0B5CFF]/15">
              <Laptop className="h-8 w-8 text-[#0B5CFF] sm:h-11 sm:w-11 dark:text-blue-400" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                Alpha Intern
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Your free, complete placement preparation platform for software engineering.
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  Structured Learning
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  Practice Resources
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                  Interview Readiness
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Your Preparation Progress */}
        <div className={`order-2 p-5 xl:col-span-4 xl:col-start-9 xl:row-start-1 ${cardSurface}`}>
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-bold text-slate-900 dark:text-white">
              Your Preparation Progress
            </span>
            <span className="text-lg font-extrabold text-[#0B5CFF] dark:text-blue-400">
              {overallPct}%
            </span>
          </div>
          <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-[#E5EBF2] dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#0B5CFF] transition-all"
              style={{ width: `${data.progress.overall_completion_percentage}%` }}
            />
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Target className="h-3.5 w-3.5 text-slate-400" />
            <span>
              Completed {data.progress.completed_topics} of {data.progress.total_topics} key topics
            </span>
          </div>
        </div>

        {/* Subjects Section */}
        <div className="order-4 space-y-3 xl:order-none xl:col-span-8 xl:row-span-2 xl:row-start-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Subjects</h2>
            <Link
              href="/roadmaps/complete-placement-roadmap"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5CFF] hover:underline dark:text-blue-400"
            >
              View Roadmap <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.subjects.map((subj) => {
              const pct = Math.round(subj.completion_percentage ?? 0);
              const totTopics = subj.total_topics ?? 0;
              const compTopics = subj.completed_topics ?? 0;
              const thumbnail = getCourseThumbnail(subj.slug, subj.thumbnail_url);

              return (
                <Link key={subj.id} href={`/subjects/${subj.slug}`}>
                  <div
                    className={`group flex h-full flex-col justify-between overflow-hidden transition-all hover:border-[#0B5CFF]/40 hover:shadow-md ${cardSurface}`}
                  >
                    <div>
                      {thumbnail && (
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                          <Image
                            src={thumbnail}
                            alt={subj.title}
                            fill
                            unoptimized
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      )}
                      <div className="p-4 pb-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FF] dark:bg-[#0B5CFF]/15">
                              <SubjectBadgeIcon icon={subj.icon} />
                            </span>
                            <span className="truncate text-[14.5px] font-bold text-slate-900 dark:text-white">
                              {shortSubjectName(subj.title)}
                            </span>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5" />
                        </div>
                        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                          {subj.description}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 p-4 pt-3.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5EBF2] dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-[#0B5CFF] transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                          {pct}%
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        <span>
                          {compTopics} / {totTopics} topics completed
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Quick Stats */}
          <div className={`mt-2 p-5 ${cardSurface}`}>
            <div className="text-sm font-bold text-slate-900 dark:text-white">Quick Stats</div>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0B5CFF] dark:bg-[#0B5CFF]/15 dark:text-blue-400">
                  <Target className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white">
                    {data.progress.completed_topics}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Topics Completed
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0B5CFF] dark:bg-[#0B5CFF]/15 dark:text-blue-400">
                  <Code2 className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white">
                    {data.progress.problems_solved ?? data.progress.completed_resources}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Problems Solved
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0B5CFF] dark:bg-[#0B5CFF]/15 dark:text-blue-400">
                  <BookOpen className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white">
                    {data.progress.notes_saved ?? 0}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Notes Saved</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-950/40">
                  <Flame className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white">
                    {data.progress.day_streak ?? 0}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Day Streak</div>
                </div>
              </div>
            </div>
          </div>

          {/* Continue Learning */}
          {data.continue_learning.length > 0 && (
            <div className={`p-5 ${cardSurface}`}>
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  Continue Learning
                </div>
                <Link
                  href="/subjects"
                  className="text-xs font-semibold text-[#0B5CFF] hover:underline dark:text-blue-400"
                >
                  All subjects
                </Link>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {data.continue_learning.slice(0, 4).map((item) => (
                  <Link
                    key={item.resource_id}
                    href={`/subjects/${item.subject_slug}`}
                    className="flex items-center justify-between rounded-xl border border-[#E5EBF2] bg-[#F8FAFC] px-3 py-2.5 text-xs transition hover:border-[#0B5CFF]/40 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-800 dark:text-slate-100">
                        {item.resource_title}
                      </div>
                      <div className="truncate text-slate-500 dark:text-slate-400">
                        {shortSubjectName(item.subject_title)} · {item.topic_title}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Today's Plan + Activity Heatmap Right Rail */}
        <div className="order-3 space-y-6 xl:order-none xl:col-span-4 xl:col-start-9 xl:row-start-2">
          {/* Today's Plan */}
          <div className={`p-5 ${cardSurface}`}>
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-bold text-slate-900 dark:text-white">
                Today&apos;s Plan
              </span>
              <span className="rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-xs font-semibold text-[#0B5CFF] dark:bg-[#0B5CFF]/20 dark:text-blue-300">
                {planCompletedCount} of {planTasks.length} done
              </span>
            </div>

            <div className="mt-4 space-y-3">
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
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] bg-[#0B5CFF] text-white">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                    )}
                    <span
                      className={`truncate text-[13px] ${
                        task.is_completed
                          ? "font-medium text-slate-900 dark:text-slate-200"
                          : "text-slate-600 dark:text-slate-300"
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
                    <Trash2 className="h-3.5 w-3.5 text-slate-400 hover:text-destructive" />
                  </button>
                </div>
              ))}
            </div>

            {addingTask ? (
              <form
                className="mt-4 flex gap-2"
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
                  className="rounded-lg bg-[#0B5CFF] px-3 text-xs font-semibold text-white hover:bg-[#094AD1]"
                >
                  Add
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingTask(true)}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0B5CFF] hover:underline dark:text-blue-400"
              >
                <Plus className="h-3.5 w-3.5" /> Add study goal
              </button>
            )}
          </div>

          {/* Your Activity Heatmap */}
          <div className={`p-5 ${cardSurface}`}>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-[15px] font-bold text-slate-900 dark:text-white">
                Your Activity{" "}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  (Last 1 Year)
                </span>
              </div>
              <Link
                href="/progress"
                className="text-xs font-semibold text-[#0B5CFF] hover:underline dark:text-blue-400"
              >
                Details
              </Link>
            </div>
            <ActivityHeatmap data={data.heatmap} />
          </div>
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
