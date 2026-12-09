"use client";

import React from "react";
import {
  Clock,
  IndianRupee,
  Minus,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { formatInr } from "@/components/farmer/formatters";
import type { Dictionary } from "@/lib/i18n";
import type {
  CropAiPlanResponse,
  LanguagePreference,
  PriceTrendDirection,
} from "@/lib/types";

interface PriceForecastCardProps {
  plan: CropAiPlanResponse;
  language: LanguagePreference;
  t: Dictionary;
}

const TREND_STYLES: Record<
  PriceTrendDirection,
  { badge: string; icon: React.ComponentType<{ className?: string }> }
> = {
  RISING: {
    badge: "border-emerald-200 bg-emerald-50 text-[#15803D]",
    icon: TrendingUp,
  },
  STABLE: {
    badge: "border-amber-200 bg-amber-50 text-[#D97706]",
    icon: Minus,
  },
  FALLING: {
    badge: "border-red-200 bg-red-50 text-red-700",
    icon: TrendingDown,
  },
};

export function PriceForecastCard({
  plan,
  language,
  t,
}: PriceForecastCardProps) {
  const fc = t.aiPlan.forecast;
  const trendStyle = TREND_STYLES[plan.priceTrendDirection];
  const TrendIcon = trendStyle.icon;
  const profitPositive = plan.estimatedNetProfit >= 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-slate-900">{fc.title}</h2>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${trendStyle.badge}`}
        >
          <TrendIcon className="h-3.5 w-3.5" />
          {fc.trendLabel}: {fc.trends[plan.priceTrendDirection]}
        </span>
      </div>

      {/* Min / Modal / Max price band */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
          <p className="text-xs font-medium text-slate-500">{fc.minPrice}</p>
          <p className="mt-1 text-lg font-bold text-slate-800 sm:text-xl">
            {formatInr(plan.predictedMinPrice, language)}
          </p>
          <p className="text-[11px] text-slate-500">{fc.perQuintal}</p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <p className="text-xs font-semibold text-[#15803D]">{fc.modalPrice}</p>
          <p className="mt-1 text-lg font-bold text-[#15803D] sm:text-xl">
            {formatInr(plan.predictedModalPrice, language)}
          </p>
          <p className="text-[11px] text-emerald-800">{fc.perQuintal}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
          <p className="text-xs font-medium text-slate-500">{fc.maxPrice}</p>
          <p className="mt-1 text-lg font-bold text-slate-800 sm:text-xl">
            {formatInr(plan.predictedMaxPrice, language)}
          </p>
          <p className="text-[11px] text-slate-500">{fc.perQuintal}</p>
        </div>
      </div>

      {/* Revenue & Net Profit */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{fc.estimatedRevenue}</span>
            <IndianRupee className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-slate-900">
            {formatInr(plan.estimatedRevenue, language)}
          </p>
        </div>

        <div
          className={`rounded-xl border p-4 ${
            profitPositive
              ? "border-emerald-200 bg-emerald-50/60"
              : "border-red-200 bg-red-50/60"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>
              {profitPositive ? fc.projectedNetProfit : fc.projectedNetLoss}
            </span>
            <IndianRupee
              className={`h-4 w-4 ${
                profitPositive ? "text-[#15803D]" : "text-red-600"
              }`}
            />
          </div>
          <p
            className={`mt-1.5 text-xl font-bold ${
              profitPositive ? "text-[#15803D]" : "text-red-700"
            }`}
          >
            {formatInr(Math.abs(plan.estimatedNetProfit), language)}
          </p>
        </div>
      </div>

      {/* Best Selling Window & Advisory */}
      <div className="mt-4 space-y-3">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <div>
            <p className="text-xs font-semibold text-amber-900">
              {fc.bestSellingWindow}
            </p>
            <p className="mt-0.5 text-sm font-medium text-slate-800">
              {plan.bestSellingWindow}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {fc.advisoryTitle}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
            {plan.advisorySummary}
          </p>
          {plan.marketContextSummary && (
            <p className="mt-2.5 border-t border-slate-200/80 pt-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">{fc.marketContext}:</span>{" "}
              {plan.marketContextSummary}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
