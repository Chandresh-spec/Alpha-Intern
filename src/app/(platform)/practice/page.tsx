"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  Circle,
  ExternalLink,
  RotateCcw,
  Search,
} from "lucide-react";
import { DSA_TOPICS, mockProblems } from "@/mocks/problems";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useLearningStore } from "@/stores/use-learning-store";
import { cn } from "@/lib/utils";

export default function PracticeSheetPage() {
  const [search, setSearch] = React.useState("");
  const [difficulty, setDifficulty] = React.useState("All");
  const [topicFilter, setTopicFilter] = React.useState("All");

  const {
    solvedProblemSlugs,
    revisionProblemSlugs,
    bookmarkedProblemSlugs,
    toggleProblemSolved,
    toggleProblemRevision,
    toggleProblemBookmarked,
  } = useLearningStore();

  const filtered = React.useMemo(() => {
    return mockProblems.filter((p) => {
      const matchesSearch = p.title
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesDiff =
        difficulty === "All" || p.difficulty === difficulty;
      const matchesTopic = topicFilter === "All" || p.topic === topicFilter;
      return matchesSearch && matchesDiff && matchesTopic;
    });
  }, [search, difficulty, topicFilter]);

  const totalSolved = mockProblems.filter((p) =>
    solvedProblemSlugs.includes(p.slug)
  ).length;
  const overallPct = Math.round((totalSolved / mockProblems.length) * 100);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            DSA Practice Sheet
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Curated coding problems with revision tracking, editorials, and Monaco workspace.
          </p>
        </div>
        <div className="w-full sm:w-64 space-y-1.5">
          <div className="flex justify-between text-xs font-medium">
            <span>Overall Progress</span>
            <span>
              {totalSolved}/{mockProblems.length} ({overallPct}%)
            </span>
          </div>
          <Progress value={overallPct} />
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search problems..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          aria-label="Filter by topic"
          value={topicFilter}
          onChange={(e) => setTopicFilter(e.target.value)}
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="All">All Topics</option>
          {DSA_TOPICS.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="All">All Difficulties</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>
      </div>

      {/* Responsive Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-secondary/40 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 w-12">Status</th>
                <th className="px-4 py-3">Problem</th>
                <th className="px-4 py-3 hidden sm:table-cell">Topic</th>
                <th className="px-4 py-3">Difficulty</th>
                <th className="px-4 py-3 text-center">Revise</th>
                <th className="px-4 py-3 text-center">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((problem) => {
                const solved = solvedProblemSlugs.includes(problem.slug);
                const revise = revisionProblemSlugs.includes(problem.slug);
                const saved = bookmarkedProblemSlugs.includes(problem.slug);

                return (
                  <tr
                    key={problem.id}
                    className="hover:bg-secondary/20 transition-colors"
                  >
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleProblemSolved(problem.slug)}
                        aria-label={`Mark ${problem.title} as ${
                          solved ? "unsolved" : "solved"
                        }`}
                        className="cursor-pointer"
                      >
                        {solved ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 font-medium">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/practice/${problem.slug}`}
                          className="hover:text-primary transition-colors"
                        >
                          {problem.title}
                        </Link>
                        {problem.externalUrl && (
                          <a
                            href={problem.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="External practice link"
                            className="text-muted-foreground hover:text-foreground"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 hidden sm:table-cell text-xs text-muted-foreground">
                      {problem.topic}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          problem.difficulty === "Easy"
                            ? "success"
                            : problem.difficulty === "Medium"
                            ? "warning"
                            : "destructive"
                        }
                      >
                        {problem.difficulty}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => toggleProblemRevision(problem.slug)}
                        aria-label="Toggle revision"
                        className={cn(
                          "rounded p-1 hover:bg-secondary cursor-pointer",
                          revise ? "text-amber-500" : "text-muted-foreground"
                        )}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => toggleProblemBookmarked(problem.slug)}
                        aria-label="Toggle bookmark"
                        className="rounded p-1 hover:bg-secondary cursor-pointer"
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
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
