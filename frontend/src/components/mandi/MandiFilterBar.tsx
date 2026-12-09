"use client";

import React from "react";
import { RefreshCw, RotateCcw, Search } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { LanguagePreference, MandiFiltersResponse } from "@/lib/types";

interface MandiFilterBarProps {
  filtersData: MandiFiltersResponse;
  selectedState: string;
  selectedDistrict: string;
  selectedCommodity: string;
  searchText: string;
  lastSyncedAt: string | null;
  syncing: boolean;
  language: LanguagePreference;
  t: Dictionary;
  onStateChange: (state: string) => void;
  onDistrictChange: (district: string) => void;
  onCommodityChange: (commodity: string) => void;
  onSearchChange: (search: string) => void;
  onReset: () => void;
  onRefresh: () => void;
}

function formatTimestamp(iso: string | null, language: LanguagePreference, fallback: string): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  const locale = language === "MR" ? "mr-IN" : "en-IN";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function MandiFilterBar({
  filtersData,
  selectedState,
  selectedDistrict,
  selectedCommodity,
  searchText,
  lastSyncedAt,
  syncing,
  language,
  t,
  onStateChange,
  onDistrictChange,
  onCommodityChange,
  onSearchChange,
  onReset,
  onRefresh,
}: MandiFilterBarProps) {
  const f = t.mandi.filters;
  const hasFilters = Boolean(
    selectedState || selectedDistrict || selectedCommodity || searchText.trim()
  );

  const selectClass =
    "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            {f.stateLabel}
          </label>
          <select
            value={selectedState}
            onChange={(e) => onStateChange(e.target.value)}
            className={selectClass}
          >
            <option value="">{f.allStates}</option>
            {filtersData.states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            {f.districtLabel}
          </label>
          <select
            value={selectedDistrict}
            onChange={(e) => onDistrictChange(e.target.value)}
            className={selectClass}
          >
            <option value="">{f.allDistricts}</option>
            {filtersData.districts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            {f.commodityLabel}
          </label>
          <select
            value={selectedCommodity}
            onChange={(e) => onCommodityChange(e.target.value)}
            className={selectClass}
          >
            <option value="">{f.allCommodities}</option>
            {filtersData.commodities.map((comm) => (
              <option key={comm} value={comm}>
                {comm}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            {f.searchLabel}
          </label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={f.searchPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
        <p className="text-xs text-slate-500">
          <span className="font-medium text-slate-700">{t.mandi.lastUpdated}:</span>{" "}
          {formatTimestamp(lastSyncedAt, language, t.mandi.notSyncedYet)}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {hasFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {f.reset}
            </button>
          )}

          <button
            type="button"
            disabled={syncing}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? t.mandi.refreshing : t.mandi.refreshRates}
          </button>
        </div>
      </div>
    </div>
  );
}
