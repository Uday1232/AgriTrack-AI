"use client";

import React from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { formatDateLabel, formatInr } from "@/components/farmer/formatters";
import type { Dictionary } from "@/lib/i18n";
import type { LanguagePreference, MandiTrendsResponse } from "@/lib/types";

interface MandiTrendChartProps {
  trends: MandiTrendsResponse | null;
  loading: boolean;
  language: LanguagePreference;
  t: Dictionary;
}

export function MandiTrendChart({
  trends,
  loading,
  language,
  t,
}: MandiTrendChartProps) {
  const tr = t.mandi.trend;

  if (loading) {
    return (
      <div className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
    );
  }

  const points = trends?.points ?? [];
  if (!trends || points.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900">{tr.title}</h2>
        <p className="mt-1 text-xs text-slate-500">{tr.noTrendData}</p>
      </div>
    );
  }

  const values = points.map((p) => p.avgModalPrice);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal || 1;

  const svgWidth = 640;
  const svgHeight = 140;
  const padX = 16;
  const padY = 18;
  const usableW = svgWidth - padX * 2;
  const usableH = svgHeight - padY * 2;

  const coords = points.map((point, index) => {
    const x =
      points.length === 1
        ? svgWidth / 2
        : padX + (index / (points.length - 1)) * usableW;
    const y =
      padY + usableH - ((point.avgModalPrice - minVal) / span) * usableH;
    return { x, y, point };
  });

  const linePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const areaPoints = `${firstCoord.x.toFixed(1)},${(svgHeight - padY).toFixed(1)} ${linePoints} ${lastCoord.x.toFixed(1)},${(svgHeight - padY).toFixed(1)}`;

  const firstPrice = points[0].avgModalPrice;
  const latestPrice = points[points.length - 1].avgModalPrice;
  const delta = latestPrice - firstPrice;
  const pctChange = firstPrice > 0 ? (delta / firstPrice) * 100 : 0;
  const upward = delta >= 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">
              {tr.title}: {trends.commodity}
            </h2>
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-[#D97706]">
              {trends.state ?? tr.allIndia}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{tr.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-lg font-bold text-slate-900">
              {formatInr(latestPrice, language)}
              <span className="ml-1 text-xs font-medium text-slate-500">
                {t.mandi.table.perQuintalShort}
              </span>
            </p>
            <p
              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                upward ? "text-[#15803D]" : "text-red-600"
              }`}
            >
              {upward ? (
                <TrendingUp className="h-3.5 w-3.5" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5" />
              )}
              {upward ? "+" : ""}
              {pctChange.toFixed(1)}% ({points.length}d)
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-32 w-full overflow-visible"
          role="img"
          aria-label={`${trends.commodity} ${tr.title}`}
        >
          <defs>
            <linearGradient id="mandiTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#15803D" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#15803D" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <line
            x1={padX}
            y1={padY}
            x2={svgWidth - padX}
            y2={padY}
            stroke="#E2E8F0"
            strokeDasharray="4 4"
          />
          <line
            x1={padX}
            y1={svgHeight - padY}
            x2={svgWidth - padX}
            y2={svgHeight - padY}
            stroke="#E2E8F0"
          />

          {coords.length > 1 && (
            <polygon points={areaPoints} fill="url(#mandiTrendFill)" />
          )}

          {coords.length > 1 && (
            <polyline
              fill="none"
              stroke="#15803D"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={linePoints}
            />
          )}

          {coords.map((c, idx) => (
            <circle
              key={c.point.date}
              cx={c.x}
              cy={c.y}
              r={idx === coords.length - 1 ? 4.5 : 3}
              fill={idx === coords.length - 1 ? "#D97706" : "#15803D"}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            >
              <title>
                {`${c.point.date}: ${formatInr(c.point.avgModalPrice, language)} (${c.point.marketCount} ${tr.marketsCount})`}
              </title>
            </circle>
          ))}
        </svg>

        <div className="mt-1 flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span>{formatDateLabel(points[0].date, language, points[0].date)}</span>
          <span>
            {formatInr(minVal, language)} — {formatInr(maxVal, language)}
          </span>
          <span>
            {formatDateLabel(
              points[points.length - 1].date,
              language,
              points[points.length - 1].date
            )}
          </span>
        </div>
      </div>
    </div>
  );
}
