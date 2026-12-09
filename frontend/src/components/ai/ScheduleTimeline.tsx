"use client";

import React from "react";
import { CalendarCheck2 } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { CropScheduleMilestone } from "@/lib/types";

interface ScheduleTimelineProps {
  schedule: CropScheduleMilestone[];
  t: Dictionary;
}

export function ScheduleTimeline({ schedule, t }: ScheduleTimelineProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
        <CalendarCheck2 className="h-5 w-5 text-[#15803D]" />
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {t.aiPlan.schedule.title}
          </h2>
          <p className="text-xs text-slate-500">{t.aiPlan.schedule.subtitle}</p>
        </div>
      </div>

      <ol className="mt-5 space-y-4">
        {schedule.map((item, idx) => (
          <li key={`${item.stage}-${idx}`} className="relative flex gap-4">
            <div className="flex flex-col items-center">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#15803D] text-xs font-bold text-white">
                {idx + 1}
              </span>
              {idx < schedule.length - 1 && (
                <span className="mt-1 h-full w-0.5 bg-emerald-100" />
              )}
            </div>

            <div className="flex-1 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">{item.stage}</h3>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-[#D97706]">
                  {item.timeframe}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {item.action}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
