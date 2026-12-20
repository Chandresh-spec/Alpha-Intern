"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Code2,
  ExternalLink,
  FileText,
  PlayCircle,
  Square,
  X,
} from "lucide-react";
import { learningService } from "@/services/learning";
import { ProtectedGuard } from "@/components/layout/ProtectedGuard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress, Skeleton } from "@/components/ui/progress";
import { isSafeHttpUrl } from "@/lib/utils";
import { useToast } from "@/providers/AppProviders";
import type { LearningSheetDetail, ResourceItem } from "@/types/api";

function ResourceActionLabel(type: ResourceItem["resource_type"]) {
  switch (type) {
    case "VIDEO":
      return { label: "Watch Video", icon: PlayCircle };
    case "PROBLEM":
      return { label: "Practice Problem", icon: Code2 };
    case "DOCUMENTATION":
      return { label: "Read Docs", icon: BookOpen };
    case "PDF":
    case "NOTES":
      return { label: "Open Notes / PDF", icon: FileText };
    default:
      return { label: "Open Resource", icon: ExternalLink };
  }
}

function LearningSheetContent() {
  const params = useParams<{ id: string }>();
  const sheetId = params.id;
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeVideo, setActiveVideo] = useState<ResourceItem | null>(null);
  const [resourcesExpanded, setResourcesExpanded] = useState(true);

  const { data: sheet, isLoading, isError } = useQuery({
    queryKey: ["learning-sheet", sheetId],
    queryFn: () => learningService.getLearningSheet(sheetId),
    enabled: Boolean(sheetId),
  });

  // Optimistic progress toggle with rollback on failure
  const toggleMutation = useMutation({
    mutationFn: ({ resourceId, isCompleted }: { resourceId: string; isCompleted: boolean }) =>
      learningService.setResourceCompletion(resourceId, isCompleted),
    onMutate: async ({ resourceId, isCompleted }) => {
      await queryClient.cancelQueries({ queryKey: ["learning-sheet", sheetId] });
      const previous = queryClient.getQueryData<LearningSheetDetail>(["learning-sheet", sheetId]);

      if (previous) {
        const updatedResources = previous.resources.map((r) =>
          r.id === resourceId ? { ...r, is_completed: isCompleted } : r
        );
        const totalReq = updatedResources.filter((r) => r.is_required).length;
        const completedReq = updatedResources.filter((r) => r.is_required && r.is_completed).length;
        const pct = totalReq > 0 ? Math.round((completedReq / totalReq) * 10000) / 100 : 0;

        queryClient.setQueryData<LearningSheetDetail>(["learning-sheet", sheetId], {
          ...previous,
          resources: updatedResources,
          completed_required_count: completedReq,
          total_required_count: totalReq,
          completion_percentage: pct,
        });
      }
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["learning-sheet", sheetId], context.previous);
      }
      toast({
        title: "Failed to update progress",
        description: "Reverted checkbox state.",
        variant: "destructive",
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["learning-sheet", sheetId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["progress"] });
    },
  });

  const handleOpenResource = async (res: ResourceItem) => {
    // Track access separately without falsely marking the resource complete
    learningService.recordResourceAccess(res.id).catch(() => {});

    if (res.resource_type === "VIDEO" && res.youtube_video_id) {
      setActiveVideo(res);
      return;
    }

    if (isSafeHttpUrl(res.external_url)) {
      window.open(res.external_url, "_blank", "noopener,noreferrer");
    } else {
      toast({ title: "Blocked unsafe URL", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10">
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (isError || !sheet) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center text-sm text-destructive">
        Learning sheet not found or unpublished.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
      {/* Breadcrumb Navigation */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/subjects" className="hover:text-foreground">Subjects</Link>
        <span>/</span>
        <Link href={`/subjects/${sheet.subject_slug}`} className="hover:text-foreground">
          {sheet.subject_title}
        </Link>
        {sheet.parent_topic_title && (
          <>
            <span>/</span>
            <span>{sheet.parent_topic_title}</span>
          </>
        )}
        <span>/</span>
        <span>{sheet.topic_title}</span>
        <span>/</span>
        <span className="font-medium text-foreground">{sheet.title}</span>
      </nav>

      {/* Sheet Header + Topic Completion Progress */}
      <Card>
        <CardHeader>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-primary">
                {sheet.subject_title} · {sheet.topic_title}
              </div>
              <CardTitle className="mt-1 text-2xl">{sheet.title}</CardTitle>
              {sheet.description && <CardDescription className="mt-1">{sheet.description}</CardDescription>}
            </div>
            <div className="min-w-[180px] text-right">
              <div className="text-sm font-semibold">
                {sheet.completed_required_count} / {sheet.total_required_count} completed
              </div>
              <Progress value={sheet.completion_percentage} className="mt-2" />
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Validated YouTube Video Embed Modal */}
      {activeVideo && activeVideo.youtube_video_id && (
        <Card className="border-primary/40">
          <CardHeader className="flex flex-row items-center justify-between py-3">
            <CardTitle className="text-base">{activeVideo.title}</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setActiveVideo(null)} aria-label="Close video">
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="aspect-video w-full overflow-hidden rounded-lg border bg-black">
              <iframe
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtube_video_id}`}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Expandable Accordion Section for Resources */}
      <Card>
        <CardHeader
          className="cursor-pointer select-none border-b"
          onClick={() => setResourcesExpanded((p) => !p)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold">
              {resourcesExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              <span>Sheet Resources ({sheet.resources.length})</span>
            </div>
            <span className="text-xs text-muted-foreground">{sheet.completion_percentage}% complete</span>
          </div>
        </CardHeader>

        {resourcesExpanded && (
          <CardContent className="divide-y p-0">
            {sheet.resources.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No published resources in this sheet yet.
              </div>
            ) : (
              sheet.resources.map((res) => {
                const action = ResourceActionLabel(res.resource_type);
                const ActionIcon = action.icon;

                return (
                  <div
                    key={res.id}
                    className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={res.is_completed}
                        aria-label={`Mark ${res.title} as ${res.is_completed ? "incomplete" : "completed"}`}
                        onClick={() =>
                          toggleMutation.mutate({
                            resourceId: res.id,
                            isCompleted: !res.is_completed,
                          })
                        }
                        className="mt-0.5 text-primary transition-transform hover:scale-105"
                      >
                        {res.is_completed ? (
                          <CheckSquare className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Square className="h-5 w-5 text-muted-foreground" />
                        )}
                      </button>

                      <div>
                        <div className={`font-medium ${res.is_completed ? "line-through opacity-70" : ""}`}>
                          {res.title}
                        </div>
                        {res.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground">{res.description}</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary">{res.resource_type}</Badge>
                          {res.difficulty !== "NA" && (
                            <Badge
                              variant={
                                res.difficulty === "EASY"
                                  ? "success"
                                  : res.difficulty === "HARD"
                                  ? "destructive"
                                  : "warning"
                              }
                            >
                              {res.difficulty}
                            </Badge>
                          )}
                          {res.estimated_duration_minutes && (
                            <Badge variant="outline">{res.estimated_duration_minutes} min</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenResource(res)}
                        className="gap-1.5"
                      >
                        <ActionIcon className="h-4 w-4" />
                        {action.label}
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
}

export default function LearningSheetPage() {
  return (
    <ProtectedGuard>
      <LearningSheetContent />
    </ProtectedGuard>
  );
}
