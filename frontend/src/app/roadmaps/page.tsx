"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock, Compass } from "lucide-react";
import { learningService } from "@/services/learning";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/progress";

export default function RoadmapsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["roadmaps"],
    queryFn: learningService.getRoadmaps,
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Placement Roadmaps</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Follow ordered preparation milestones synced automatically with your learning progress
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {(data?.results || []).map((rm) => (
            <Link key={rm.id} href={`/roadmaps/${rm.slug}`}>
              <Card className="flex h-full flex-col justify-between transition-all hover:border-primary/50 hover:shadow-md">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Compass className="h-6 w-6 text-primary" />
                    <Badge variant="outline" className="gap-1">
                      <Clock className="h-3 w-3" /> {rm.estimated_duration || "Self-paced"}
                    </Badge>
                  </div>
                  <CardTitle className="mt-3">{rm.title}</CardTitle>
                  <CardDescription>{rm.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{rm.steps_count} stages</span>
                  <span className="inline-flex items-center font-medium text-primary">
                    View Roadmap <ArrowRight className="ml-1 h-4 w-4" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
