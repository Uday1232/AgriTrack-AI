"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CloudRain,
  Droplets,
  ShieldAlert,
  Sprout,
  Thermometer,
  Wind,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { SprayVerdict, WeatherAdvisoryResponse } from "@/lib/types";
import { VERDICT_BADGE_STYLES } from "./sprayStyles";

interface SprayAdvisoryCardProps {
  advisory: WeatherAdvisoryResponse;
  t: Dictionary;
}

function VerdictIcon({ verdict }: { verdict: SprayVerdict }) {
  switch (verdict) {
    case "OPTIMAL":
      return <CheckCircle2 className="h-5 w-5 text-[#15803D]" />;
    case "CAUTION":
      return <AlertTriangle className="h-5 w-5 text-[#D97706]" />;
    case "AVOID":
      return <ShieldAlert className="h-5 w-5 text-red-700" />;
  }
}

export function SprayAdvisoryCard({ advisory, t }: SprayAdvisoryCardProps) {
  const w = t.weather;
  const c = advisory.current;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200/80 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-500">
              {w.verdictBadgeTitle} · {advisory.district}, {advisory.state}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-bold ${VERDICT_BADGE_STYLES[advisory.sprayVerdict]}`}
              >
                <VerdictIcon verdict={advisory.sprayVerdict} />
                {w.verdicts[advisory.sprayVerdict]}
              </span>
            </div>
            <p className="pt-1 text-sm text-slate-700">{advisory.sprayReason}</p>
          </div>

          <div className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 sm:max-w-xs">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
              <Clock className="h-3.5 w-3.5" />
              {w.bestWindowLabel}
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {advisory.bestSprayingWindow}
            </p>
          </div>
        </div>

        {/* 4 Current Metrics */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{w.currentTemp}</span>
              <Thermometer className="h-4 w-4 text-[#D97706]" />
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900">{c.temperatureC}°C</p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{w.humidity}</span>
              <Droplets className="h-4 w-4 text-sky-600" />
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900">
              {c.relativeHumidityPercent}%
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{w.windSpeed}</span>
              <Wind className="h-4 w-4 text-slate-600" />
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900">
              {c.windSpeedKmh} <span className="text-xs font-medium text-slate-500">km/h</span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{w.rainChance}</span>
              <CloudRain className="h-4 w-4 text-[#15803D]" />
            </div>
            <p className="mt-1.5 text-xl font-bold text-slate-900">
              {c.precipitationProbabilityPercent}%
            </p>
          </div>
        </div>
      </div>

      {/* Irrigation & Fungal Watch Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <p className="flex items-center gap-2 text-xs font-bold text-[#15803D]">
            <Sprout className="h-4 w-4" />
            {w.irrigationLabel}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {advisory.irrigationAdvice}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <p className="flex items-center gap-2 text-xs font-bold text-[#D97706]">
            <ShieldAlert className="h-4 w-4" />
            {w.fungalWatchLabel}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            {advisory.fungalRiskAlert}
          </p>
        </div>
      </div>
    </div>
  );
}
