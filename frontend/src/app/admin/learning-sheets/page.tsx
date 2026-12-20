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

export default function AdminLearningSheetsPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const topicsQuery = useQuery({ queryKey: ["admin-topics"], queryFn: () => adminService.listTopics() });
  const sheetsQuery = useQuery({ queryKey: ["admin-sheets"], queryFn: () => adminService.listSheets() });

  const createMutation = useMutation({
    mutationFn: () => adminService.createSheet({ topic: topicId, title, description }),
    onSuccess: () => {
      setTitle("");
      setDescription("");
      queryClient.invalidateQueries({ queryKey: ["admin-sheets"] });
      toast({ title: "Learning sheet created", variant: "success" });
    },
  });

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Manage Learning Sheets</h1>
        <Card>
          <CardHeader><CardTitle className="text-base">New Learning Sheet</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>Topic</Label>
              <select
                className="flex h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
              >
                <option value="">Select topic...</option>
                {(topicsQuery.data?.results || []).map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="sm:col-span-3">
              <Button onClick={() => createMutation.mutate()} disabled={!topicId || !title}>
                <Plus className="h-4 w-4" /> Create Sheet
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="divide-y p-0">
            {(sheetsQuery.data?.results || []).map((sheet) => (
              <div key={sheet.id} className="flex items-center justify-between p-4">
                <div>
                  <div className="flex items-center gap-2 font-medium">
                    {sheet.title}
                    <Badge variant={sheet.status === "PUBLISHED" ? "success" : "secondary"}>{sheet.status}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">{sheet.description}</div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    if (sheet.status === "PUBLISHED") await adminService.unpublishSheet(sheet.id);
                    else await adminService.publishSheet(sheet.id);
                    queryClient.invalidateQueries({ queryKey: ["admin-sheets"] });
                  }}
                >
                  {sheet.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
