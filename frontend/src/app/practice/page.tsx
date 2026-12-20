"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink } from "lucide-react";
import { learningService } from "@/services/learning";
import { useCurrentUser } from "@/hooks/useAuth";
import { cn, isSafeHttpUrl } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/progress";

export default function PracticePage() {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const [difficulty, setDifficulty] = useState("");

  const params = difficulty ? `?difficulty=${difficulty}` : "";
  const { data, isLoading } = useQuery({
    queryKey: ["practice-problems", difficulty],
    queryFn: () => learningService.getPracticeProblems(params),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      learningService.setResourceCompletion(id, done),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["practice-problems"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Practice Problem Tracker</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Curated coding problems across all published subjects
          </p>
        </div>
        <select
          aria-label="Filter difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-lg border bg-card px-3 py-2 text-sm font-medium"
        >
          <option value="">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Problem</th>
                  <th className="px-4 py-3">Subject &amp; Topic</th>
                  <th className="px-4 py-3">Difficulty</th>
                  <th className="px-4 py-3">Link</th>
                  <th className="px-4 py-3 text-center">Done</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(data?.results || []).map((p) => (
                  <tr key={p.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium">{p.title}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {p.subject_title} · {p.topic_title}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 text-xs font-semibold",
                          p.difficulty === "EASY"
                            ? "bg-emerald-100 text-emerald-700"
                            : p.difficulty === "HARD"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-amber-100 text-amber-700"
                        )}
                      >
                        {p.difficulty}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (user) learningService.recordResourceAccess(p.id).catch(() => {});
                          if (isSafeHttpUrl(p.external_url)) {
                            window.open(p.external_url, "_blank", "noopener,noreferrer");
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B4EF5] hover:underline"
                      >
                        Solve <ExternalLink className="h-3 w-3" />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          user && toggleMutation.mutate({ id: p.id, done: !p.is_completed })
                        }
                        className={cn(
                          "mx-auto flex h-5 w-5 items-center justify-center rounded border",
                          p.is_completed
                            ? "border-[#5B4EF5] bg-[#5B4EF5] text-white"
                            : "border-slate-300 bg-background"
                        )}
                      >
                        {p.is_completed && <Check className="h-3.5 w-3.5" />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
