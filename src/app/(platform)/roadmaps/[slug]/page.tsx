"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  FolderGit2,
  BookOpen,
} from "lucide-react";
import { mockRoadmaps } from "@/mocks/roadmaps";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useLearningStore } from "@/stores/use-learning-store";

export default function RoadmapDetailPage() {
  const params = useParams<{ slug: string }>();
  const roadmap = mockRoadmaps.find((r) => r.slug === params.slug);
  const { completedRoadmapTopics, toggleRoadmapTopic } = useLearningStore();

  if (!roadmap) {
    return (
      <div className="py-16 text-center space-y-4">
        <p className="text-muted-foreground">Roadmap not found.</p>
        <Link href="/roadmaps">
          <Button>Back to Roadmaps</Button>
        </Link>
      </div>
    );
  }

  const totalTopics = roadmap.phases.reduce(
    (acc, p) => acc + p.topics.length,
    0
  );
  const doneTopics = roadmap.phases.reduce(
    (acc, p) =>
      acc +
      p.topics.filter((t) => completedRoadmapTopics.includes(t.id)).length,
    0
  );
  const progressPct = totalTopics
    ? Math.round((doneTopics / totalTopics) * 100)
    : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/roadmaps"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All Roadmaps
      </Link>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{roadmap.difficulty}</Badge>
          <Badge variant="secondary">~{roadmap.estimatedWeeks} weeks</Badge>
        </div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {roadmap.title}
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          {roadmap.description}
        </p>
        <div className="flex items-center gap-3 pt-2 max-w-md">
          <Progress value={progressPct} />
          <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
            {doneTopics}/{totalTopics} ({progressPct}%)
          </span>
        </div>
      </div>

      <div className="space-y-6">
        {roadmap.phases.map((phase) => (
          <Card key={phase.id}>
            <CardHeader>
              <CardTitle className="text-lg">{phase.title}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {phase.description}
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {phase.topics.map((topic) => {
                const done = completedRoadmapTopics.includes(topic.id);
                return (
                  <div
                    key={topic.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => toggleRoadmapTopic(topic.id)}
                        aria-label={`Mark ${topic.title} as ${
                          done ? "incomplete" : "complete"
                        }`}
                        className="mt-0.5 text-primary cursor-pointer"
                      >
                        {done ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground" />
                        )}
                      </button>
                      <div className="space-y-1">
                        <p className="font-medium text-sm">{topic.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {topic.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            Assignment:
                          </span>{" "}
                          {topic.assignment}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                      <Badge variant="outline">{topic.estimatedHours}h</Badge>
                      {topic.recommendedCourseSlug && (
                        <Link href={`/courses/${topic.recommendedCourseSlug}`}>
                          <Button size="sm" variant="secondary" className="gap-1.5">
                            <BookOpen className="h-3.5 w-3.5" />
                            Course
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}

              <div className="mt-2 flex items-center gap-2 rounded-lg bg-primary/5 px-4 py-3 text-xs">
                <FolderGit2 className="h-4 w-4 text-primary shrink-0" />
                <span>
                  <strong>Phase Project:</strong> {phase.projectRecommendation}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
