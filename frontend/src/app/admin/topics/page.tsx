"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminService } from "@/services/admin";
import { ApiError } from "@/lib/api-client";
import { useToast } from "@/providers/AppProviders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

export default function AdminTopicsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [subjectId, setSubjectId] = useState("");
  const [parentId, setParentId] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");

  const subjectsQuery = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: () => adminService.listSubjects(),
  });
  const topicsQuery = useQuery({
    queryKey: ["admin-topics"],
    queryFn: () => adminService.listTopics(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminService.createTopic({
        subject: subjectId,
        parent: parentId || null,
        title,
        slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
      }),
    onSuccess: () => {
      setTitle("");
      setSlug("");
      queryClient.invalidateQueries({ queryKey: ["admin-topics"] });
      toast({ title: "Topic created", variant: "success" });
    },
    onError: (err) => {
      toast({ title: err instanceof ApiError ? err.message : "Failed to create topic", variant: "destructive" });
    },
  });

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Manage Topics &amp; Subtopics</h1>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Create Topic</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Subject</Label>
              <select
                className="flex h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
              >
                <option value="">Select subject...</option>
                {(subjectsQuery.data?.results || []).map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Parent Topic (optional)</Label>
              <select
                className="flex h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
              >
                <option value="">None (Root Topic)</option>
                {(topicsQuery.data?.results || [])
                  .filter((t) => !subjectId || t.subject === subjectId)
                  .map((t) => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
              </select>
            </div>
            <div>
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Dynamic Programming" />
            </div>
            <div>
              <Label>Slug</Label>
              <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="dynamic-programming" />
            </div>
            <div className="sm:col-span-2">
              <Button onClick={() => createMutation.mutate()} disabled={!subjectId || !title}>
                <Plus className="h-4 w-4" /> Create Topic
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="divide-y p-0">
            {(topicsQuery.data?.results || []).map((topic) => (
              <div key={topic.id} className="flex items-center justify-between p-4">
                <div>
                  <div className="flex items-center gap-2 font-medium">
                    {topic.title}
                    <Badge variant={topic.status === "PUBLISHED" ? "success" : "secondary"}>
                      {topic.status}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">Slug: {topic.slug}</div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    if (topic.status === "PUBLISHED") await adminService.unpublishTopic(topic.id);
                    else await adminService.publishTopic(topic.id);
                    queryClient.invalidateQueries({ queryKey: ["admin-topics"] });
                  }}
                >
                  {topic.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
