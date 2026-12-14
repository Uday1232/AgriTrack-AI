"use client";

import React from "react";
import { CloudRain, Wind } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { HourlySprayWindow, LanguagePreference } from "@/lib/types";
import { VERDICT_BADGE_STYLES, formatHourLabel } from "./sprayStyles";

interface HourlySprayStripProps {
  hourlyForecast: HourlySprayWindow[];
  language: LanguagePreference;
  t: Dictionary;
}

export function HourlySprayStrip({
  hourlyForecast,
  language,
  t,
}: HourlySprayStripProps) {
  const w = t.weather;
  const next24 = hourlyForecast.slice(0, 24);

  if (next24.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="mb-4">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          {w.hourlyTitle}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">{w.hourlySubtitle}</p>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2">
        {next24.map((slot) => (
          <div
            key={slot.timeIso}
            className="flex min-w-[132px] shrink-0 flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3 text-xs"
          >
            <div>
              <p className="font-bold text-slate-900">
                {formatHourLabel(slot.timeIso, language)}
              </p>
              <p className="mt-1 text-base font-bold text-slate-800">
                {slot.temperatureC}°C
              </p>
            </div>

            <div className="mt-2 space-y-1 text-[11px] text-slate-600">
              <p className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <Wind className="h-3 w-3 text-slate-400" />
                  {w.windSpeed}
                </span>
                <span className="font-semibold text-slate-800">{slot.windSpeedKmh}</span>
              </p>
              <p className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1">
                  <CloudRain className="h-3 w-3 text-slate-400" />
                  {w.rainChance}
                </span>
                <span className="font-semibold text-slate-800">
                  {slot.precipitationProbabilityPercent}%
                </span>
              </p>
            </div>

            <span
              className={`mt-2.5 inline-block rounded-full border px-2 py-0.5 text-center text-[10px] font-semibold ${VERDICT_BADGE_STYLES[slot.verdict]}`}
            >
              {w.verdicts[slot.verdict]}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
