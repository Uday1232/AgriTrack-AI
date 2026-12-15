"use client";

import React from "react";
import {
  Award,
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  ListChecks,
  Newspaper,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type {
  AgriNewsCategory,
  AgriNewsItemResponse,
  LanguagePreference,
} from "@/lib/types";

interface AgriNewsCardProps {
  item: AgriNewsItemResponse;
  language: LanguagePreference;
  t: Dictionary;
  onReadMore: (item: AgriNewsItemResponse) => void;
}

const CATEGORY_STYLES: Record<AgriNewsCategory, string> = {
  POLICY_MSP: "border-emerald-200 bg-emerald-50 text-[#15803D]",
  MARKET_TRADE: "border-amber-200 bg-amber-50 text-[#D97706]",
  AGRONOMY_PEST: "border-sky-200 bg-sky-50 text-sky-700",
  WEATHER_BULLETIN: "border-slate-200 bg-slate-100 text-slate-700",
};

function formatPublishedDate(iso: string, language: LanguagePreference): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const locale = language === "MR" ? "mr-IN" : "en-IN";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function countTakeaways(raw: string | null): number {
  if (!raw || !raw.trim()) return 0;
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean).length;
}

export function AgriNewsCard({
  item,
  language,
  t,
  onReadMore,
}: AgriNewsCardProps) {
  const n = t.news;
  const title =
    language === "MR" && item.titleMr && item.titleMr.trim()
      ? item.titleMr
      : item.titleEn;
  const summary =
    language === "MR" && item.summaryMr && item.summaryMr.trim()
      ? item.summaryMr
      : item.summaryEn;

  const takeawaysCount =
    language === "MR"
      ? countTakeaways(item.keyTakeawaysMr) || countTakeaways(item.keyTakeawaysEn)
      : countTakeaways(item.keyTakeawaysEn);

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 transition hover:border-slate-300 sm:p-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${CATEGORY_STYLES[item.category]}`}
            >
              {n.categories[item.category]}
            </span>

            {item.expertAdvisory && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                <Award className="h-3 w-3" />
                {n.expertBadge}
              </span>
            )}
          </div>

          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {n.roles[item.targetRole]}
          </span>
        </div>

        <h2 className="mt-3 text-base font-bold leading-snug text-slate-900 sm:text-lg">
          {title}
        </h2>

        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
          {summary}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-medium text-slate-600">
            <Clock className="h-3.5 w-3.5 text-[#D97706]" />~
            {item.readTimeMinutes || 2} {n.minReadSuffix}
          </span>
          {takeawaysCount > 0 && (
            <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
              <ListChecks className="h-3.5 w-3.5" />
              {takeawaysCount} {n.takeawaysUnit}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
            <Newspaper className="h-3.5 w-3.5 text-[#15803D]" />
            {item.sourceName}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {formatPublishedDate(item.publishedAt, language)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {item.externalUrl && (
            <a
              href={item.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 hover:underline"
            >
              <span>{n.readSource}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          <button
            type="button"
            onClick={() => onReadMore(item)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-[#15803D] transition hover:bg-emerald-100"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{n.readFullArticle}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
