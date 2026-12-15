import type { SchemeApplicationStatus, SchemeCategory } from "@/lib/types";

export const SCHEME_CATEGORY_STYLES: Record<SchemeCategory, string> = {
  INCOME_SUPPORT: "border-emerald-200 bg-emerald-50 text-[#15803D]",
  CROP_INSURANCE: "border-sky-200 bg-sky-50 text-sky-700",
  IRRIGATION_EQUIPMENT: "border-amber-200 bg-amber-50 text-[#D97706]",
  CREDIT_LOAN: "border-indigo-200 bg-indigo-50 text-indigo-700",
  INFRASTRUCTURE: "border-teal-200 bg-teal-50 text-teal-700",
};

export const BOOKMARK_STATUS_STYLES: Record<SchemeApplicationStatus, string> = {
  SAVED: "border-slate-200 bg-slate-100 text-slate-700",
  DOCUMENTS_READY: "border-amber-200 bg-amber-50 text-[#D97706]",
  APPLIED: "border-sky-200 bg-sky-50 text-sky-700",
  APPROVED: "border-emerald-200 bg-emerald-50 text-[#15803D]",
};

export const INDIAN_AGRI_STATES = [
  "Maharashtra",
  "Punjab",
  "Madhya Pradesh",
  "Karnataka",
  "Gujarat",
  "Uttar Pradesh",
  "Rajasthan",
  "Andhra Pradesh",
  "Telangana",
  "Tamil Nadu",
  "Haryana",
  "Bihar",
] as const;

export function parseDocumentsChecklist(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/,(?![^()]*\))|\n|;/)
    .map((item) => item.trim())
    .filter(Boolean);
}
