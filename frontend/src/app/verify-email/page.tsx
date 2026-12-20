"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { authService } from "@/services/auth";
import { ApiError } from "@/lib/api-client";
import { useToast } from "@/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

const verifySchema = z.object({
  email: z.string().email("Enter a valid email"),
  otp: z.string().regex(/^\d{6}$/, "OTP must be exactly 6 digits"),
});

type VerifyValues = z.infer<typeof verifySchema>;

function VerifyEmailForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<VerifyValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { email: searchParams.get("email") || "", otp: "" },
  });

  const onSubmit = async (values: VerifyValues) => {
    setServerError(null);
    try {
      await authService.verifyEmail(values);
      toast({ title: "Email verified!", description: "You can now log in.", variant: "success" });
      router.push("/login");
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : "Verification failed.");
    }
  };

  const handleResend = async () => {
    const email = getValues("email");
    if (!email) {
      setServerError("Enter your email address first.");
      return;
    }
    setResending(true);
    setServerError(null);
    try {
      const res = await authService.resendOtp({ email });
      toast({ title: "OTP Sent", description: res.message, variant: "success" });
    } catch (err) {
      if (err instanceof ApiError && err.retryAfter) {
        setServerError(`Please wait ${err.retryAfter} seconds before requesting a new code.`);
      } else {
        setServerError(err instanceof ApiError ? err.message : "Could not resend OTP.");
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">Verify your email</CardTitle>
        <CardDescription>Enter the 6-digit verification code sent to your inbox (valid for 5 minutes)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs text-slate-700 dark:border-indigo-500/20 dark:bg-indigo-950/30 dark:text-slate-300">
          Using local Docker console email? View your 6-digit OTP in:{" "}
          <code className="font-semibold">docker compose logs --tail 30 celery_worker</code>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="otp">6-Digit OTP</Label>
            <Input id="otp" inputMode="numeric" maxLength={6} placeholder="123456" {...register("otp")} />
            {errors.otp && <p className="text-xs text-destructive">{errors.otp.message}</p>}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Verifying..." : "Verify Email"}
          </Button>
        </form>

        <div className="mt-4 flex justify-center">
          <Button variant="link" size="sm" onClick={handleResend} disabled={resending}>
            {resending ? "Sending..." : "Resend verification code"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
        <VerifyEmailForm />
      </Suspense>
    </div>
  );
}
