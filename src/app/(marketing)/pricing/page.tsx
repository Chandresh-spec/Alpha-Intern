"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { mockPlans } from "@/mocks/user-and-plans";
import { cn } from "@/lib/utils";

export default function PricingPage() {
  const [yearly, setYearly] = React.useState(true);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="mx-auto max-w-2xl text-center space-y-4">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Invest in Your Engineering Career
            </h1>
            <p className="text-muted-foreground">
              Start free and upgrade to Alpha Pro or Alpha Premium anytime.
            </p>

            {/* Billing Toggle */}
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card p-1">
              <button
                type="button"
                onClick={() => setYearly(false)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  !yearly ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                )}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setYearly(true)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  yearly ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                )}
              >
                Yearly (Save 25%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {mockPlans.map((plan) => {
              const price = yearly ? plan.yearlyPrice : plan.monthlyPrice;
              return (
                <Card
                  key={plan.id}
                  className={plan.popular ? "border-primary shadow-md" : undefined}
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      {plan.popular && <Badge>Most Popular</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground">{plan.tagline}</p>
                    <div className="pt-3">
                      <span className="text-4xl font-bold">${price}</span>
                      <span className="text-sm text-muted-foreground">/mo</span>
                    </div>
                    <p className="text-xs font-medium text-primary pt-1">
                      {plan.aiCredits}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <ul className="space-y-2.5 text-sm">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href={`/checkout?plan=${plan.id}&billing=${yearly ? "yearly" : "monthly"}`}
                      className="block"
                    >
                      <Button
                        className="w-full"
                        variant={plan.popular ? "default" : "outline"}
                      >
                        {plan.ctaLabel}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
