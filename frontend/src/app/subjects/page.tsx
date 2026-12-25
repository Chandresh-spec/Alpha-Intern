"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { learningService } from "@/services/learning";
import { getCourseThumbnail } from "@/lib/temp-course-images";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress, Skeleton } from "@/components/ui/progress";

export default function SubjectsPage() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["subjects"],
    queryFn: learningService.getSubjects,
  });

  const filtered = useMemo(() => {
    const items = data?.results || [];
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (s) => s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
    );
  }, [data, search]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Learning Subjects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Select a subject to explore curated topics and learning sheets
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter subjects..."
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No published subjects match your search.
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((subject) => {
            const thumbnail = getCourseThumbnail(subject.slug, subject.thumbnail_url);

            return (
              <Link key={subject.id} href={`/subjects/${subject.slug}`} className="group">
                <Card className="flex h-full flex-col justify-between overflow-hidden transition-all hover:border-primary/50 hover:shadow-md">
                  <div>
                    {thumbnail && (
                      <div className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                        <Image
                          src={thumbnail}
                          alt={subject.title}
                          fill
                          unoptimized
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    )}
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <BookOpen className="h-5 w-5" />
                        </span>
                        {subject.completion_percentage !== undefined && (
                          <span className="text-xs font-semibold text-primary">
                            {subject.completion_percentage}% complete
                          </span>
                        )}
                      </div>
                      <CardTitle className="mt-3">{subject.title}</CardTitle>
                      <CardDescription className="line-clamp-3">
                        {subject.description}
                      </CardDescription>
                    </CardHeader>
                  </div>
                  <CardContent className="space-y-3">
                    {subject.completion_percentage !== undefined && (
                      <Progress value={subject.completion_percentage} className="h-1.5" />
                    )}
                    <div className="flex items-center text-sm font-medium text-primary">
                      Open Track <ArrowRight className="ml-1.5 h-4 w-4" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
