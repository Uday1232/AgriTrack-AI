"use client";

import React from "react";
import {
  BookmarkCheck,
  CheckCircle2,
  FileText,
  Landmark,
  MapPin,
  Ruler,
  XCircle,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { GovtSchemeResponse, LanguagePreference } from "@/lib/types";
import { BOOKMARK_STATUS_STYLES, SCHEME_CATEGORY_STYLES } from "./schemeStyles";

interface GovtSchemeCardProps {
  scheme: GovtSchemeResponse;
  language: LanguagePreference;
  t: Dictionary;
  onSelect: (scheme: GovtSchemeResponse) => void;
}

export function GovtSchemeCard({
  scheme,
  language,
  t,
  onSelect,
}: GovtSchemeCardProps) {
  const s = t.schemes;
  const title =
    language === "MR" && scheme.titleMr.trim() ? scheme.titleMr : scheme.titleEn;
  const benefit =
    language === "MR" && scheme.benefitSummaryMr.trim()
      ? scheme.benefitSummaryMr
      : scheme.benefitSummaryEn;

  const stateLabel =
    scheme.stateScope === "ALL_INDIA" ? s.allIndiaLabel : scheme.stateScope;

  const landLabel =
    scheme.maxLandAcres === null
      ? s.noLandLimit
      : `${s.maxLandPrefix} ${scheme.maxLandAcres} ${s.matcher.acreUnit}`;

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 transition hover:border-slate-300">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${SCHEME_CATEGORY_STYLES[scheme.category]}`}
            >
              {s.categories[scheme.category]}
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
              <MapPin className="h-3 w-3 text-slate-500" />
              {stateLabel}
            </span>
          </div>

          {scheme.eligibleForFarmer ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
              <CheckCircle2 className="h-3 w-3" />
              {s.eligibleBadge}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              <XCircle className="h-3 w-3 text-slate-400" />
              {s.ineligibleBadge}
            </span>
          )}
        </div>

        <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Landmark className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="line-clamp-1">{scheme.ministryOrDept}</span>
        </p>

        <h2 className="mt-1.5 text-base font-bold leading-snug text-slate-900">
          {title}
        </h2>

        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
          {benefit}
        </p>

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <Ruler className="h-3.5 w-3.5 text-slate-400" />
            {landLabel}
          </span>

          {scheme.bookmarkStatus && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${BOOKMARK_STATUS_STYLES[scheme.bookmarkStatus]}`}
            >
              <BookmarkCheck className="h-3 w-3" />
              {s.statuses[scheme.bookmarkStatus]}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3.5">
        <button
          type="button"
          onClick={() => onSelect(scheme)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
        >
          <FileText className="h-4 w-4" />
          <span>{s.viewDocumentsCta}</span>
        </button>
      </div>
    </article>
  );
}
