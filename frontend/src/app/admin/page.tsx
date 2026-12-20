"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  FileText,
  Layers,
  ListChecks,
  Pencil,
  PlayCircle,
  Plus,
  Rocket,
  Search,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { useCurrentUser } from "@/hooks/useAuth";
import { adminService } from "@/services/admin";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useToast } from "@/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

function AdminContentStudio() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: user } = useCurrentUser();
  const isPlatformAdmin = user && (user.role === "ADMIN" || user.role === "SUPER_ADMIN");

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [newTopicSlug, setNewTopicSlug] = useState("");
  const [newTopicDesc, setNewTopicDesc] = useState("");

  const subjectsQuery = useQuery({
    queryKey: ["admin-subjects"],
    queryFn: () => adminService.listSubjects(),
  });

  const activeSubjectId = selectedSubjectId || subjectsQuery.data?.results?.[0]?.id || "";
  const activeSubject = useMemo(
    () => (subjectsQuery.data?.results || []).find((s) => s.id === activeSubjectId),
    [subjectsQuery.data, activeSubjectId]
  );

  const topicParams = useMemo(() => {
    const p = new URLSearchParams();
    if (activeSubjectId) p.set("subject", activeSubjectId);
    if (search) p.set("search", search);
    if (statusFilter) p.set("status", statusFilter);
    const qs = p.toString();
    return qs ? `?${qs}` : "";
  }, [activeSubjectId, search, statusFilter]);

  const topicsQuery = useQuery({
    queryKey: ["admin-topics", topicParams],
    queryFn: () => adminService.listTopics(topicParams),
    enabled: Boolean(activeSubjectId),
  });

  const overviewQuery = useQuery({
    queryKey: ["admin-topics-overview", activeSubjectId],
    queryFn: () => adminService.getTopicsOverview(activeSubjectId),
    enabled: Boolean(activeSubjectId),
  });

  const auditQuery = useQuery({
    queryKey: ["admin-recent-audit"],
    queryFn: () => adminService.listAuditLogs(),
    enabled: Boolean(isPlatformAdmin),
  });

  const statsQuery = useQuery({
    queryKey: ["admin-stats"],
    queryFn: adminService.getStatistics,
    enabled: Boolean(isPlatformAdmin),
  });

  const createTopicMutation = useMutation({
    mutationFn: () =>
      adminService.createTopic({
        subject: activeSubjectId,
        title: newTopicTitle,
        slug:
          newTopicSlug ||
          newTopicTitle
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, ""),
        description: newTopicDesc,
      }),
    onSuccess: () => {
      setNewTopicTitle("");
      setNewTopicSlug("");
      setNewTopicDesc("");
      setCreateOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admin-topics"] });
      queryClient.invalidateQueries({ queryKey: ["admin-topics-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-recent-audit"] });
      toast({ title: "Topic created as draft", variant: "success" });
    },
    onError: (err) => {
      toast({
        title: err instanceof ApiError ? err.message : "Failed to create topic",
        variant: "destructive",
      });
    },
  });

  const bulkStatusMutation = useMutation({
    mutationFn: (status: "PUBLISHED" | "DRAFT") =>
      adminService.bulkTopicStatus(selectedIds, status),
    onSuccess: (_, status) => {
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ["admin-topics"] });
      queryClient.invalidateQueries({ queryKey: ["admin-topics-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-recent-audit"] });
      toast({ title: `Topics updated to ${status}`, variant: "success" });
    },
    onError: (err) => {
      toast({
        title: err instanceof ApiError ? err.message : "Publishing permission required",
        variant: "destructive",
      });
    },
  });

  const topics = topicsQuery.data?.results || [];
  const overview = overviewQuery.data;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Content Management</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, manage, and publish learning content for Alpha Intern.
          </p>
        </div>
        <Button
          onClick={() => setCreateOpen(true)}
          className="gap-1.5 bg-[#5B4EF5] text-white hover:bg-[#493CE0]"
        >
          <Plus className="h-4 w-4" /> Create Topic
        </Button>
      </div>

      {/* Platform KPI Bar for Admins */}
      {isPlatformAdmin && statsQuery.data && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">Registered / Verified Students</div>
            <div className="mt-1 text-xl font-bold">
              {statsQuery.data.total_registered_students} / {statsQuery.data.verified_students}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">Published Subjects &amp; Topics</div>
            <div className="mt-1 text-xl font-bold">
              {statsQuery.data.published_subjects} / {statsQuery.data.published_topics}
            </div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">Published Resources</div>
            <div className="mt-1 text-xl font-bold">{statsQuery.data.published_resources}</div>
          </Card>
          <Card className="p-4">
            <div className="text-xs text-muted-foreground">Dummy Payment Orders (Test)</div>
            <div className="mt-1 text-xl font-bold">{statsQuery.data.dummy_payments.total_orders}</div>
          </Card>
        </div>
      )}

      {/* Create Topic Inline Modal */}
      {createOpen && (
        <Card className="border-[#5B4EF5]/40 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Create New Topic in {activeSubject?.title}</h2>
            <Button variant="ghost" size="icon" onClick={() => setCreateOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>Title</Label>
              <Input
                value={newTopicTitle}
                onChange={(e) => setNewTopicTitle(e.target.value)}
                placeholder="e.g. Dynamic Programming"
              />
            </div>
            <div>
              <Label>Slug</Label>
              <Input
                value={newTopicSlug}
                onChange={(e) => setNewTopicSlug(e.target.value)}
                placeholder="dynamic-programming"
              />
            </div>
            <div>
              <Label>Description</Label>
              <Input
                value={newTopicDesc}
                onChange={(e) => setNewTopicDesc(e.target.value)}
                placeholder="Short topic summary"
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!newTopicTitle || createTopicMutation.isPending}
              onClick={() => createTopicMutation.mutate()}
              className="bg-[#5B4EF5] text-white hover:bg-[#493CE0]"
            >
              Save Draft Topic
            </Button>
          </div>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b text-sm font-semibold">
        <Link
          href="/admin/subjects"
          className="flex items-center gap-2 border-b-2 border-transparent pb-3 text-muted-foreground hover:text-foreground"
        >
          <BookOpen className="h-4 w-4" /> Subjects
        </Link>
        <span className="flex items-center gap-2 border-b-2 border-[#5B4EF5] pb-3 text-[#5B4EF5]">
          <Layers className="h-4 w-4" /> Topics
        </span>
        <Link
          href="/admin/resources"
          className="flex items-center gap-2 border-b-2 border-transparent pb-3 text-muted-foreground hover:text-foreground"
        >
          <PlayCircle className="h-4 w-4" /> Resources
        </Link>
      </div>

      {/* Main 2-Column Studio Body */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Subject Selector & Overview */}
        <div className="space-y-4 lg:col-span-3">
          <Card className="space-y-4 p-4">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-muted-foreground">Subject</div>
              <select
                aria-label="Select subject"
                value={activeSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value);
                  setSelectedIds([]);
                }}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm font-medium"
              >
                {(subjectsQuery.data?.results || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2 rounded-lg bg-[#EEF0FF] px-3 py-2 font-semibold text-[#5B4EF5] dark:bg-indigo-950/60">
                <ListChecks className="h-4 w-4" /> Topics ({overview?.total_topics ?? topics.length})
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Plus className="h-4 w-4" /> Add Topic
              </button>
              <Link
                href="/admin/resources"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <PlayCircle className="h-4 w-4" /> Manage Resources
              </Link>
            </div>
          </Card>

          <Card className="space-y-3 p-4">
            <div className="text-sm font-bold">Subject Overview</div>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <ListChecks className="h-4 w-4 text-[#5B4EF5]" /> Total Topics
                </span>
                <span className="text-sm font-bold">{overview?.total_topics ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <PlayCircle className="h-4 w-4 text-[#5B4EF5]" /> Total Resources
                </span>
                <span className="text-sm font-bold">{overview?.total_resources ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Published Topics
                </span>
                <span className="text-sm font-bold">{overview?.published_topics ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4 text-amber-500" /> Draft Topics
                </span>
                <span className="text-sm font-bold">{overview?.draft_topics ?? 0}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Topics Data Table */}
        <div className="space-y-4 lg:col-span-9">
          <Card className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">
                  Topics in {activeSubject?.title || "Subject"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Manage topics, their content, and publishing status.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search topics..."
                    className="h-9 w-48 pl-8 text-xs"
                  />
                </div>
                <select
                  aria-label="Filter status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 rounded-lg border bg-background px-2.5 text-xs font-medium"
                >
                  <option value="">All Status</option>
                  <option value="PUBLISHED">Published</option>
                  <option value="DRAFT">Draft</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-muted/40 text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        aria-label="Select all"
                        checked={topics.length > 0 && selectedIds.length === topics.length}
                        onChange={(e) =>
                          setSelectedIds(e.target.checked ? topics.map((t) => t.id) : [])
                        }
                      />
                    </th>
                    <th className="px-3 py-2.5">#</th>
                    <th className="px-3 py-2.5">Topic</th>
                    <th className="px-3 py-2.5">Resources</th>
                    <th className="px-3 py-2.5">Last Updated</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {topics.map((t, idx) => (
                    <tr key={t.id} className="hover:bg-muted/20">
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(t.id)}
                          onChange={() => toggleSelect(t.id)}
                          aria-label={`Select ${t.title}`}
                        />
                      </td>
                      <td className="px-3 py-3 font-medium text-muted-foreground">{idx + 1}</td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-foreground">{t.title}</div>
                        <div className="line-clamp-1 text-[11px] text-muted-foreground">
                          {t.description || t.slug}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3 text-muted-foreground">
                          <span className="inline-flex items-center gap-1" title="Problems">
                            <Code2 className="h-3.5 w-3.5 text-[#5B4EF5]" />
                            {t.problem_count ?? 0}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Videos">
                            <PlayCircle className="h-3.5 w-3.5 text-[#5B4EF5]" />
                            {t.video_count ?? 0}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Notes & Docs">
                            <FileText className="h-3.5 w-3.5 text-[#5B4EF5]" />
                            {t.notes_count ?? 0}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {t.updated_at ? new Date(t.updated_at).toLocaleDateString() : "-"}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            t.status === "PUBLISHED"
                              ? "bg-emerald-100 text-emerald-700"
                              : t.status === "DRAFT"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-slate-200 text-slate-700"
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              t.status === "PUBLISHED"
                                ? "bg-emerald-600"
                                : t.status === "DRAFT"
                                ? "bg-amber-600"
                                : "bg-slate-600"
                            )}
                          />
                          {t.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href="/admin/topics"
                            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="Edit topic"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            href={activeSubject ? `/subjects/${activeSubject.slug}` : "/subjects"}
                            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                            title="Preview sheet"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                if (t.status === "PUBLISHED") {
                                  await adminService.unpublishTopic(t.id);
                                } else {
                                  await adminService.publishTopic(t.id);
                                }
                                queryClient.invalidateQueries({ queryKey: ["admin-topics"] });
                                queryClient.invalidateQueries({ queryKey: ["admin-topics-overview"] });
                                toast({ title: "Updated topic status", variant: "success" });
                              } catch (err) {
                                toast({
                                  title: err instanceof ApiError ? err.message : "Permission denied",
                                  variant: "destructive",
                                });
                              }
                            }}
                            className="rounded border px-2 py-0.5 text-[11px] font-medium hover:bg-accent"
                          >
                            {t.status === "PUBLISHED" ? "Unpublish" : "Publish"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {topics.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">
                        No topics found for this subject.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Bottom Publish Controls + Recent Audit Log */}
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="p-5 lg:col-span-5">
              <div className="flex items-center gap-2 font-bold">
                <Rocket className="h-4 w-4 text-[#5B4EF5]" /> Publish Controls
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Make content live for students.
              </p>

              <div className="mt-4 flex items-center justify-between rounded-xl border bg-background p-3">
                <div>
                  <div className="text-xs font-semibold">Selected Topics</div>
                  <div className="text-[11px] text-muted-foreground">
                    {selectedIds.length} topics selected
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={selectedIds.length === 0 || bulkStatusMutation.isPending}
                    onClick={() => bulkStatusMutation.mutate("PUBLISHED")}
                    className="bg-[#5B4EF5] text-white hover:bg-[#493CE0]"
                  >
                    Publish
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={selectedIds.length === 0 || bulkStatusMutation.isPending}
                    onClick={() => bulkStatusMutation.mutate("DRAFT")}
                  >
                    Unpublish
                  </Button>
                </div>
              </div>
            </Card>

            <Card className="p-5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 font-bold">
                    <Clock className="h-4 w-4 text-[#5B4EF5]" /> Audit Log (Recent)
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Recent content changes and publishing activities.
                  </p>
                </div>
                {isPlatformAdmin && (
                  <Link
                    href="/admin/audit-logs"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B4EF5] hover:underline"
                  >
                    View Full Log <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              <div className="mt-4 space-y-2.5 text-xs">
                {!isPlatformAdmin ? (
                  <p className="text-muted-foreground">
                    Platform administrators can inspect the full audit trail.
                  </p>
                ) : (auditQuery.data?.results || []).slice(0, 3).map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5B4EF5] text-[10px] font-bold text-white">
                        {(entry.actor_name || "A")[0]}
                      </span>
                      <span className="truncate">
                        <strong>{entry.actor_name || entry.actor_email || "System"}</strong>{" "}
                        {entry.action.toLowerCase().replace(/_/g, " ")}{" "}
                        {entry.target_object_type}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] text-muted-foreground">
                      {new Date(entry.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminShell>
      <AdminContentStudio />
    </AdminShell>
  );
}
