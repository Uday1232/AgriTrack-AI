"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CloudRain, CloudSun, Thermometer, Wind } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { WeatherAdvisoryResponse } from "@/lib/types";
import { VERDICT_BADGE_STYLES } from "./sprayStyles";

interface FarmerSprayStripProps {
  advisory: WeatherAdvisoryResponse | null;
  loading: boolean;
  t: Dictionary;
}

export function FarmerSprayStrip({ advisory, loading, t }: FarmerSprayStripProps) {
  const w = t.weather;

  if (loading) {
    return (
      <div className="mt-4 h-16 animate-pulse rounded-xl border border-slate-200/80 bg-white" />
    );
  }

  if (!advisory) {
    return null;
  }

  return (
    <div className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#15803D]">
            <CloudSun className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-medium text-slate-500">
              {w.stripTitle} · {advisory.district}
            </p>
            <span
              className={`mt-0.5 inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${VERDICT_BADGE_STYLES[advisory.sprayVerdict]}`}
            >
              {w.verdicts[advisory.sprayVerdict]}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1">
            <Thermometer className="h-3.5 w-3.5 text-[#D97706]" />
            {advisory.current.temperatureC}°C
          </span>
          <span className="inline-flex items-center gap-1">
            <Wind className="h-3.5 w-3.5 text-slate-500" />
            {advisory.current.windSpeedKmh} km/h
          </span>
          <span className="inline-flex items-center gap-1">
            <CloudRain className="h-3.5 w-3.5 text-[#15803D]" />
            {advisory.current.precipitationProbabilityPercent}%
          </span>
        </div>
      </div>

      <Link
        href="/weather"
        className="inline-flex shrink-0 items-center gap-1.5 self-start text-xs font-semibold text-[#15803D] transition hover:underline sm:self-auto"
      >
        <span>{w.fullForecastCta}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
