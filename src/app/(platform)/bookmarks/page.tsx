"use client";

import Link from "next/link";
import { Bookmark, Code2, Briefcase } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLearningStore } from "@/stores/use-learning-store";
import { mockProblems } from "@/mocks/problems";
import { mockInterviewQuestions } from "@/mocks/interview";

export default function BookmarksPage() {
  const { bookmarkedProblemSlugs, bookmarkedInterviewIds } =
    useLearningStore();

  const savedProblems = mockProblems.filter((p) =>
    bookmarkedProblemSlugs.includes(p.slug)
  );
  const savedQuestions = mockInterviewQuestions.filter((q) =>
    bookmarkedInterviewIds.includes(q.id)
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Bookmarks
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Quick access to your saved coding problems and interview questions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Code2 className="h-4 w-4 text-primary" />
              Saved Problems ({savedProblems.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {savedProblems.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No bookmarked problems yet.
              </p>
            ) : (
              savedProblems.map((p) => (
                <Link
                  key={p.id}
                  href={`/practice/${p.slug}`}
                  className="flex items-center justify-between rounded-lg border border-border p-3 text-sm hover:border-primary/50"
                >
                  <span>{p.title}</span>
                  <Bookmark className="h-4 w-4 fill-primary text-primary" />
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Briefcase className="h-4 w-4 text-primary" />
              Saved Interview Q&amp;A ({savedQuestions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {savedQuestions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No bookmarked interview questions yet.
              </p>
            ) : (
              savedQuestions.map((q) => (
                <Link
                  key={q.id}
                  href="/interview-preparation"
                  className="block rounded-lg border border-border p-3 text-sm hover:border-primary/50"
                >
                  {q.question}
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
