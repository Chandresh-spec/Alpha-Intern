"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Bot,
  CheckCircle2,
  Download,
  FileText,
  Play,
  Send,
} from "lucide-react";
import { mockCourses } from "@/mocks/courses";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLearningStore } from "@/stores/use-learning-store";
import { aiService } from "@/services/ai.service";
import { cn } from "@/lib/utils";

export default function LearningWorkspacePage() {
  const params = useParams<{ courseSlug: string; lessonId: string }>();
  const course = mockCourses.find((c) => c.slug === params.courseSlug);

  const {
    completedLessonIds,
    bookmarkedLessonIds,
    lessonNotes,
    toggleLessonCompleted,
    toggleLessonBookmarked,
    setLessonNote,
  } = useLearningStore();

  const [rightTab, setRightTab] = React.useState("notes");
  const [aiPrompt, setAiPrompt] = React.useState("");
  const [aiReply, setAiReply] = React.useState<string | null>(null);
  const [aiLoading, setAiLoading] = React.useState(false);

  if (!course) {
    return (
      <div className="py-16 text-center">
        <p className="text-muted-foreground">Course not found.</p>
        <Link href="/courses">
          <Button className="mt-4">Back to Courses</Button>
        </Link>
      </div>
    );
  }

  const allLessons = course.modules.flatMap((m) => m.lessons);
  const currentIndex = allLessons.findIndex((l) => l.id === params.lessonId);
  const lesson = allLessons[currentIndex] || allLessons[0];

  if (!lesson) {
    return (
      <div className="py-16 text-center">
        <p className="text-muted-foreground">No lessons available yet.</p>
        <Link href={`/courses/${course.slug}`}>
          <Button className="mt-4">Back to Course</Button>
        </Link>
      </div>
    );
  }

  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;
  const isCompleted = completedLessonIds.includes(lesson.id);
  const isBookmarked = bookmarkedLessonIds.includes(lesson.id);

  const handleAskAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    const res = await aiService.generateResponse("course", aiPrompt);
    setAiReply(res.reply);
    setAiLoading(false);
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-3">
          <Link href={`/courses/${course.slug}`}>
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              Course
            </Button>
          </Link>
          <span className="text-sm font-semibold truncate max-w-[220px] sm:max-w-md">
            {course.title}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={isBookmarked ? "secondary" : "outline"}
            size="sm"
            onClick={() => toggleLessonBookmarked(lesson.id)}
            className="gap-1.5"
          >
            <Bookmark
              className={cn("h-4 w-4", isBookmarked && "fill-primary text-primary")}
            />
            <span className="hidden sm:inline">
              {isBookmarked ? "Bookmarked" : "Bookmark"}
            </span>
          </Button>
          <Button
            variant={isCompleted ? "secondary" : "default"}
            size="sm"
            onClick={() => toggleLessonCompleted(lesson.id)}
            className="gap-1.5"
          >
            <CheckCircle2 className="h-4 w-4" />
            {isCompleted ? "Completed" : "Mark Complete"}
          </Button>
        </div>
      </div>

      {/* 3-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Curriculum */}
        <Card className="lg:col-span-3 h-fit max-h-[75vh] overflow-y-auto p-3 space-y-3">
          <h3 className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Curriculum
          </h3>
          {course.modules.map((mod) => (
            <div key={mod.id} className="space-y-1">
              <p className="px-2 text-xs font-semibold text-foreground">
                {mod.title}
              </p>
              {mod.lessons.map((l) => {
                const active = l.id === lesson.id;
                const done = completedLessonIds.includes(l.id);
                return (
                  <Link
                    key={l.id}
                    href={`/learn/${course.slug}/${l.id}`}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors",
                      active
                        ? "bg-primary/10 text-primary font-medium"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    <span className="truncate pr-2">{l.title}</span>
                    {done && (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </Card>

        {/* Center: Video Player + Study Material */}
        <div className="lg:col-span-6 space-y-5">
          {/* Adaptive Video Player Placeholder */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-slate-950 flex flex-col items-center justify-center text-white p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/90 shadow-lg">
              <Play className="h-6 w-6 fill-white ml-0.5" />
            </div>
            <p className="mt-3 text-sm font-medium">{lesson.title}</p>
            <p className="mt-1 text-xs text-slate-400">
              Local video player placeholder ({lesson.durationMinutes} min)
            </p>
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold sm:text-2xl">{lesson.title}</h1>
            <p className="text-sm text-muted-foreground">{lesson.description}</p>
          </div>

          {/* Markdown Study Notes */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <FileText className="h-4 w-4 text-primary" />
              Lesson Notes
            </div>
            <div className="whitespace-pre-wrap text-sm text-foreground/90 leading-relaxed">
              {lesson.markdownContent}
            </div>
            {lesson.codeExample && (
              <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-100">
                <code>{lesson.codeExample.code}</code>
              </pre>
            )}
          </Card>

          {/* Resources & Related Problem */}
          {lesson.resources.length > 0 && (
            <Card className="p-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Downloadable Resources
              </p>
              <div className="flex flex-wrap gap-2">
                {lesson.resources.map((res) => (
                  <Button
                    key={res.title}
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {res.title} ({res.size})
                  </Button>
                ))}
              </div>
            </Card>
          )}

          {lesson.relatedProblemSlug && (
            <Card className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Related Practice</p>
                <p className="text-sm font-medium">
                  Solve this pattern in the Coding Workspace
                </p>
              </div>
              <Link href={`/practice/${lesson.relatedProblemSlug}`}>
                <Button size="sm">Solve Problem</Button>
              </Link>
            </Card>
          )}

          {/* Prev / Next */}
          <div className="flex items-center justify-between pt-2">
            {prevLesson ? (
              <Link href={`/learn/${course.slug}/${prevLesson.id}`}>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </Button>
              </Link>
            ) : (
              <div />
            )}
            {nextLesson && (
              <Link href={`/learn/${course.slug}/${nextLesson.id}`}>
                <Button size="sm" className="gap-1.5">
                  Next Lesson
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Right: Notes & AI Assistant */}
        <Card className="lg:col-span-3 p-4 h-fit">
          <Tabs value={rightTab} onValueChange={setRightTab}>
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="notes">My Notes</TabsTrigger>
              <TabsTrigger value="ai">AI Helper</TabsTrigger>
            </TabsList>

            <TabsContent value="notes" className="space-y-3">
              <textarea
                value={lessonNotes[lesson.id] || ""}
                onChange={(e) => setLessonNote(lesson.id, e.target.value)}
                placeholder="Write your personal notes for this lesson..."
                rows={10}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <p className="text-xs text-muted-foreground">
                Saved automatically to your browser.
              </p>
            </TabsContent>

            <TabsContent value="ai" className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Bot className="h-4 w-4 text-primary" />
                <span>Ask about this lesson (simulated)</span>
              </div>
              <form onSubmit={handleAskAi} className="flex gap-2">
                <input
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ask a question..."
                  className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-xs"
                />
                <Button type="submit" size="icon" disabled={aiLoading}>
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </form>
              {aiLoading && (
                <Badge variant="secondary">Thinking...</Badge>
              )}
              {aiReply && (
                <div className="rounded-lg border border-border bg-secondary/40 p-3 text-xs whitespace-pre-wrap leading-relaxed">
                  {aiReply}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
