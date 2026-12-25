"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  Home,
  Layers,
  ListChecks,
  PlayCircle,
  Target,
  X,
} from "lucide-react";
import { learningService } from "@/services/learning";
import { getCourseThumbnail } from "@/lib/temp-course-images";
import { useCurrentUser } from "@/hooks/useAuth";
import { isSafeHttpUrl, cn } from "@/lib/utils";
import { useToast } from "@/providers/AppProviders";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/progress";
import type { SubjectLearningSheetResponse, SubjectSheetResource } from "@/types/api";

type SheetTab = "overview" | "sheet" | "problems" | "notes" | "videos";

function DonutProgress({ percentage }: { percentage: number }) {
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percentage));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 68 68">
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx="34"
          cy="34"
          r={radius}
          fill="none"
          stroke="#5B4EF5"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-sm font-bold">{Math.round(clamped)}%</span>
    </div>
  );
}

export default function SubjectSheetPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: user } = useCurrentUser();

  const [activeTab, setActiveTab] = useState<SheetTab>("sheet");
  const [filterMode, setFilterMode] = useState<"all" | "completed" | "pending">("all");
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [activeVideo, setActiveVideo] = useState<SubjectSheetResource | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["subject-sheet", slug],
    queryFn: () => learningService.getSubjectSheet(slug),
    enabled: Boolean(slug),
  });

  const toggleCompletionMutation = useMutation({
    mutationFn: ({ resourceId, isCompleted }: { resourceId: string; isCompleted: boolean }) =>
      learningService.setResourceCompletion(resourceId, isCompleted),
    onMutate: async ({ resourceId, isCompleted }) => {
      await queryClient.cancelQueries({ queryKey: ["subject-sheet", slug] });
      const prev = queryClient.getQueryData<SubjectLearningSheetResponse>(["subject-sheet", slug]);
      if (prev) {
        const nextTopics = prev.topics.map((t) => {
          const nextRes = t.resources.map((r) =>
            r.id === resourceId ? { ...r, is_completed: isCompleted } : r
          );
          const req = nextRes.filter((r) => r.is_required);
          const comp = req.filter((r) => r.is_completed).length;
          return {
            ...t,
            resources: nextRes,
            completed_required: comp,
            total_required: req.length,
            completion_percentage: req.length ? Math.round((comp / req.length) * 100) : 0,
            is_completed: req.length > 0 && comp === req.length,
          };
        });
        const compTopics = nextTopics.filter((t) => t.is_completed).length;
        const totalRes = nextTopics.reduce((acc, t) => acc + t.total_required, 0);
        const compRes = nextTopics.reduce((acc, t) => acc + t.completed_required, 0);
        queryClient.setQueryData<SubjectLearningSheetResponse>(["subject-sheet", slug], {
          ...prev,
          topics: nextTopics,
          stats: {
            ...prev.stats,
            completed_topics: compTopics,
            pending_topics: Math.max(0, nextTopics.length - compTopics),
            completed_resources: compRes,
            total_resources: totalRes,
            completion_percentage: totalRes ? Math.round((compRes / totalRes) * 100) : 0,
          },
        });
      }
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(["subject-sheet", slug], ctx.prev);
      }
      toast({
        title: user ? "Unable to update progress" : "Please sign in to save progress",
        variant: "destructive",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["subject-sheet", slug] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["progress"] });
    },
  });

  const bookmarkMutation = useMutation({
    mutationFn: (resourceId: string) => learningService.toggleBookmark(resourceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["subject-sheet", slug] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
    },
  });

  const handleOpenResource = (res: SubjectSheetResource) => {
    if (user) {
      learningService.recordResourceAccess(res.id).catch(() => {});
    }
    if (res.resource_type === "VIDEO" && res.youtube_video_id) {
      setActiveVideo(res);
      return;
    }
    if (isSafeHttpUrl(res.external_url)) {
      window.open(res.external_url, "_blank", "noopener,noreferrer");
    } else {
      toast({ title: "Invalid external URL", variant: "destructive" });
    }
  };

  const filteredTopics = useMemo(() => {
    const list = data?.topics || [];
    return list
      .filter((t) => {
        if (filterMode === "completed") return t.is_completed;
        if (filterMode === "pending") return !t.is_completed;
        return true;
      })
      .map((t) => {
        let resources = t.resources;
        if (activeTab === "problems") {
          resources = resources.filter((r) => r.resource_type === "PROBLEM");
        } else if (activeTab === "notes") {
          resources = resources.filter((r) =>
            ["NOTES", "DOCUMENTATION", "PDF"].includes(r.resource_type)
          );
        } else if (activeTab === "videos") {
          resources = resources.filter((r) => r.resource_type === "VIDEO");
        }
        return { ...t, resources };
      })
      .filter((t) => activeTab === "sheet" || activeTab === "overview" || t.resources.length > 0);
  }, [data, filterMode, activeTab]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1360px] space-y-6">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="p-10 text-center text-sm text-destructive">
        Subject not found or unpublished.
      </div>
    );
  }

  const { subject, stats } = data;
  const courseThumbnail = getCourseThumbnail(subject.slug, subject.thumbnail_url);

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground">
          <Home className="h-3.5 w-3.5" />
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/subjects" className="hover:text-foreground">
          Learning
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span>{subject.title}</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-semibold text-foreground">Learning Sheet</span>
      </nav>

      {/* Title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#5B4EF5] dark:bg-indigo-950/60">
            <Code2 className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {subject.title} Learning Sheet
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{subject.description}</p>
          </div>
        </div>
        {courseThumbnail && (
          <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border bg-slate-100 shadow-sm sm:w-52 dark:bg-slate-800">
            <Image
              src={courseThumbnail}
              alt={subject.title}
              fill
              unoptimized
              sizes="(max-width: 640px) 100vw, 208px"
              className="object-cover object-center"
            />
          </div>
        )}
      </div>

      {/* Progress Strip */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="flex items-center gap-5 p-5 lg:col-span-7">
          <DonutProgress percentage={stats.completion_percentage} />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="font-bold">{subject.title} Progress</div>
            <div className="text-xs text-muted-foreground">
              {stats.completed_resources} of {stats.total_resources} required resources completed
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#5B4EF5] to-[#7B6EFF] transition-all"
                style={{ width: `${stats.completion_percentage}%` }}
              />
            </div>
          </div>
        </Card>

        <Card className="grid grid-cols-3 divide-x p-5 lg:col-span-5">
          <div className="flex items-center gap-3 pr-3">
            <BarChart3 className="h-5 w-5 text-[#5B4EF5]" />
            <div>
              <div className="text-xl font-bold">{stats.total_topics}</div>
              <div className="text-xs text-muted-foreground">Total Topics</div>
            </div>
          </div>
          <div className="flex items-center gap-3 px-4">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            <div>
              <div className="text-xl font-bold">{stats.completed_topics}</div>
              <div className="text-xs text-muted-foreground">Completed</div>
            </div>
          </div>
          <div className="flex items-center gap-3 pl-4">
            <Clock className="h-5 w-5 text-[#5B4EF5]" />
            <div>
              <div className="text-xl font-bold">{stats.pending_topics}</div>
              <div className="text-xs text-muted-foreground">Pending</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Embedded YouTube Player Modal */}
      {activeVideo && activeVideo.youtube_video_id && (
        <Card className="border-[#5B4EF5]/40 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-semibold">{activeVideo.title}</div>
            <Button variant="ghost" size="icon" onClick={() => setActiveVideo(null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="aspect-video w-full overflow-hidden rounded-xl border bg-black">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtube_video_id}`}
              title={activeVideo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </Card>
      )}

      {/* 2-Column Sheet Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Sub-navigation + How to use */}
        <div className="space-y-4 lg:col-span-3">
          <Card className="p-2">
            {(
              [
                { id: "overview", label: "Overview", icon: ListChecks },
                { id: "sheet", label: "Learning Sheet", icon: BookOpen },
                { id: "problems", label: "Problem Tracker", icon: Code2 },
                { id: "notes", label: "Revision Notes", icon: FileText },
                { id: "videos", label: "Video Lessons", icon: Layers },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
                    activeTab === tab.id
                      ? "bg-[#EEF0FF] font-semibold text-[#5B4EF5] dark:bg-indigo-950/60"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </Card>

          <div className="rounded-2xl border border-indigo-200/70 bg-[#F4F3FF] p-5 dark:border-indigo-500/20 dark:bg-indigo-950/30">
            <div className="flex items-center gap-2 font-bold text-[#3B33A6] dark:text-indigo-200">
              <Target className="h-4 w-4 text-[#5B4EF5]" />
              How to use this sheet?
            </div>
            <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li>• Go topic by topic in order.</li>
              <li>• Watch the video for concept clarity.</li>
              <li>• Solve the curated practice problems.</li>
              <li>• Read or bookmark revision notes.</li>
              <li>• Check &ldquo;Done&rdquo; only after completing it.</li>
            </ul>
          </div>
        </div>

        {/* Right Topic List Accordions */}
        <div className="lg:col-span-9">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
              <div>
                <h2 className="text-lg font-bold">Topic List</h2>
                <p className="text-xs text-muted-foreground">
                  Structured topics with curated problems, videos, and notes.
                </p>
              </div>
              <select
                aria-label="Filter topics"
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value as "all" | "completed" | "pending")}
                className="rounded-lg border bg-background px-3 py-1.5 text-xs font-medium"
              >
                <option value="all">All Topics</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
              </select>
            </div>

            <div className="space-y-3">
              {filteredTopics.length === 0 ? (
                <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  No topics match this filter.
                </div>
              ) : (
                filteredTopics.map((topic, tIdx) => {
                  const isOpen = expandedTopics[topic.id] ?? tIdx === 0;
                  return (
                    <div key={topic.id} className="overflow-hidden rounded-xl border bg-background">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTopics((prev) => ({
                            ...prev,
                            [topic.id]: !isOpen,
                          }))
                        }
                        className="flex w-full flex-wrap items-center justify-between gap-3 bg-card px-4 py-3.5 text-left hover:bg-accent/30"
                      >
                        <div className="flex items-center gap-2 font-bold">
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span>
                            {tIdx + 1}. {topic.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {topic.completed_required} / {topic.total_required} Completed
                          </span>
                          <div className="hidden h-2 w-24 overflow-hidden rounded-full bg-slate-200 sm:block dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-[#5B4EF5]"
                              style={{ width: `${topic.completion_percentage}%` }}
                            />
                          </div>
                          <span className="w-9 text-right text-xs font-bold">
                            {Math.round(topic.completion_percentage)}%
                          </span>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="overflow-x-auto border-t">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b bg-muted/40 text-muted-foreground">
                              <tr>
                                <th className="px-4 py-2.5 font-semibold">#</th>
                                <th className="px-4 py-2.5 font-semibold">Resource</th>
                                <th className="px-4 py-2.5 font-semibold">Type / Difficulty</th>
                                <th className="px-4 py-2.5 font-semibold">Action</th>
                                <th className="px-4 py-2.5 text-center font-semibold">Save</th>
                                <th className="px-4 py-2.5 text-center font-semibold">Done</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {topic.resources.map((res, rIdx) => (
                                <tr key={res.id} className="hover:bg-muted/20">
                                  <td className="px-4 py-3 font-medium text-muted-foreground">
                                    {tIdx + 1}.{rIdx + 1}
                                  </td>
                                  <td className="px-4 py-3 font-medium">
                                    <span className={res.is_completed ? "line-through opacity-70" : ""}>
                                      {res.title}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3">
                                    <span className="rounded bg-secondary px-2 py-0.5 text-[11px] font-medium">
                                      {res.resource_type}
                                    </span>
                                    {res.difficulty !== "NA" && (
                                      <span
                                        className={cn(
                                          "ml-1.5 rounded px-2 py-0.5 text-[11px] font-semibold",
                                          res.difficulty === "EASY"
                                            ? "bg-emerald-100 text-emerald-700"
                                            : res.difficulty === "HARD"
                                            ? "bg-rose-100 text-rose-700"
                                            : "bg-amber-100 text-amber-700"
                                        )}
                                      >
                                        {res.difficulty}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-4 py-3">
                                    <button
                                      type="button"
                                      onClick={() => handleOpenResource(res)}
                                      className="inline-flex items-center gap-1 font-semibold text-[#5B4EF5] hover:underline"
                                    >
                                      {res.resource_type === "VIDEO" ? (
                                        <>
                                          <PlayCircle className="h-3.5 w-3.5" />
                                          Watch{res.estimated_duration_minutes ? ` (${res.estimated_duration_minutes} min)` : ""}
                                        </>
                                      ) : res.resource_type === "PROBLEM" ? (
                                        <>
                                          Practice <ExternalLink className="h-3 w-3" />
                                        </>
                                      ) : (
                                        <>
                                          Notes <ExternalLink className="h-3 w-3" />
                                        </>
                                      )}
                                    </button>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <button
                                      type="button"
                                      aria-label={`Bookmark ${res.title}`}
                                      onClick={() => {
                                        if (!user) {
                                          router.push("/login");
                                          return;
                                        }
                                        bookmarkMutation.mutate(res.id);
                                      }}
                                      className="text-muted-foreground hover:text-[#5B4EF5]"
                                    >
                                      <Bookmark
                                        className={cn(
                                          "mx-auto h-4 w-4",
                                          res.is_bookmarked && "fill-[#5B4EF5] text-[#5B4EF5]"
                                        )}
                                      />
                                    </button>
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <button
                                      type="button"
                                      role="checkbox"
                                      aria-checked={res.is_completed}
                                      aria-label={`Mark ${res.title} done`}
                                      onClick={() => {
                                        if (!user) {
                                          router.push("/login");
                                          return;
                                        }
                                        toggleCompletionMutation.mutate({
                                          resourceId: res.id,
                                          isCompleted: !res.is_completed,
                                        });
                                      }}
                                      className={cn(
                                        "mx-auto flex h-5 w-5 items-center justify-center rounded border transition-colors",
                                        res.is_completed
                                          ? "border-[#5B4EF5] bg-[#5B4EF5] text-white"
                                          : "border-slate-300 bg-background hover:border-[#5B4EF5]"
                                      )}
                                    >
                                      {res.is_completed && <Check className="h-3.5 w-3.5" />}
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
