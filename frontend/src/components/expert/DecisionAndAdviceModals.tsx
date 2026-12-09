"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { Dictionary } from "@/lib/i18n";
import type {
  CompleteConsultationPayload,
  ConsultationResponse,
} from "@/lib/types";

interface ApproveScheduleModalProps {
  consultation: ConsultationResponse;
  t: Dictionary;
  onClose: () => void;
  onConfirm: (consultationId: string, scheduledTimeIso: string | null) => Promise<void>;
}

function toLocalDateTimeInput(iso: string | null): string {
  const base = iso ? new Date(iso) : new Date(Date.now() + 3600 * 1000);
  if (Number.isNaN(base.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}T${pad(base.getHours())}:${pad(base.getMinutes())}`;
}

export function ApproveScheduleModal({
  consultation,
  t,
  onClose,
  onConfirm,
}: ApproveScheduleModalProps) {
  const dm = t.consultations.expertPortal.decisionModal;
  const [dateTimeLocal, setDateTimeLocal] = useState(
    toLocalDateTimeInput(consultation.preferredTime)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const scheduledIso = dateTimeLocal ? new Date(dateTimeLocal).toISOString() : null;
    setSubmitting(true);
    try {
      await onConfirm(consultation.id, scheduledIso);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.consultations.feedback.actionError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{dm.title}</h2>
            <p className="mt-0.5 text-xs text-slate-600">{dm.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dm.cancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-xs">
            <p className="font-bold text-slate-900">{consultation.issueTitle}</p>
            <p className="mt-0.5 text-slate-600">{consultation.farmerName}</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {dm.scheduledTimeLabel}
            </label>
            <input
              type="datetime-local"
              value={dateTimeLocal}
              onChange={(e) => setDateTimeLocal(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {dm.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? dm.confirming : dm.confirmApprove}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CompleteAdviceModalProps {
  consultationId: string;
  issueTitle: string;
  t: Dictionary;
  onClose: () => void;
  onConfirm: (consultationId: string, payload: CompleteConsultationPayload) => Promise<void>;
}

export function CompleteAdviceModal({
  consultationId,
  issueTitle,
  t,
  onClose,
  onConfirm,
}: CompleteAdviceModalProps) {
  const am = t.consultations.expertPortal.adviceModal;
  const [adviceNotes, setAdviceNotes] = useState("");
  const [recommendedActions, setRecommendedActions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!adviceNotes.trim()) {
      setError(am.adviceRequired);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(consultationId, {
        adviceNotes: adviceNotes.trim(),
        recommendedActions: recommendedActions.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t.consultations.feedback.actionError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{am.title}</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {issueTitle} — {am.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={am.cancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {am.adviceNotesLabel} *
            </label>
            <textarea
              rows={4}
              required
              maxLength={4000}
              value={adviceNotes}
              onChange={(e) => setAdviceNotes(e.target.value)}
              placeholder={am.adviceNotesPlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {am.recommendedActionsLabel}
            </label>
            <textarea
              rows={3}
              maxLength={4000}
              value={recommendedActions}
              onChange={(e) => setRecommendedActions(e.target.value)}
              placeholder={am.recommendedActionsPlaceholder}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {am.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? am.saving : am.confirmSave}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
