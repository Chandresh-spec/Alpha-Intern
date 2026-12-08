"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Lock,
  PlayCircle,
  Star,
  Users,
} from "lucide-react";
import { mockCourses } from "@/mocks/courses";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDuration, formatNumber } from "@/lib/utils";
import { useLearningStore } from "@/stores/use-learning-store";

export default function CourseDetailsPage() {
  const params = useParams<{ slug: string }>();
  const course = mockCourses.find((c) => c.slug === params.slug);
  const { enrolledCourseSlugs, enrollCourse } = useLearningStore();
  const [openModules, setOpenModules] = React.useState<Record<string, boolean>>({
    "m-1": true,
    "m-fa-1": true,
    "m-sd-1": true,
    "m-py-1": true,
  });

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold">Course not found</h1>
        <Link href="/courses">
          <Button>Back to Courses</Button>
        </Link>
      </div>
    );
  }

  const isEnrolled = enrolledCourseSlugs.includes(course.slug);
  const firstLessonId = course.modules[0]?.lessons[0]?.id || "l-1";
  const related = mockCourses
    .filter((c) => c.slug !== course.slug)
    .slice(0, 2);

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <Link
        href="/courses"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Courses
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="space-y-8 lg:col-span-2">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{course.category}</Badge>
              <Badge variant="secondary">{course.difficulty}</Badge>
              {course.isFree ? (
                <Badge variant="success">Free</Badge>
              ) : (
                <Badge variant="warning">Pro</Badge>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">
              {course.title}
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed">
              {course.description}
            </p>
            <div className="flex flex-wrap items-center gap-5 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {course.rating} rating
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {formatNumber(course.studentsCount)} students
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {formatDuration(course.durationMinutes)}
              </span>
            </div>
          </div>

          {/* Learning Outcomes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">What you&apos;ll learn</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {course.outcomes.map((item) => (
                <div key={item} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{item}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Curriculum */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Course Curriculum</h2>
            {course.modules.length === 0 ? (
              <Card className="p-6 text-sm text-muted-foreground">
                Curriculum modules are being updated. Enroll to get notified.
              </Card>
            ) : (
              <div className="space-y-3">
                {course.modules.map((mod) => {
                  const isOpen = !!openModules[mod.id];
                  return (
                    <Card key={mod.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenModules((p) => ({ ...p, [mod.id]: !p[mod.id] }))
                        }
                        className="flex w-full items-center justify-between p-4 text-left font-medium hover:bg-secondary/40 transition-colors cursor-pointer"
                      >
                        <span>{mod.title}</span>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>{mod.lessons.length} lessons</span>
                          {isOpen ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </div>
                      </button>
                      {isOpen && (
                        <div className="border-t border-border divide-y divide-border">
                          {mod.lessons.map((lesson) => (
                            <Link
                              key={lesson.id}
                              href={`/learn/${course.slug}/${lesson.id}`}
                              className="flex items-center justify-between px-4 py-3 text-sm hover:bg-secondary/30 transition-colors"
                            >
                              <div className="flex items-center gap-2.5">
                                {lesson.isFree || isEnrolled ? (
                                  <PlayCircle className="h-4 w-4 text-primary shrink-0" />
                                ) : (
                                  <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
                                )}
                                <span>{lesson.title}</span>
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {lesson.durationMinutes}m
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Prerequisites */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Prerequisites</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
                {course.prerequisites.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Sticky Enrollment Card */}
        <div className="space-y-6">
          <Card className="lg:sticky lg:top-20">
            <div
              className={`h-36 w-full rounded-t-xl bg-gradient-to-br ${course.thumbnailAccent} p-5 flex items-end text-white`}
            >
              <div>
                <p className="text-xs uppercase tracking-wider opacity-80">
                  Instructor
                </p>
                <p className="font-semibold">{course.instructor.name}</p>
                <p className="text-xs opacity-90">
                  {course.instructor.title} • {course.instructor.company}
                </p>
              </div>
            </div>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold">
                  {course.isFree ? "Free" : `$${course.price}`}
                </span>
                <span className="text-xs text-muted-foreground">
                  {course.lessonsCount} lessons
                </span>
              </div>

              {isEnrolled ? (
                <Link href={`/learn/${course.slug}/${firstLessonId}`} className="block">
                  <Button className="w-full h-11">Continue Learning</Button>
                </Link>
              ) : (
                <Button
                  className="w-full h-11"
                  onClick={() => enrollCourse(course.slug)}
                >
                  Enroll Now
                </Button>
              )}

              <p className="text-xs text-muted-foreground text-center">
                Includes lifetime access to notes, code examples &amp; updates.
              </p>
            </CardContent>
          </Card>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold">Related Courses</h3>
            {related.map((r) => (
              <Link key={r.id} href={`/courses/${r.slug}`}>
                <Card className="p-3.5 hover:border-primary/50 transition-colors mb-2.5">
                  <p className="text-sm font-medium">{r.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {r.category} • {r.difficulty}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
