"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/components/layout/AdminShell";
import { adminService } from "@/services/admin";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminPaymentsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => adminService.listPayments(),
  });

  return (
    <AdminShell adminOnly>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Dummy Payment Records (V1 Test Only)</h1>
          <p className="text-sm text-muted-foreground">
            Simulated payment ledger. All V1 platform content remains free.
          </p>
        </div>

        <Card>
          <CardContent className="divide-y p-0">
            {isLoading ? (
              <div className="p-6 text-sm text-muted-foreground">Loading payment records...</div>
            ) : (data?.results || []).length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                No simulated payment orders recorded.
              </div>
            ) : (
              (data?.results || []).map((order) => (
                <div key={order.id} className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2 font-medium">
                      {order.user_email}
                      <Badge variant="secondary">{order.status}</Badge>
                      <Badge variant="outline">TEST PAYMENT</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {order.amount} {order.currency} · {order.plan_code} · Idempotency: {order.idempotency_key}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(order.created_at).toLocaleString()}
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
