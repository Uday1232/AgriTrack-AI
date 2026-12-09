"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { Dictionary } from "@/lib/i18n";
import type {
  CreateConsultationPayload,
  CropResponse,
  ExpertSummaryResponse,
} from "@/lib/types";

interface BookConsultationModalProps {
  expert: ExpertSummaryResponse;
  crops: CropResponse[];
  t: Dictionary;
  onClose: () => void;
  onSubmit: (payload: CreateConsultationPayload) => Promise<void>;
}

export function BookConsultationModal({
  expert,
  crops,
  t,
  onClose,
  onSubmit,
}: BookConsultationModalProps) {
  const bm = t.consultations.farmerGuidance.bookingModal;
  const [farmerCropId, setFarmerCropId] = useState(crops[0]?.id ?? "");
  const [issueTitle, setIssueTitle] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [cropImageUrl, setCropImageUrl] = useState("");
  const [previewFailed, setPreviewFailed] = useState(false);
  const [preferredTimeLocal, setPreferredTimeLocal] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!issueTitle.trim() || !issueDescription.trim()) {
      setError(bm.validationRequired);
      return;
    }

    const preferredTime = preferredTimeLocal
      ? new Date(preferredTimeLocal).toISOString()
      : null;

    setSubmitting(true);
    try {
      await onSubmit({
        expertId: expert.userId,
        farmerCropId: farmerCropId || null,
        issueTitle: issueTitle.trim(),
        issueDescription: issueDescription.trim(),
        cropImageUrl: cropImageUrl.trim() || null,
        preferredTime,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = err.fieldErrors
          ? Object.values(err.fieldErrors)[0]
          : undefined;
        setError(firstField || err.message);
      } else {
        setError(t.consultations.feedback.actionError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{bm.title}</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {expert.fullName} ({expert.specialization}) — {bm.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={bm.cancel}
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
              {bm.cropLabel}
            </label>
            <select
              value={farmerCropId}
              onChange={(e) => setFarmerCropId(e.target.value)}
              className={inputClass}
            >
              <option value="">{bm.noCropOption}</option>
              {crops.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {crop.cropName}
                  {crop.variety ? ` (${crop.variety})` : ""} — {crop.areaAcres}{" "}
                  {t.farmer.kpis.acresUnit}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {bm.issueTitleLabel} *
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={issueTitle}
              onChange={(e) => setIssueTitle(e.target.value)}
              placeholder={bm.issueTitlePlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {bm.issueDescriptionLabel} *
            </label>
            <textarea
              rows={3}
              required
              maxLength={4000}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder={bm.issueDescriptionPlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {bm.imageUrlLabel}
            </label>
            <input
              type="url"
              maxLength={500}
              value={cropImageUrl}
              onChange={(e) => {
                setCropImageUrl(e.target.value);
                setPreviewFailed(false);
              }}
              placeholder={bm.imageUrlPlaceholder}
              className={inputClass}
            />
            {cropImageUrl.trim().startsWith("http") && !previewFailed && (
              <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cropImageUrl.trim()}
                  alt="Crop preview"
                  onError={() => setPreviewFailed(true)}
                  className="max-h-36 w-full object-cover"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {bm.preferredTimeLabel}
            </label>
            <input
              type="datetime-local"
              value={preferredTimeLocal}
              onChange={(e) => setPreferredTimeLocal(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {bm.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? bm.submitting : bm.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
