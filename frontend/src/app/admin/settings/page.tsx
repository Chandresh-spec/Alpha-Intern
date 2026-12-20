"use client";

import React from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminSettingsPage() {
  return (
    <AdminShell adminOnly>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Platform Configuration</h1>
        <Card>
          <CardHeader>
            <CardTitle>Alpha Intern V1 Architecture Controls</CardTitle>
            <CardDescription>
              Runtime secrets, rate limits, and Redis topologies are managed via environment variables and secret managers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <div>• V1 Pricing Mode: <strong>100% Free Access</strong> (No subscription paywalls)</div>
            <div>• Authentication: <strong>Rotating HttpOnly JWT + Explicit CSRF</strong></div>
            <div>• Distributed Rate Limiter: <strong>Redis Lua Sliding Window + Nginx Layer 1</strong></div>
            <div>• Operations Admin: <code>/django-admin/</code></div>
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
