"use client";

import { Award, Flame, CheckCircle2, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useLearningStore } from "@/stores/use-learning-store";

export default function ProfilePage() {
  const { user, solvedProblemSlugs, completedLessonIds } = useLearningStore();

  const achievements = [
    { title: "14-Day Streak", desc: "Learned consistently for 2 weeks", unlocked: true },
    { title: "DSA Starter", desc: "Solved your first coding problem", unlocked: solvedProblemSlugs.length >= 1 },
    { title: "Fast Learner", desc: "Completed 5+ lessons", unlocked: completedLessonIds.length >= 5 },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 text-primary text-2xl font-bold">
            {user?.name?.charAt(0) || <User className="h-7 w-7" />}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold">{user?.name || "Guest Learner"}</h1>
              <Badge className="capitalize">{user?.plan || "free"} Plan</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            <p className="text-xs text-muted-foreground">{user?.bio}</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4 flex items-center gap-3">
          <Flame className="h-5 w-5 text-amber-500" />
          <div>
            <p className="text-xs text-muted-foreground">Streak</p>
            <p className="font-bold">{user?.streakDays || 14} days</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          <div>
            <p className="text-xs text-muted-foreground">Problems Solved</p>
            <p className="font-bold">{solvedProblemSlugs.length}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3">
          <Award className="h-5 w-5 text-primary" />
          <div>
            <p className="text-xs text-muted-foreground">Target Role</p>
            <p className="font-bold text-sm">{user?.targetRole || "Backend Engineer"}</p>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Achievements</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {achievements.map((a) => (
            <div
              key={a.title}
              className="rounded-xl border border-border p-4 space-y-1"
            >
              <div className="flex items-center justify-between">
                <p className="font-medium text-sm">{a.title}</p>
                <Badge variant={a.unlocked ? "success" : "secondary"}>
                  {a.unlocked ? "Unlocked" : "Locked"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{a.desc}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
