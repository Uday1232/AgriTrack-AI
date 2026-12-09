"use client";

import React from "react";
import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { formatDateLabel, formatInr } from "@/components/farmer/formatters";
import type { Dictionary } from "@/lib/i18n";
import type { LanguagePreference, MandiPriceResponse } from "@/lib/types";

interface MandiPricesViewProps {
  prices: MandiPriceResponse[];
  page: number;
  totalPages: number;
  language: LanguagePreference;
  t: Dictionary;
  onPageChange: (nextPage: number) => void;
}

function formatPerKg(modalPerQuintal: number, language: LanguagePreference): string {
  return formatInr(modalPerQuintal / 100, language);
}

export function MandiPricesView({
  prices,
  page,
  totalPages,
  language,
  t,
  onPageChange,
}: MandiPricesViewProps) {
  const tb = t.mandi.table;

  return (
    <div className="space-y-4">
      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-slate-600">
                <th className="px-4 py-3.5">{tb.commodity}</th>
                <th className="px-4 py-3.5">{tb.market}</th>
                <th className="px-4 py-3.5">{tb.arrivalDate}</th>
                <th className="px-4 py-3.5 text-right">{tb.minPrice}</th>
                <th className="px-4 py-3.5 text-right">{tb.maxPrice}</th>
                <th className="px-4 py-3.5 text-right">{tb.modalPrice}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {prices.map((row) => (
                <tr key={row.id} className="transition hover:bg-emerald-50/40">
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-slate-900">{row.commodity}</p>
                    {(row.variety || row.grade) && (
                      <p className="text-xs text-slate-500">
                        {[row.variety, row.grade].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-800">{row.marketName}</p>
                    <p className="text-xs text-slate-500">
                      {row.district}, {row.state}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                    {formatDateLabel(row.arrivalDate, language, row.arrivalDate)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-medium text-slate-700">
                    {formatInr(row.minPrice, language)}
                  </td>
                  <td className="px-4 py-3.5 text-right font-medium text-slate-700">
                    {formatInr(row.maxPrice, language)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <span className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-[#15803D]">
                      {formatInr(row.modalPrice, language)}
                      <span className="ml-0.5 text-xs font-medium">{tb.perQuintalShort}</span>
                    </span>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      {formatPerKg(row.modalPrice, language)}
                      {tb.perKg}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="grid gap-3 md:hidden">
        {prices.map((row) => (
          <article
            key={row.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{row.commodity}</h3>
                {(row.variety || row.grade) && (
                  <p className="text-xs text-slate-500">
                    {[row.variety, row.grade].filter(Boolean).join(" · ")}
                  </p>
                )}
              </div>
              <div className="text-right">
                <span className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-bold text-[#15803D]">
                  {formatInr(row.modalPrice, language)}
                  <span className="ml-0.5 text-xs font-medium">{tb.perQuintalShort}</span>
                </span>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  {formatPerKg(row.modalPrice, language)}
                  {tb.perKg}
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                {row.marketName} ({row.district}, {row.state})
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-[#F8FAFC] p-2.5 text-xs">
              <div>
                <p className="text-slate-500">{tb.minPrice}</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {formatInr(row.minPrice, language)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{tb.maxPrice}</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {formatInr(row.maxPrice, language)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{tb.arrivalDate}</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {formatDateLabel(row.arrivalDate, language, row.arrivalDate)}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <p className="text-xs font-medium text-slate-600">
            {tb.pageLabel} {page + 1} / {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 0}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              {tb.previous}
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              {tb.next}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
