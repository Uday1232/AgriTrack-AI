"use client";

import React from "react";
import { Calendar, CloudRain, Thermometer, Wind } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { DailyForecastItem, LanguagePreference } from "@/lib/types";
import { formatShortDate } from "./sprayStyles";

interface DailyOutlookGridProps {
  dailyForecast: DailyForecastItem[];
  language: LanguagePreference;
  t: Dictionary;
}

export function DailyOutlookGrid({
  dailyForecast,
  language,
  t,
}: DailyOutlookGridProps) {
  const w = t.weather;

  if (dailyForecast.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          {w.dailyTitle}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">{w.dailySubtitle}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {dailyForecast.map((day) => (
          <div
            key={day.dateIso}
            className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4"
          >
            <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <Calendar className="h-3.5 w-3.5 text-[#15803D]" />
              {formatShortDate(day.dateIso, language)}
            </p>

            <div className="mt-3 flex items-center gap-1.5 text-sm font-bold text-slate-800">
              <Thermometer className="h-4 w-4 text-[#D97706]" />
              <span>
                {day.tempMinC}° / {day.tempMaxC}°C
              </span>
            </div>

            <div className="mt-3 space-y-1 text-xs text-slate-600">
              <p className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <CloudRain className="h-3.5 w-3.5 text-[#15803D]" />
                  {w.rainChance}
                </span>
                <span className="font-semibold text-slate-800">
                  {day.maxPrecipitationProbabilityPercent}%
                </span>
              </p>
              <p className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <Wind className="h-3.5 w-3.5 text-slate-400" />
                  {w.windSpeed}
                </span>
                <span className="font-semibold text-slate-800">
                  {day.maxWindSpeedKmh} km/h
                </span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
