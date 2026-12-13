"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  MapPin,
  Sprout,
  Star,
  UserCheck,
  Video,
  XCircle,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { resolveImageUrl } from "@/lib/image-upload";
import type {
  ConsultationResponse,
  ConsultationStatus,
  LanguagePreference,
} from "@/lib/types";

interface ConsultationRequestCardProps {
  consultation: ConsultationResponse;
  viewerRole: "FARMER" | "EXPERT";
  language: LanguagePreference;
  t: Dictionary;
  busy: boolean;
  onApprove?: (consultation: ConsultationResponse) => void;
  onReject?: (consultation: ConsultationResponse) => void;
  onComplete?: (consultation: ConsultationResponse) => void;
  onCancel?: (consultation: ConsultationResponse) => void;
  onRate?: (consultation: ConsultationResponse) => void;
  onExportPdf?: (consultation: ConsultationResponse) => void;
}

const STATUS_BADGES: Record<ConsultationStatus, string> = {
  REQUESTED: "border-amber-200 bg-amber-50 text-[#D97706]",
  APPROVED: "border-emerald-200 bg-emerald-50 text-[#15803D]",
  COMPLETED: "border-slate-300 bg-slate-100 text-slate-800",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  CANCELLED: "border-slate-200 bg-slate-50 text-slate-500",
};

function formatDateTime(
  iso: string | null,
  language: LanguagePreference,
  fallback: string
): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  const locale = language === "MR" ? "mr-IN" : "en-IN";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ConsultationRequestCard({
  consultation,
  viewerRole,
  language,
  t,
  busy,
  onApprove,
  onReject,
  onComplete,
  onCancel,
  onRate,
  onExportPdf,
}: ConsultationRequestCardProps) {
  const [imageHidden, setImageHidden] = useState(false);
  const c = t.consultations;

  const locationText =
    consultation.farmerDistrict && consultation.farmerState
      ? `${consultation.farmerDistrict}, ${consultation.farmerState}`
      : consultation.farmerState || consultation.farmerDistrict;

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 transition hover:border-slate-300 sm:p-6">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 sm:text-lg">
              {consultation.issueTitle}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                <UserCheck className="h-3.5 w-3.5 text-[#15803D]" />
                {viewerRole === "EXPERT"
                  ? consultation.farmerName
                  : consultation.expertName}
              </span>
              {viewerRole === "FARMER" && consultation.expertSpecialization && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                  {consultation.expertSpecialization}
                </span>
              )}
              {viewerRole === "EXPERT" && locationText && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                  {locationText}
                </span>
              )}
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_BADGES[consultation.status]}`}
          >
            {c.statuses[consultation.status]}
          </span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          {consultation.issueDescription}
        </p>

        {(() => {
          const resolvedImageUrl = resolveImageUrl(consultation.cropImageUrl);
          if (!resolvedImageUrl || imageHidden) return null;
          return (
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolvedImageUrl}
                alt={consultation.issueTitle}
                onError={() => setImageHidden(true)}
                className="max-h-44 w-full object-cover"
              />
            </div>
          );
        })()}

        {/* Linked Crop Snapshot */}
        {consultation.linkedCrop && (
          <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-[#15803D]">
              <Sprout className="h-3.5 w-3.5" />
              {c.linkedCrop}: {consultation.linkedCrop.cropName}
              {consultation.linkedCrop.variety
                ? ` (${consultation.linkedCrop.variety})`
                : ""}
            </p>
            <p className="mt-1 text-slate-600">
              {consultation.linkedCrop.areaAcres} {t.farmer.kpis.acresUnit} ·{" "}
              {t.farmer.statuses[consultation.linkedCrop.status]} ·{" "}
              {consultation.linkedCrop.district}, {consultation.linkedCrop.state}
            </p>
          </div>
        )}

        {/* Timing */}
        <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-xs sm:grid-cols-2">
          <div>
            <span className="flex items-center gap-1 text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              {c.preferredTime}
            </span>
            <p className="mt-0.5 font-semibold text-slate-800">
              {formatDateTime(consultation.preferredTime, language, c.notSpecified)}
            </p>
          </div>
          <div>
            <span className="flex items-center gap-1 text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-[#15803D]" />
              {c.scheduledTime}
            </span>
            <p className="mt-0.5 font-semibold text-slate-800">
              {formatDateTime(consultation.scheduledTime, language, c.notSpecified)}
            </p>
          </div>
        </div>

        {/* Saved Advice Note */}
        {consultation.status === "COMPLETED" && consultation.adviceNotes && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#15803D]">
              <ClipboardCheck className="h-4 w-4" />
              {c.adviceNotes}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-800">
              {consultation.adviceNotes}
            </p>
            {consultation.recommendedActions && (
              <div className="mt-2 border-t border-emerald-200/70 pt-2">
                <p className="text-xs font-semibold text-slate-700">
                  {c.recommendedActions}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-700">
                  {consultation.recommendedActions}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
        {consultation.status === "APPROVED" && (
          <Link
            href={`/consultations/${consultation.id}/call`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800"
          >
            <Video className="h-3.5 w-3.5" />
            {c.joinVideoCall}
          </Link>
        )}

        {viewerRole === "EXPERT" && consultation.status === "REQUESTED" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onApprove?.(consultation)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {c.expertPortal.actions.approveAndSchedule}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onReject?.(consultation)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              {c.expertPortal.actions.reject}
            </button>
          </>
        )}

        {viewerRole === "EXPERT" && consultation.status === "APPROVED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onComplete?.(consultation)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-[#D97706] transition hover:bg-amber-100 disabled:opacity-50"
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            {c.expertPortal.actions.completeAndSave}
          </button>
        )}

        {viewerRole === "FARMER" && consultation.status === "REQUESTED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onCancel?.(consultation)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <XCircle className="h-3.5 w-3.5" />
            {c.farmerGuidance.cancelRequest}
          </button>
        )}

        {consultation.status === "COMPLETED" && (
          <>
            {onExportPdf && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onExportPdf(consultation)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5 text-slate-500" />
                {t.pdf.exportPdf}
              </button>
            )}

            {consultation.hasReviewedByCurrentUser ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.reviews.ratedBadge}
              </span>
            ) : (
              onRate && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRate(consultation)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#D97706] transition hover:bg-amber-50 disabled:opacity-50"
                >
                  <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
                  {t.reviews.rateExperience}
                </button>
              )
            )}
          </>
        )}
      </div>
    </article>
  );
}
