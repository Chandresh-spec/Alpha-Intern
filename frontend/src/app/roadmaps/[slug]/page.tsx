"use client";

import React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Code2,
  Compass,
  Flag,
  Layers,
  Map as MapIcon,
  RotateCcw,
  Target,
  Zap,
} from "lucide-react";
import { learningService } from "@/services/learning";
import { useCurrentUser } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { useToast } from "@/providers/AppProviders";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/progress";

export default function RoadmapDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: user } = useCurrentUser();

  const { data: roadmap, isLoading, isError } = useQuery({
    queryKey: ["roadmap", slug],
    queryFn: () => learningService.getRoadmapDetail(slug),
    enabled: Boolean(slug),
  });

  const stepMutation = useMutation({
    mutationFn: ({ stepId, isCompleted }: { stepId: string; isCompleted: boolean }) =>
      learningService.setRoadmapStepProgress(stepId, isCompleted),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["roadmap", slug] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: () => {
      toast({ title: "Sign in to update manual milestone progress", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1360px] space-y-6">
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (isError || !roadmap) {
    return (
      <div className="p-10 text-center text-sm text-destructive">
        Roadmap not found.
      </div>
    );
  }

  const completedCount = roadmap.steps.filter((s) => s.is_completed).length;
  const inProgressCount = roadmap.steps.filter(
    (s) => !s.is_completed && s.completion_percentage > 0
  ).length;
  const notStartedCount = roadmap.steps.length - completedCount - inProgressCount;
  const nextUpStep =
    roadmap.steps.find((s) => !s.is_completed && s.completion_percentage > 0) ||
    roadmap.steps.find((s) => !s.is_completed);

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{roadmap.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{roadmap.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/roadmaps">
            <Button variant="outline" size="sm">
              All Roadmaps
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={async () => {
              if (!user) {
                router.push("/login");
                return;
              }
              const manualDone = roadmap.steps.filter((s) => !s.has_linked_target && s.is_completed);
              for (const s of manualDone) {
                await learningService.setRoadmapStepProgress(s.id, false);
              }
              queryClient.invalidateQueries({ queryKey: ["roadmap", slug] });
              toast({ title: "Manual roadmap milestones reset" });
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Progress
          </Button>
        </div>
      </div>

      {/* Overall Roadmap Progress Card */}
      <Card className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-[#5B4EF5] dark:bg-indigo-950/60">
            <Target className="h-5 w-5" />
          </span>
          <div>
            <div className="font-bold">Your Roadmap Progress</div>
            <div className="text-xs text-muted-foreground">
              Overall completion across all learning stages
            </div>
          </div>
        </div>

        <div className="flex flex-1 items-center gap-4 sm:max-w-md">
          <div>
            <div className="text-xl font-bold text-[#5B4EF5]">
              {Math.round(roadmap.completion_percentage)}%
            </div>
            <div className="text-[11px] text-muted-foreground">
              {completedCount} of {roadmap.total_steps} stages completed
            </div>
          </div>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#5B4EF5] to-[#7B6EFF] transition-all"
              style={{ width: `${roadmap.completion_percentage}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Main 2-Column Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Vertical Timeline Learning Stages */}
        <Card className="p-6 lg:col-span-8">
          <div className="mb-5">
            <h2 className="text-lg font-bold">Learning Stages</h2>
            <p className="text-xs text-muted-foreground">
              A structured journey from fundamentals to placement readiness.
            </p>
          </div>

          <div className="relative space-y-3 pl-9">
            {/* Vertical Timeline Line */}
            <div className="absolute bottom-6 left-[13px] top-6 w-0.5 bg-slate-200 dark:bg-slate-800" />

            {roadmap.steps.map((step, index) => {
              const isCompleted = step.is_completed;
              const isInProgress = !isCompleted && step.completion_percentage > 0;

              return (
                <div key={step.id} className="relative">
                  {/* Timeline Node */}
                  <div
                    className={cn(
                      "absolute -left-9 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border-2 bg-card",
                      isCompleted
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : isInProgress
                        ? "border-[#5B4EF5] bg-[#5B4EF5] text-white"
                        : "border-slate-300 bg-card text-transparent dark:border-slate-700"
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : isInProgress ? (
                      <span className="h-2 w-2 rounded-full bg-white" />
                    ) : null}
                  </div>

                  {/* Stage Card */}
                  <div
                    className={cn(
                      "flex flex-col justify-between gap-3 rounded-xl border p-4 transition-all sm:flex-row sm:items-center",
                      isCompleted
                        ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/40 dark:bg-emerald-950/20"
                        : isInProgress
                        ? "border-[#5B4EF5]/50 bg-[#F5F4FF] dark:border-indigo-500/40 dark:bg-indigo-950/30"
                        : "bg-card hover:border-slate-300"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#5B4EF5] shadow-sm dark:bg-slate-900">
                        {step.has_linked_target ? (
                          <Code2 className="h-4 w-4" />
                        ) : (
                          <Layers className="h-4 w-4" />
                        )}
                      </span>
                      <div>
                        <div className="text-sm font-bold">
                          {index + 1}. {step.title}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {step.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Completed
                        </span>
                      ) : isInProgress ? (
                        <span className="rounded-full bg-[#E8E6FF] px-2.5 py-1 text-[11px] font-semibold text-[#5B4EF5] dark:bg-indigo-950 dark:text-indigo-300">
                          In Progress ({Math.round(step.completion_percentage)}%)
                        </span>
                      ) : (
                        <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                          Not Started
                        </span>
                      )}

                      {step.has_linked_target && step.target_url ? (
                        <Link
                          href={step.target_url}
                          aria-label={`Open ${step.title}`}
                          className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (!user) {
                              router.push("/login");
                              return;
                            }
                            stepMutation.mutate({
                              stepId: step.id,
                              isCompleted: !isCompleted,
                            });
                          }}
                          className="rounded-md border bg-card px-2.5 py-1 text-xs font-medium hover:bg-accent"
                        >
                          {isCompleted ? "Undo" : "Mark Done"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Right Overview, Milestones & Next Up */}
        <div className="space-y-5 lg:col-span-4">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-sm font-bold">
              <MapIcon className="h-4 w-4 text-[#5B4EF5]" /> Roadmap Overview
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total Stages</span>
                <span className="font-bold">{roadmap.total_steps}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Completed</span>
                <span className="font-bold text-emerald-600">{completedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">In Progress</span>
                <span className="font-bold text-[#5B4EF5]">{inProgressCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Not Started</span>
                <span className="font-bold">{notStartedCount}</span>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm font-bold">
                <Flag className="h-4 w-4 text-[#5B4EF5]" /> Key Milestones
              </span>
              <span className="text-xs font-semibold text-muted-foreground">
                {completedCount} / {roadmap.total_steps}
              </span>
            </div>
            <div className="mt-4 space-y-2.5">
              {roadmap.steps.slice(0, 5).map((step) => (
                <div key={step.id} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    {step.is_completed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : step.completion_percentage > 0 ? (
                      <Compass className="h-4 w-4 shrink-0 text-[#5B4EF5]" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                    )}
                    <span className="truncate font-medium">{step.title}</span>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      step.is_completed
                        ? "bg-emerald-100 text-emerald-700"
                        : step.completion_percentage > 0
                        ? "bg-[#E8E6FF] text-[#5B4EF5]"
                        : "bg-secondary text-muted-foreground"
                    )}
                  >
                    {step.is_completed
                      ? "Done"
                      : step.completion_percentage > 0
                      ? "In Progress"
                      : "Pending"}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {nextUpStep && (
            <Card className="p-5">
              <div className="flex items-center gap-1.5 text-sm font-bold">
                <Zap className="h-4 w-4 text-[#5B4EF5]" /> Next Up
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold">Continue {nextUpStep.title}</div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                    {nextUpStep.description}
                  </p>
                </div>
                {nextUpStep.target_url ? (
                  <Link href={nextUpStep.target_url}>
                    <Button size="icon" className="shrink-0 bg-[#5B4EF5] hover:bg-[#493CE0]">
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                ) : (
                  <Button
                    size="icon"
                    className="shrink-0 bg-[#5B4EF5] hover:bg-[#493CE0]"
                    onClick={() => {
                      if (!user) {
                        router.push("/login");
                        return;
                      }
                      stepMutation.mutate({ stepId: nextUpStep.id, isCompleted: true });
                    }}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <div className="mt-4 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-[#5B4EF5]"
                    style={{ width: `${nextUpStep.completion_percentage}%` }}
                  />
                </div>
                <span className="text-xs font-semibold text-muted-foreground">
                  {Math.round(nextUpStep.completion_percentage)}%
                </span>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
