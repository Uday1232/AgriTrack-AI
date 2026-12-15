"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Newspaper,
  X,
} from "lucide-react";
import { dictionaries, type Dictionary } from "@/lib/i18n";
import type {
  AgriNewsCategory,
  AgriNewsItemResponse,
  LanguagePreference,
} from "@/lib/types";

interface AgriNewsDetailModalProps {
  article: AgriNewsItemResponse | null;
  initialLanguage: LanguagePreference;
  onClose: () => void;
}

const CATEGORY_STYLES: Record<AgriNewsCategory, string> = {
  POLICY_MSP: "border-emerald-200 bg-emerald-50 text-[#15803D]",
  MARKET_TRADE: "border-amber-200 bg-amber-50 text-[#D97706]",
  AGRONOMY_PEST: "border-sky-200 bg-sky-50 text-sky-700",
  WEATHER_BULLETIN: "border-slate-200 bg-slate-100 text-slate-700",
};

function formatDate(iso: string, lang: LanguagePreference): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === "MR" ? "mr-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function parseBulletLines(raw: string | null): string[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\u2022\-*]\s*/, "").trim())
    .filter(Boolean);
}

function splitParagraphs(raw: string): string[] {
  return raw
    .split(/\r?\n\s*\r?\n|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function AgriNewsDetailModal({
  article,
  initialLanguage,
  onClose,
}: AgriNewsDetailModalProps) {
  const [previewLang, setPreviewLang] =
    useState<LanguagePreference>(initialLanguage);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPreviewLang(initialLanguage);
    setCopied(false);
  }, [article, initialLanguage]);

  useEffect(() => {
    if (!article) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [article, onClose]);

  if (!article) return null;

  const t: Dictionary = dictionaries[previewLang];
  const n = t.news;
  const r = n.reader;

  const title =
    previewLang === "MR" && article.titleMr?.trim()
      ? article.titleMr
      : article.titleEn;

  const fullBodyRaw =
    previewLang === "MR"
      ? article.contentMr?.trim() ||
        article.summaryMr?.trim() ||
        article.contentEn?.trim() ||
        article.summaryEn
      : article.contentEn?.trim() || article.summaryEn;

  const paragraphs = splitParagraphs(fullBodyRaw);

  const rawTakeaways =
    previewLang === "MR"
      ? article.keyTakeawaysMr?.trim() || article.keyTakeawaysEn
      : article.keyTakeawaysEn;
  const takeaways = parseBulletLines(rawTakeaways ?? null);

  const handleCopyLink = async () => {
    const shareTarget =
      article.externalUrl ||
      (typeof window !== "undefined" ? window.location.href : "");
    if (!shareTarget) return;
    try {
      await navigator.clipboard.writeText(shareTarget);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in non-HTTPS contexts; ignore silently
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="news-reader-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${CATEGORY_STYLES[article.category]}`}
              >
                {n.categories[article.category]}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                {n.roles[article.targetRole]}
              </span>
              {article.expertAdvisory && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                  <Award className="h-3 w-3" />
                  {n.expertBadge}
                </span>
              )}
            </div>

            <h2
              id="news-reader-title"
              className="mt-2.5 text-lg font-bold leading-snug text-slate-900 sm:text-xl"
            >
              {title}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                <Newspaper className="h-3.5 w-3.5 text-[#15803D]" />
                {article.sourceName}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {formatDate(article.publishedAt, previewLang)}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                <Clock className="h-3.5 w-3.5 text-[#D97706]" />~
                {article.readTimeMinutes} {r.minReadUnit}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              className="flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5 text-xs font-semibold"
              role="group"
              aria-label={r.languagePreview}
            >
              <button
                type="button"
                onClick={() => setPreviewLang("MR")}
                className={`rounded-md px-2 py-1 transition ${
                  previewLang === "MR"
                    ? "bg-[#15803D] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => setPreviewLang("EN")}
                className={`rounded-md px-2 py-1 transition ${
                  previewLang === "EN"
                    ? "bg-[#15803D] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={r.close}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Reader Body */}
        <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {takeaways.length > 0 && (
            <section className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4">
              <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#15803D]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{r.keyTakeawaysTitle}</span>
              </h3>
              <ul className="mt-2.5 space-y-2">
                {takeaways.map((point, idx) => (
                  <li
                    key={`${idx}-${point.slice(0, 16)}`}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
                  >
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#15803D]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              <BookOpen className="h-3.5 w-3.5 text-slate-400" />
              <span>{r.fullArticleTitle}</span>
            </h3>
            <div className="mt-3 space-y-3.5 text-[15px] leading-relaxed text-slate-700">
              {paragraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-[#F8FAFC] px-5 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              {r.close}
            </button>

            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#15803D]" />
                  <span className="text-[#15803D]">{r.linkCopied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-slate-500" />
                  <span>{r.copyLink}</span>
                </>
              )}
            </button>
          </div>

          {article.externalUrl && (
            <a
              href={article.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              <span>{r.openOfficialSource}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
