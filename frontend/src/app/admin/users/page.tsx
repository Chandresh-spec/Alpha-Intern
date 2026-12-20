"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminService } from "@/services/admin";
import { ApiError } from "@/lib/api-client";
import { useToast } from "@/providers/AppProviders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const queryParams = new URLSearchParams();
  if (search) queryParams.set("search", search);
  if (statusFilter) queryParams.set("account_status", statusFilter);
  const qs = queryParams.toString() ? `?${queryParams.toString()}` : "";

  const { data, isLoading } = useQuery({
    queryKey: ["admin-users", qs],
    queryFn: () => adminService.listUsers(qs),
  });

  const handleStatusToggle = async (id: string, current: string) => {
    const next = current === "ACTIVE" ? "DEACTIVATED" : "ACTIVE";
    try {
      await adminService.setUserStatus(id, next, "Admin console toggle");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast({ title: `Account marked ${next}`, variant: "success" });
    } catch (err) {
      toast({ title: err instanceof ApiError ? err.message : "Failed", variant: "destructive" });
    }
  };

  return (
    <AdminShell adminOnly>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">User Management</h1>
          <div className="flex gap-2">
            <Input
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-60"
            />
            <select
              className="rounded-md border bg-background px-3 text-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="DEACTIVATED">DEACTIVATED</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
          </div>
        </div>

        <Card>
          <CardContent className="divide-y p-0">
            {isLoading ? (
              <div className="p-6 text-sm text-muted-foreground">Loading users...</div>
            ) : (
              (data?.results || []).map((u) => (
                <div key={u.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-medium">
                      {u.full_name}
                      <Badge variant="outline">{u.role}</Badge>
                      <Badge variant={u.account_status === "ACTIVE" ? "success" : "destructive"}>
                        {u.account_status}
                      </Badge>
                      {u.is_email_verified && <Badge variant="secondary">Verified</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatusToggle(u.id, u.account_status)}
                    >
                      {u.account_status === "ACTIVE" ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={async () => {
                        const res = await adminService.revokeUserSessions(u.id);
                        toast({ title: `Revoked ${res.revoked_sessions} sessions` });
                      }}
                    >
                      Revoke Sessions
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
