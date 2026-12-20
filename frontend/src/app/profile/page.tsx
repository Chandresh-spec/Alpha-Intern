"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { Shield } from "lucide-react";
import { authService } from "@/services/auth";
import { AUTH_ME_KEY, useCurrentUser } from "@/hooks/useAuth";
import { ProtectedGuard } from "@/components/layout/ProtectedGuard";
import { useToast } from "@/providers/AppProviders";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";

const profileSchema = z.object({
  full_name: z.string().min(2),
  phone_number: z.string().optional().nullable(),
  timezone: z.string().min(2),
  target_role: z.string().max(120).optional(),
  college: z.string().max(150).optional(),
  graduation_year: z.coerce.number().int().min(2000).max(2040).optional().nullable(),
  bio: z.string().max(500).optional(),
});

type ProfileValues = z.infer<typeof profileSchema>;

function ProfileContent() {
  const { data: user } = useCurrentUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
  });

  useEffect(() => {
    if (user) {
      reset({
        full_name: user.full_name,
        phone_number: user.phone_number || "",
        timezone: user.timezone || "Asia/Kolkata",
        target_role: user.target_role || "",
        college: user.college || "",
        graduation_year: user.graduation_year,
        bio: user.bio || "",
      });
    }
  }, [user, reset]);

  const onSubmit = async (values: ProfileValues) => {
    try {
      const updated = await authService.updateMe({
        ...values,
        phone_number: values.phone_number || null,
        graduation_year: values.graduation_year || null,
      });
      queryClient.setQueryData(AUTH_ME_KEY, updated);
      toast({ title: "Profile updated", variant: "success" });
    } catch {
      toast({ title: "Failed to update profile", variant: "destructive" });
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Profile Settings</h1>
          <p className="text-sm text-muted-foreground">Manage your placement preparation profile</p>
        </div>
        <Link href="/settings/security">
          <Button variant="outline" className="gap-2">
            <Shield className="h-4 w-4" /> Security &amp; Sessions
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Personal Details</CardTitle>
          <CardDescription>Email: {user?.email} (Role: {user?.role})</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="full_name">Full Name</Label>
                <Input id="full_name" {...register("full_name")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone_number">Phone Number</Label>
                <Input id="phone_number" placeholder="+919876543210" {...register("phone_number")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timezone">Timezone (Heatmap Calendar)</Label>
                <Input id="timezone" {...register("timezone")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="target_role">Target Role</Label>
                <Input id="target_role" placeholder="SDE-1 / Backend Intern" {...register("target_role")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="college">College / University</Label>
                <Input id="college" {...register("college")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="graduation_year">Graduation Year</Label>
                <Input id="graduation_year" type="number" {...register("graduation_year")} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bio">Bio</Label>
              <textarea
                id="bio"
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                {...register("bio")}
              />
            </div>

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedGuard>
      <ProfileContent />
    </ProtectedGuard>
  );
}
