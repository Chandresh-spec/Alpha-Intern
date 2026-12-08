"use client";

import * as React from "react";
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
} from "lucide-react";
import {
  INTERVIEW_CATEGORIES,
  mockInterviewQuestions,
} from "@/mocks/interview";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLearningStore } from "@/stores/use-learning-store";
import { cn } from "@/lib/utils";

export default function InterviewPreparationPage() {
  const [category, setCategory] = React.useState("All");
  const [openIds, setOpenIds] = React.useState<Record<string, boolean>>({
    "iq-1": true,
  });

  const {
    completedInterviewIds,
    bookmarkedInterviewIds,
    toggleInterviewCompleted,
    toggleInterviewBookmarked,
  } = useLearningStore();

  const filtered = mockInterviewQuestions.filter(
    (q) => category === "All" || q.category === category
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Interview Preparation
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Curated technical &amp; behavioral questions across Python, SQL, OS,
          DBMS, Networks, and System Design.
        </p>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory("All")}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
            category === "All"
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
          )}
        >
          All
        </button>
        {INTERVIEW_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              category === cat
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Questions List */}
      <div className="space-y-3">
        {filtered.map((q) => {
          const isOpen = !!openIds[q.id];
          const done = completedInterviewIds.includes(q.id);
          const saved = bookmarkedInterviewIds.includes(q.id);

          return (
            <Card key={q.id} className="overflow-hidden">
              <div className="flex items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-3 flex-1">
                  <button
                    type="button"
                    onClick={() => toggleInterviewCompleted(q.id)}
                    aria-label="Mark question reviewed"
                    className="mt-0.5 cursor-pointer"
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5 text-muted-foreground" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenIds((p) => ({ ...p, [q.id]: !p[q.id] }))
                    }
                    className="text-left flex-1 space-y-1.5 cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{q.category}</Badge>
                      <Badge
                        variant={
                          q.difficulty === "Easy"
                            ? "success"
                            : q.difficulty === "Medium"
                            ? "warning"
                            : "destructive"
                        }
                      >
                        {q.difficulty}
                      </Badge>
                    </div>
                    <p className="font-medium text-sm sm:text-base">
                      {q.question}
                    </p>
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleInterviewBookmarked(q.id)}
                    aria-label="Bookmark question"
                    className="rounded p-1.5 hover:bg-secondary cursor-pointer"
                  >
                    <Bookmark
                      className={cn(
                        "h-4 w-4",
                        saved
                          ? "fill-primary text-primary"
                          : "text-muted-foreground"
                      )}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenIds((p) => ({ ...p, [q.id]: !p[q.id] }))
                    }
                    aria-label="Toggle answer"
                    className="rounded p-1.5 hover:bg-secondary cursor-pointer"
                  >
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="border-t border-border bg-secondary/20 p-4 space-y-3 text-sm">
                  <p className="leading-relaxed text-foreground/90">
                    {q.answer}
                  </p>
                  <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                    {q.keyPoints.map((kp) => (
                      <li key={kp}>{kp}</li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
