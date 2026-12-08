"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useLearningStore } from "@/stores/use-learning-store";

export default function CheckoutPage() {
  const { updateUserProfile } = useLearningStore();
  const [completed, setCompleted] = React.useState(false);

  const handleConfirm = () => {
    updateUserProfile({ plan: "pro" });
    setCompleted(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <ShieldCheck className="mx-auto mb-2 h-8 w-8 text-primary" />
            <CardTitle className="text-2xl">Mock Checkout</CardTitle>
            <CardDescription>
              Frontend simulation only — no payment details are collected.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {completed ? (
              <div className="space-y-4 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
                <p className="text-sm text-muted-foreground">
                  Your simulated Alpha Pro membership is now active!
                </p>
                <Link href="/dashboard" className="block">
                  <Button className="w-full">Go to Dashboard</Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="rounded-lg border border-border bg-secondary/30 p-4 text-sm space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>Alpha Pro Membership</span>
                    <span>$14/mo</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Billed annually (simulated)
                  </p>
                </div>
                <Button className="w-full h-11" onClick={handleConfirm}>
                  Activate Simulated Membership
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
