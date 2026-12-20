"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminService } from "@/services/admin";
import { ApiError } from "@/lib/api-client";
import { useToast } from "@/providers/AppProviders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

export default function AdminSubjectsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-subjects", search],
    queryFn: () => adminService.listSubjects(search ? `?search=${encodeURIComponent(search)}` : ""),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminService.createSubject({
        title,
        slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        description,
        display_order: (data?.results.length || 0) + 1,
      }),
    onSuccess: () => {
      setTitle("");
      setSlug("");
      setDescription("");
      queryClient.invalidateQueries({ queryKey: ["admin-subjects"] });
      toast({ title: "Subject created as draft", variant: "success" });
    },
    onError: (err) => {
      toast({ title: err instanceof ApiError ? err.message : "Failed to create subject", variant: "destructive" });
    },
  });

  const togglePublish = async (id: string, currentStatus?: string) => {
    try {
      if (currentStatus === "PUBLISHED") {
        await adminService.unpublishSubject(id);
      } else {
        await adminService.publishSubject(id);
      }
      queryClient.invalidateQueries({ queryKey: ["admin-subjects"] });
      toast({ title: "Publication status updated", variant: "success" });
    } catch (err) {
      toast({ title: err instanceof ApiError ? err.message : "Permission denied", variant: "destructive" });
    }
  };

  const moveSubject = async (index: number, dir: -1 | 1) => {
    const items = [...(data?.results || [])];
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    await adminService.reorderSubjects(items.map((s) => s.id));
    queryClient.invalidateQueries({ queryKey: ["admin-subjects"] });
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-bold">Manage Subjects</h1>
          <Input
            placeholder="Search subjects..."
            className="max-w-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add New Subject</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Low Level Design" />
            </div>
            <div>
              <Label>Slug</Label>
              <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="low-level-design" />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short overview" />
            </div>
            <div className="sm:col-span-3">
              <Button onClick={() => createMutation.mutate()} disabled={!title || createMutation.isPending}>
                <Plus className="h-4 w-4" /> Create Subject
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="divide-y p-0">
            {isLoading ? (
              <div className="p-6 text-sm text-muted-foreground">Loading subjects...</div>
            ) : (
              (data?.results || []).map((subj, idx) => (
                <div key={subj.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2 font-medium">
                      {subj.title}
                      <Badge variant={subj.status === "PUBLISHED" ? "success" : "secondary"}>
                        {subj.status}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">/{subj.slug}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="icon" variant="ghost" onClick={() => moveSubject(idx, -1)} aria-label="Move up">
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => moveSubject(idx, 1)} aria-label="Move down">
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => togglePublish(subj.id, subj.status)}>
                      {subj.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={async () => {
                        await adminService.archiveSubject(subj.id);
                        queryClient.invalidateQueries({ queryKey: ["admin-subjects"] });
                      }}
                    >
                      Archive
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
