"use client";

import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Code2,
  Flame,
  Target,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useLearningStore } from "@/stores/use-learning-store";
import { mockCourses } from "@/mocks/courses";

const WEEKLY_ACTIVITY = [
  { day: "Mon", minutes: 45 },
  { day: "Tue", minutes: 70 },
  { day: "Wed", minutes: 35 },
  { day: "Thu", minutes: 90 },
  { day: "Fri", minutes: 60 },
  { day: "Sat", minutes: 110 },
  { day: "Sun", minutes: 55 },
];

export default function DashboardPage() {
  const {
    user,
    enrolledCourseSlugs,
    completedLessonIds,
    solvedProblemSlugs,
    bookmarkedProblemSlugs,
  } = useLearningStore();

  const enrolledCourses = mockCourses.filter((c) =>
    enrolledCourseSlugs.includes(c.slug)
  );
  const recommendedCourses = mockCourses
    .filter((c) => !enrolledCourseSlugs.includes(c.slug))
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Welcome */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome back, {user?.name?.split(" ")[0] || "Learner"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your progress, continue your courses, and stay consistent.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/practice">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Code2 className="h-4 w-4" />
              Solve DSA
            </Button>
          </Link>
          <Link href="/ai-mentor">
            <Button size="sm" className="gap-1.5">
              Ask AI Mentor
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Key Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Daily Streak
              </p>
              <p className="mt-1 text-2xl font-bold">
                {user?.streakDays || 14} days
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500">
              <Flame className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Problems Solved
              </p>
              <p className="mt-1 text-2xl font-bold">
                {solvedProblemSlugs.length}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Lessons Completed
              </p>
              <p className="mt-1 text-2xl font-bold">
                {completedLessonIds.length}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <BookOpen className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Bookmarks
              </p>
              <p className="mt-1 text-2xl font-bold">
                {bookmarkedProblemSlugs.length}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/15 text-blue-500">
              <Bookmark className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Continue Learning & Weekly Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Continue Learning</CardTitle>
            <Link href="/courses" className="text-xs text-primary hover:underline">
              Browse all
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {enrolledCourses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{course.category}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {course.lessonsCount} lessons
                    </span>
                  </div>
                  <h3 className="font-semibold text-foreground">
                    {course.title}
                  </h3>
                  <div className="flex items-center gap-3 pt-1">
                    <Progress value={35} className="max-w-xs" />
                    <span className="text-xs text-muted-foreground">35%</span>
                  </div>
                </div>
                <Link
                  href={`/learn/${course.slug}/${
                    course.modules[0]?.lessons[0]?.id || "l-1"
                  }`}
                >
                  <Button size="sm">Resume</Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Weekly Activity</CardTitle>
              <TrendingUp className="h-4 w-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex h-44 items-end justify-between gap-2 pt-4">
              {WEEKLY_ACTIVITY.map((item) => (
                <div
                  key={item.day}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <div
                    className="w-full max-w-[28px] rounded-t-md bg-primary/80 transition-all hover:bg-primary"
                    style={{ height: `${Math.round((item.minutes / 120) * 100)}%` }}
                    title={`${item.minutes} mins`}
                  />
                  <span className="text-xs text-muted-foreground">{item.day}</span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-muted-foreground text-center">
              465 minutes learned this week
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Learning Goals & Upcoming Tasks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <CardTitle className="text-lg">Weekly Learning Goals</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span>Solve 10 DSA Problems</span>
                <span className="text-muted-foreground">6 / 10</span>
              </div>
              <Progress value={60} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span>Complete FastAPI Module 2</span>
                <span className="text-muted-foreground">4 / 5 lessons</span>
              </div>
              <Progress value={80} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recommended Next</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendedCourses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.slug}`}
                className="flex items-center justify-between rounded-lg border border-border p-3 hover:border-primary/50 transition-colors"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate text-sm font-medium">{course.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {course.category} • {course.difficulty}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
