"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminService } from "@/services/admin";
import { useToast } from "@/providers/AppProviders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

export default function AdminRoadmapsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [duration, setDuration] = useState("6 Weeks");

  const { data } = useQuery({ queryKey: ["admin-roadmaps"], queryFn: () => adminService.listRoadmaps() });

  const createMutation = useMutation({
    mutationFn: () =>
      adminService.createRoadmap({
        title,
        slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        estimated_duration: duration,
      }),
    onSuccess: () => {
      setTitle("");
      setSlug("");
      queryClient.invalidateQueries({ queryKey: ["admin-roadmaps"] });
      toast({ title: "Roadmap created", variant: "success" });
    },
  });

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Manage Roadmaps</h1>
        <Card>
          <CardHeader><CardTitle className="text-base">New Roadmap</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <div><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div><Label>Slug</Label><Input value={slug} onChange={(e) => setSlug(e.target.value)} /></div>
            <div><Label>Duration</Label><Input value={duration} onChange={(e) => setDuration(e.target.value)} /></div>
            <div className="sm:col-span-3">
              <Button onClick={() => createMutation.mutate()} disabled={!title}>
                <Plus className="h-4 w-4" /> Create Roadmap
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="divide-y p-0">
            {(data?.results || []).map((rm) => (
              <div key={rm.id} className="flex items-center justify-between p-4">
                <div>
                  <div className="flex items-center gap-2 font-medium">
                    {rm.title}
                    <Badge variant="outline">{rm.estimated_duration}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">/{rm.slug}</div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await adminService.publishRoadmap(rm.id);
                      queryClient.invalidateQueries({ queryKey: ["admin-roadmaps"] });
                    }}
                  >
                    Publish
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={async () => {
                      await adminService.archiveRoadmap(rm.id);
                      queryClient.invalidateQueries({ queryKey: ["admin-roadmaps"] });
                    }}
                  >
                    Archive
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
