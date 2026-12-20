"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Laptop, LogOut, ShieldAlert, TestTube2, Trash2 } from "lucide-react";
import { authService } from "@/services/auth";
import { paymentService } from "@/services/payments";
import { ApiError } from "@/lib/api-client";
import { ProtectedGuard } from "@/components/layout/ProtectedGuard";
import { useToast } from "@/providers/AppProviders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

function SecuritySettingsContent() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { toast } = useToast();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  const sessionsQuery = useQuery({
    queryKey: ["sessions"],
    queryFn: authService.getSessions,
  });

  const ordersQuery = useQuery({
    queryKey: ["payment-orders"],
    queryFn: paymentService.listOrders,
  });

  const revokeMutation = useMutation({
    mutationFn: (sessionId: string) => authService.revokeSession(sessionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      toast({ title: "Session revoked", variant: "success" });
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: authService.logoutAll,
    onSuccess: () => {
      queryClient.clear();
      toast({ title: "Logged out from all devices" });
      router.push("/login");
    },
  });

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authService.changePassword({ old_password: oldPassword, new_password: newPassword });
      toast({ title: "Password updated. Please log in again.", variant: "success" });
      queryClient.clear();
      router.push("/login");
    } catch (err) {
      toast({
        title: err instanceof ApiError ? err.message : "Password change failed",
        variant: "destructive",
      });
    }
  };

  const handleDeactivate = async () => {
    try {
      await authService.deactivateMe();
      queryClient.clear();
      toast({ title: "Account deactivated" });
      router.push("/");
    } catch {
      toast({ title: "Could not deactivate account", variant: "destructive" });
    }
  };

  const handleCreateDummyOrder = async () => {
    try {
      const key = `ui_test_${Date.now()}`;
      await paymentService.createOrder("V1_DUMMY_SUPPORTER", key);
      queryClient.invalidateQueries({ queryKey: ["payment-orders"] });
      toast({ title: "Simulated Test Order Created", variant: "success" });
    } catch (err) {
      toast({
        title: err instanceof ApiError ? err.message : "Dummy payments disabled",
        variant: "destructive",
      });
    }
  };

  const handleSimulate = async (orderId: string, scenario: "SUCCESS" | "FAILED" | "CANCELLED") => {
    try {
      await paymentService.simulateDummyPayment(orderId, scenario);
      queryClient.invalidateQueries({ queryKey: ["payment-orders"] });
      toast({ title: `Simulated ${scenario}`, variant: "success" });
    } catch (err) {
      toast({
        title: err instanceof ApiError ? err.message : "Simulation error",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold">Security &amp; Session Management</h1>
        <p className="text-sm text-muted-foreground">
          Monitor active sessions, change your password, or deactivate your account
        </p>
      </div>

      {/* Active Sessions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Laptop className="h-5 w-5 text-primary" /> Active Sessions
            </CardTitle>
            <CardDescription>Rotating HttpOnly cookie sessions bound to your account</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => logoutAllMutation.mutate()}
            disabled={logoutAllMutation.isPending}
          >
            <LogOut className="h-4 w-4" /> Logout All Devices
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {(sessionsQuery.data?.results || []).map((sess) => (
            <div key={sess.id} className="flex flex-col justify-between gap-2 rounded-lg border p-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium">
                  {sess.device_info || "Browser Session"}
                  {sess.is_current && <Badge variant="success">Current</Badge>}
                </div>
                <div className="text-xs text-muted-foreground">
                  IP: {sess.ip_address || "Hidden"} · Last active: {new Date(sess.last_active_at).toLocaleString()}
                </div>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => revokeMutation.mutate(sess.id)}
                disabled={revokeMutation.isPending}
              >
                Revoke
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" /> Change Password
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="old_password">Current Password</Label>
              <Input
                id="old_password"
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new_password">New Password</Label>
              <Input
                id="new_password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Update Password</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Dummy Test Payments Sandbox (V1 Free Platform) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TestTube2 className="h-5 w-5 text-primary" /> Dummy Payment Sandbox (Test Only)
            </CardTitle>
            <CardDescription>
              All Alpha Intern V1 content is 100% free. Simulate test orders without card or UPI info.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={handleCreateDummyOrder}>
            Create Test Order
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {(ordersQuery.data?.results || []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No simulated payment orders yet.</p>
          ) : (
            ordersQuery.data?.results.map((order) => (
              <div key={order.id} className="flex flex-col justify-between gap-2 rounded-lg border p-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2 text-sm font-medium">
                    {order.description}
                    <Badge variant="secondary">{order.status}</Badge>
                    <Badge variant="outline">TEST PAYMENT</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {order.amount} {order.currency} · Key: {order.idempotency_key}
                  </div>
                </div>
                {order.status === "PENDING" && (
                  <div className="flex gap-1.5">
                    <Button size="sm" onClick={() => handleSimulate(order.id, "SUCCESS")}>
                      Simulate Success
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => handleSimulate(order.id, "FAILED")}>
                      Fail
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleSimulate(order.id, "CANCELLED")}>
                      Cancel
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Account Deactivation */}
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <ShieldAlert className="h-5 w-5" /> Deactivate Account
          </CardTitle>
          <CardDescription>
            Deactivating your account revokes all sessions immediately and blocks login.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!confirmDeactivate ? (
            <Button variant="destructive" onClick={() => setConfirmDeactivate(true)} className="gap-2">
              <Trash2 className="h-4 w-4" /> Deactivate My Account
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-medium">Are you sure?</span>
              <Button variant="destructive" onClick={handleDeactivate}>Yes, Deactivate</Button>
              <Button variant="outline" onClick={() => setConfirmDeactivate(false)}>Cancel</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SecuritySettingsPage() {
  return (
    <ProtectedGuard>
      <SecuritySettingsContent />
    </ProtectedGuard>
  );
}
