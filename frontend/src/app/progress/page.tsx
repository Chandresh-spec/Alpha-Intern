"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { learningService } from "@/services/learning";
import { ProtectedGuard } from "@/components/layout/ProtectedGuard";
import { ActivityHeatmap } from "@/components/learning/ActivityHeatmap";
import { ProgressChart } from "@/components/learning/ProgressChart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress, Skeleton } from "@/components/ui/progress";

function ProgressContent() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState<number | undefined>(undefined);

  const progressQuery = useQuery({
    queryKey: ["progress"],
    queryFn: learningService.getOverallProgress,
  });

  const heatmapQuery = useQuery({
    queryKey: ["heatmap", year ?? "rolling"],
    queryFn: () => learningService.getHeatmap(year),
  });

  if (progressQuery.isLoading || heatmapQuery.isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const prog = progressQuery.data;
  const heatmap = heatmapQuery.data;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Learning Progress &amp; Consistency</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Real-time completion analytics calculated from required learning resources
        </p>
      </div>

      {prog && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Overall Completion</CardDescription>
                <CardTitle className="text-3xl">{prog.overall_completion_percentage}%</CardTitle>
              </CardHeader>
              <CardContent>
                <Progress value={prog.overall_completion_percentage} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Completed Resources</CardDescription>
                <CardTitle className="text-3xl">
                  {prog.completed_resources} / {prog.total_resources}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Completed Topics</CardDescription>
                <CardTitle className="text-3xl">
                  {prog.completed_topics} / {prog.total_topics}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Subject Completion Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <ProgressChart subjects={prog.subject_progress} />
            </CardContent>
          </Card>
        </>
      )}

      {heatmap && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Activity Heatmap</CardTitle>
              <CardDescription>Recorded daily completions</CardDescription>
            </div>
            <select
              aria-label="Select heatmap period"
              className="rounded-md border bg-background px-3 py-1.5 text-sm"
              value={year ?? "rolling"}
              onChange={(e) =>
                setYear(e.target.value === "rolling" ? undefined : Number(e.target.value))
              }
            >
              <option value="rolling">Last 365 days</option>
              <option value={currentYear}>{currentYear}</option>
              <option value={currentYear - 1}>{currentYear - 1}</option>
            </select>
          </CardHeader>
          <CardContent>
            <ActivityHeatmap data={heatmap} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function ProgressPage() {
  return (
    <ProtectedGuard>
      <ProgressContent />
    </ProtectedGuard>
  );
}
