"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SubjectProgressItem } from "@/types/api";

export function ProgressChart({ subjects }: { subjects: SubjectProgressItem[] }) {
  const chartData = subjects.map((s) => ({
    name: s.title.length > 14 ? `${s.title.slice(0, 14)}…` : s.title,
    fullTitle: s.title,
    percentage: s.completion_percentage,
    completed: s.completed_required,
    total: s.total_required,
  }));

  if (chartData.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        No subject progress data available yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
          <Tooltip
            formatter={(value: number) => [`${value}%`, "Completion"]}
            labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTitle || ""}
          />
          <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
