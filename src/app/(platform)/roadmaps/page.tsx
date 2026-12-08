"use client";

import Link from "next/link";
import { ArrowRight, Compass, Clock } from "lucide-react";
import { mockRoadmaps } from "@/mocks/roadmaps";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useLearningStore } from "@/stores/use-learning-store";

export default function RoadmapsPage() {
  const { completedRoadmapTopics } = useLearningStore();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Learning Roadmaps
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Follow structured career paths with milestones, courses, and capstone projects.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {mockRoadmaps.map((rm) => {
          const totalTopics = rm.phases.reduce(
            (acc, p) => acc + p.topics.length,
            0
          );
          const doneCount = rm.phases.reduce(
            (acc, p) =>
              acc +
              p.topics.filter((t) => completedRoadmapTopics.includes(t.id))
                .length,
            0
          );
          const pct = totalTopics
            ? Math.round((doneCount / totalTopics) * 100)
            : 0;

          return (
            <Link key={rm.id} href={`/roadmaps/${rm.slug}`}>
              <Card className="h-full transition-all hover:border-primary/50 hover:shadow-md">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Compass className="h-5 w-5 text-primary" />
                    <Badge variant="secondary">{rm.difficulty}</Badge>
                  </div>
                  <CardTitle className="mt-3 text-lg">{rm.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {rm.description}
                  </p>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>
                        {doneCount} / {totalTopics} topics
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <Progress value={pct} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      ~{rm.estimatedWeeks} weeks
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-primary">
                      Open Roadmap <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
