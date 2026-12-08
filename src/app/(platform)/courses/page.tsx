"use client";

import * as React from "react";
import Link from "next/link";
import { Clock, Search, Star, Users } from "lucide-react";
import { COURSE_CATEGORIES, mockCourses } from "@/mocks/courses";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDuration, formatNumber } from "@/lib/utils";
import { useLearningStore } from "@/stores/use-learning-store";

export default function CoursesPage() {
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<string>("All");
  const [difficulty, setDifficulty] = React.useState<string>("All");
  const [priceFilter, setPriceFilter] = React.useState<string>("All");
  const [sortBy, setSortBy] = React.useState<"popular" | "rating" | "duration">("popular");

  const { enrolledCourseSlugs, enrollCourse } = useLearningStore();

  const filtered = React.useMemo(() => {
    return mockCourses
      .filter((c) => {
        const matchesSearch =
          c.title.toLowerCase().includes(search.toLowerCase()) ||
          c.shortDescription.toLowerCase().includes(search.toLowerCase()) ||
          c.category.toLowerCase().includes(search.toLowerCase());
        const matchesCat = category === "All" || c.category === category;
        const matchesDiff = difficulty === "All" || c.difficulty === difficulty;
        const matchesPrice =
          priceFilter === "All" ||
          (priceFilter === "Free" && c.isFree) ||
          (priceFilter === "Premium" && !c.isFree);
        return matchesSearch && matchesCat && matchesDiff && matchesPrice;
      })
      .sort((a, b) => {
        if (sortBy === "rating") return b.rating - a.rating;
        if (sortBy === "duration") return b.durationMinutes - a.durationMinutes;
        return b.studentsCount - a.studentsCount;
      });
  }, [search, category, difficulty, priceFilter, sortBy]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Explore Courses
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Structured, hands-on courses across DSA, Backend, System Design, and AI.
        </p>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="All">All Categories</option>
          {COURSE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>

        <div className="flex gap-2">
          <select
            aria-label="Filter by price"
            value={priceFilter}
            onChange={(e) => setPriceFilter(e.target.value)}
            className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="All">All Access</option>
            <option value="Free">Free</option>
            <option value="Premium">Pro / Paid</option>
          </select>

          <select
            aria-label="Sort courses"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "popular" | "rating" | "duration")
            }
            className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-sm"
          >
            <option value="popular">Popular</option>
            <option value="rating">Top Rated</option>
            <option value="duration">Longest</option>
          </select>
        </div>
      </div>

      {/* Course Grid */}
      {filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm text-muted-foreground">
            No courses match your filters. Try clearing your search.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const isEnrolled = enrolledCourseSlugs.includes(course.slug);
            return (
              <Card
                key={course.id}
                className="flex flex-col justify-between overflow-hidden transition-all hover:border-primary/50"
              >
                <div>
                  <Link href={`/courses/${course.slug}`}>
                    <div
                      className={`h-32 w-full bg-gradient-to-br ${course.thumbnailAccent} p-5 flex flex-col justify-between text-white`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate rounded-full bg-black/25 px-2.5 py-0.5 text-xs font-medium">
                          {course.category}
                        </span>
                        <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
                          {course.isFree ? "Free" : `$${course.price}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs opacity-90">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(course.durationMinutes)}
                        </span>
                        <span>• {course.lessonsCount} lessons</span>
                      </div>
                    </div>
                  </Link>

                  <CardHeader>
                    <Link href={`/courses/${course.slug}`}>
                      <CardTitle className="text-lg hover:text-primary transition-colors">
                        {course.title}
                      </CardTitle>
                    </Link>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {course.shortDescription}
                    </p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {course.rating}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {formatNumber(course.studentsCount)}
                      </span>
                      <Badge variant="secondary">{course.difficulty}</Badge>
                    </div>
                  </CardContent>
                </div>

                <div className="border-t border-border p-4 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground truncate">
                    {course.instructor.name}
                  </span>
                  {isEnrolled ? (
                    <Link
                      href={`/learn/${course.slug}/${
                        course.modules[0]?.lessons[0]?.id || "l-1"
                      }`}
                    >
                      <Button size="sm" variant="secondary">
                        Continue
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => enrollCourse(course.slug)}
                    >
                      Enroll
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
