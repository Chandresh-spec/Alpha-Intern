"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminService } from "@/services/admin";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function AdminAuditLogsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (category) params.set("event_category", category);
  const qs = params.toString() ? `?${params.toString()}` : "";

  const { data, isLoading } = useQuery({
    queryKey: ["admin-audit-logs", qs],
    queryFn: () => adminService.listAuditLogs(qs),
  });

  return (
    <AdminShell adminOnly>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Security &amp; Admin Audit Logs</h1>
          <div className="flex gap-2">
            <Input
              placeholder="Search action or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-60"
            />
            <select
              className="rounded-md border bg-background px-3 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="SECURITY">SECURITY</option>
              <option value="ADMIN">ADMIN</option>
              <option value="PAYMENT">PAYMENT</option>
            </select>
          </div>
        </div>

        <Card>
          <CardContent className="divide-y p-0">
            {isLoading ? (
              <div className="p-6 text-sm text-muted-foreground">Loading audit events...</div>
            ) : (
              (data?.results || []).map((log) => (
                <div key={log.id} className="space-y-1 p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-medium">
                      <span>{log.action}</span>
                      <Badge variant="outline">{log.event_category}</Badge>
                      <Badge variant={log.outcome === "SUCCESS" ? "success" : "destructive"}>
                        {log.outcome}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Actor: {log.actor_email || "Anonymous"} · Target: {log.target_object_type} {log.target_object_id} · Req: {log.request_id || "-"}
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
