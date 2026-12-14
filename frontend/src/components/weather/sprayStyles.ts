import type { LanguagePreference, SprayVerdict } from "@/lib/types";

export const VERDICT_BADGE_STYLES: Record<SprayVerdict, string> = {
  OPTIMAL: "border-emerald-200 bg-emerald-50 text-[#15803D]",
  CAUTION: "border-amber-200 bg-amber-50 text-[#D97706]",
  AVOID: "border-red-200 bg-red-50 text-red-700",
};

export function formatHourLabel(isoTime: string, language: LanguagePreference): string {
  const parsed = new Date(isoTime);
  if (Number.isNaN(parsed.getTime())) return isoTime.slice(11, 16) || isoTime;
  const locale = language === "MR" ? "mr-IN" : "en-IN";
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

export function formatShortDate(isoDate: string, language: LanguagePreference): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const locale = language === "MR" ? "mr-IN" : "en-IN";
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(parsed);
}
