"use client";

import React, { useMemo } from "react";
import type { HeatmapResponse } from "@/types/api";

function getLevelClass(count: number): string {
  if (count <= 0) return "bg-slate-200/70 dark:bg-slate-800";
  if (count === 1) return "bg-emerald-200 dark:bg-emerald-900/70";
  if (count <= 3) return "bg-emerald-400 dark:bg-emerald-700";
  if (count <= 5) return "bg-emerald-500 dark:bg-emerald-500";
  return "bg-emerald-600 dark:bg-emerald-400";
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function ActivityHeatmap({ data }: { data: HeatmapResponse }) {
  const { weeks, monthLabels } = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of data.activities) {
      map.set(item.date, item.count);
    }

    const start = new Date(`${data.start_date}T00:00:00Z`);
    const end = new Date(`${data.end_date}T00:00:00Z`);
    const days: Array<{ date: string; count: number; dayOfWeek: number; month: number }> = [];

    const cursor = new Date(start);
    while (cursor <= end) {
      const iso = cursor.toISOString().slice(0, 10);
      days.push({
        date: iso,
        count: map.get(iso) || 0,
        dayOfWeek: cursor.getUTCDay(),
        month: cursor.getUTCMonth(),
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    const groupedWeeks: Array<Array<{ date: string; count: number } | null>> = [];
    const months: Array<{ weekIdx: number; label: string }> = [];
    let lastMonth = -1;
    let currentWeek: Array<{ date: string; count: number } | null> = new Array(7).fill(null);

    for (const day of days) {
      if (day.month !== lastMonth) {
        months.push({ weekIdx: groupedWeeks.length, label: MONTHS[day.month] });
        lastMonth = day.month;
      }
      currentWeek[day.dayOfWeek] = { date: day.date, count: day.count };
      if (day.dayOfWeek === 6) {
        groupedWeeks.push(currentWeek);
        currentWeek = new Array(7).fill(null);
      }
    }
    if (currentWeek.some((c) => c !== null)) {
      groupedWeeks.push(currentWeek);
    }
    return { weeks: groupedWeeks, monthLabels: months };
  }, [data]);

  return (
    <div className="space-y-2.5">
      <div className="overflow-x-auto pb-1">
        <div className="inline-block min-w-full">
          {/* Month Header */}
          <div className="mb-1 flex pl-7 text-[10px] text-muted-foreground">
            {weeks.map((_, wIdx) => {
              const found = monthLabels.find((m) => m.weekIdx === wIdx);
              return (
                <div key={wIdx} className="w-[13px] shrink-0 text-left">
                  {found ? found.label : ""}
                </div>
              );
            })}
          </div>

          <div className="flex gap-1.5">
            {/* Weekday Labels */}
            <div className="flex flex-col justify-between py-0.5 text-[10px] text-muted-foreground">
              <span className="h-[10px]" />
              <span className="leading-[10px]">Mon</span>
              <span className="h-[10px]" />
              <span className="leading-[10px]">Wed</span>
              <span className="h-[10px]" />
              <span className="leading-[10px]">Fri</span>
              <span className="h-[10px]" />
            </div>

            {/* Grid */}
            <div className="inline-flex gap-[3px]">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((cell, dIdx) =>
                    cell ? (
                      <div
                        key={cell.date}
                        title={`${cell.date}: ${cell.count} contributions`}
                        className={`h-[10px] w-[10px] rounded-[2px] ${getLevelClass(cell.count)}`}
                      />
                    ) : (
                      <div key={`empty-${wIdx}-${dIdx}`} className="h-[10px] w-[10px]" />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <span>Less</span>
          {[0, 1, 2, 4, 6].map((n) => (
            <span key={n} className={`h-2.5 w-2.5 rounded-[2px] ${getLevelClass(n)}`} />
          ))}
          <span>More</span>
        </div>
        <span>
          <strong className="text-foreground">{data.total_activities}</strong> contributions in the last year
        </span>
      </div>
    </div>
  );
}
