"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

interface RiskAlertsCardProps {
  alerts: string[];
  t: Dictionary;
}

export function RiskAlertsCard({ alerts, t }: RiskAlertsCardProps) {
  return (
    <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex items-center gap-2 border-b border-amber-100 pb-4">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
          <AlertTriangle className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            {t.aiPlan.alerts.title}
          </h2>
          <p className="text-xs text-slate-500">{t.aiPlan.alerts.subtitle}</p>
        </div>
      </div>

      <ul className="mt-4 space-y-2.5">
        {alerts.map((alert, idx) => (
          <li
            key={`${idx}-${alert.slice(0, 16)}`}
            className="flex items-start gap-2.5 rounded-xl border border-amber-100 bg-amber-50/50 p-3 text-sm text-slate-800"
          >
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#D97706]" />
            <span>{alert}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
