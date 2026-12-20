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
import type { Difficulty, ResourceType } from "@/types/api";

export default function AdminResourcesPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [sheetId, setSheetId] = useState("");
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [resourceType, setResourceType] = useState<ResourceType>("PROBLEM");
  const [difficulty, setDifficulty] = useState<Difficulty>("MEDIUM");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const sheetsQuery = useQuery({ queryKey: ["admin-sheets"], queryFn: () => adminService.listSheets() });
  const resourcesQuery = useQuery({ queryKey: ["admin-resources"], queryFn: () => adminService.listResources() });

  const createMutation = useMutation({
    mutationFn: () =>
      adminService.createResource({
        learning_sheet: sheetId,
        title,
        external_url: url,
        resource_type: resourceType,
        difficulty,
        is_required: true,
      }),
    onSuccess: () => {
      setTitle("");
      setUrl("");
      queryClient.invalidateQueries({ queryKey: ["admin-resources"] });
      toast({ title: "Resource added", variant: "success" });
    },
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Manage Learning Resources</h1>
          {selectedIds.length > 0 && (
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={async () => {
                  await adminService.bulkResourceStatus(selectedIds, "PUBLISHED");
                  setSelectedIds([]);
                  queryClient.invalidateQueries({ queryKey: ["admin-resources"] });
                  toast({ title: "Bulk published", variant: "success" });
                }}
              >
                Bulk Publish ({selectedIds.length})
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={async () => {
                  await adminService.bulkResourceStatus(selectedIds, "ARCHIVED");
                  setSelectedIds([]);
                  queryClient.invalidateQueries({ queryKey: ["admin-resources"] });
                }}
              >
                Bulk Archive
              </Button>
            </div>
          )}
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Add Resource</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label>Learning Sheet</Label>
              <select
                className="flex h-10 w-full rounded-md border bg-background px-3 text-sm"
                value={sheetId}
                onChange={(e) => setSheetId(e.target.value)}
              >
                <option value="">Select sheet...</option>
                {(sheetsQuery.data?.results || []).map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Merge Intervals" />
            </div>
            <div>
              <Label>External URL</Label>
              <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://leetcode.com/..." />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Type</Label>
                <select
                  className="flex h-10 w-full rounded-md border bg-background px-2 text-sm"
                  value={resourceType}
                  onChange={(e) => setResourceType(e.target.value as ResourceType)}
                >
                  <option value="PROBLEM">PROBLEM</option>
                  <option value="VIDEO">VIDEO</option>
                  <option value="DOCUMENTATION">DOCS</option>
                  <option value="PDF">PDF</option>
                  <option value="NOTES">NOTES</option>
                </select>
              </div>
              <div>
                <Label>Difficulty</Label>
                <select
                  className="flex h-10 w-full rounded-md border bg-background px-2 text-sm"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                >
                  <option value="EASY">EASY</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HARD">HARD</option>
                  <option value="NA">NA</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <Button onClick={() => createMutation.mutate()} disabled={!sheetId || !title || !url}>
                <Plus className="h-4 w-4" /> Add Resource
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="divide-y p-0">
            {(resourcesQuery.data?.results || []).map((res) => (
              <div key={res.id} className="flex items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(res.id)}
                    onChange={() => toggleSelect(res.id)}
                    aria-label={`Select ${res.title}`}
                  />
                  <div>
                    <div className="flex items-center gap-2 font-medium">
                      {res.title}
                      <Badge variant="outline">{res.resource_type}</Badge>
                      <Badge variant={res.status === "PUBLISHED" ? "success" : "secondary"}>{res.status}</Badge>
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{res.external_url}</div>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={async () => {
                    await adminService.archiveResource(res.id);
                    queryClient.invalidateQueries({ queryKey: ["admin-resources"] });
                  }}
                >
                  Archive
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
