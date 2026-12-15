"use client";

import React, { useEffect, useState } from "react";
import {
  BookmarkCheck,
  CheckCircle2,
  ExternalLink,
  Landmark,
  MapPin,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type {
  GovtSchemeResponse,
  LanguagePreference,
  Role,
  SchemeApplicationStatus,
} from "@/lib/types";
import {
  BOOKMARK_STATUS_STYLES,
  SCHEME_CATEGORY_STYLES,
  parseDocumentsChecklist,
} from "./schemeStyles";

interface SchemeDetailsModalProps {
  scheme: GovtSchemeResponse | null;
  userRole: Role;
  language: LanguagePreference;
  t: Dictionary;
  onClose: () => void;
  onSaveBookmark: (
    schemeId: string,
    status: SchemeApplicationStatus,
    notes: string | null
  ) => Promise<void>;
  onRemoveBookmark: (schemeId: string) => Promise<void>;
}

const APPLICATION_STAGES: SchemeApplicationStatus[] = [
  "SAVED",
  "DOCUMENTS_READY",
  "APPLIED",
  "APPROVED",
];

export function SchemeDetailsModal({
  scheme,
  userRole,
  language,
  t,
  onClose,
  onSaveBookmark,
  onRemoveBookmark,
}: SchemeDetailsModalProps) {
  const [checkedDocs, setCheckedDocs] = useState<Record<number, boolean>>({});
  const [selectedStatus, setSelectedStatus] =
    useState<SchemeApplicationStatus>("SAVED");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!scheme) return;
    setCheckedDocs({});
    setSelectedStatus(scheme.bookmarkStatus ?? "SAVED");
    setNotes(scheme.bookmarkNotes ?? "");
    setFeedback(null);
  }, [scheme]);

  useEffect(() => {
    if (!scheme) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scheme, onClose]);

  if (!scheme) return null;

  const s = t.schemes;
  const m = s.modal;

  const title =
    language === "MR" && scheme.titleMr.trim() ? scheme.titleMr : scheme.titleEn;
  const benefit =
    language === "MR" && scheme.benefitSummaryMr.trim()
      ? scheme.benefitSummaryMr
      : scheme.benefitSummaryEn;
  const eligibility =
    language === "MR" && scheme.eligibilityCriteriaMr.trim()
      ? scheme.eligibilityCriteriaMr
      : scheme.eligibilityCriteriaEn;
  const rawDocs =
    language === "MR" && scheme.documentsRequiredMr.trim()
      ? scheme.documentsRequiredMr
      : scheme.documentsRequiredEn;
  const docsChecklist = parseDocumentsChecklist(rawDocs);

  const stateLabel =
    scheme.stateScope === "ALL_INDIA" ? s.allIndiaLabel : scheme.stateScope;

  const toggleDoc = (idx: number) => {
    setCheckedDocs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await onSaveBookmark(
        scheme.id,
        selectedStatus,
        notes.trim() ? notes.trim() : null
      );
      setFeedback({ tone: "success", text: m.trackerSavedSuccess });
    } catch {
      setFeedback({ tone: "error", text: m.trackerSaveError });
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    setFeedback(null);
    try {
      await onRemoveBookmark(scheme.id);
      setSelectedStatus("SAVED");
      setNotes("");
      setFeedback({ tone: "success", text: m.trackerRemovedSuccess });
    } catch {
      setFeedback({ tone: "error", text: m.trackerSaveError });
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scheme-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${SCHEME_CATEGORY_STYLES[scheme.category]}`}
              >
                {s.categories[scheme.category]}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                <MapPin className="h-3 w-3 text-slate-500" />
                {stateLabel}
              </span>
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

            <h2
              id="scheme-modal-title"
              className="mt-2 text-lg font-bold text-slate-900 sm:text-xl"
            >
              {title}
            </h2>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Landmark className="h-3.5 w-3.5 text-slate-400" />
              {scheme.ministryOrDept}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={m.close}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Benefits */}
          <section className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#15803D]">
              {m.benefitsTitle}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {benefit}
            </p>
          </section>

          {/* Eligibility */}
          <section>
            <h3 className="text-sm font-bold text-slate-900">
              {m.eligibilityTitle}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {eligibility}
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
              {scheme.eligibleForFarmer ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
              ) : (
                <XCircle className="h-3.5 w-3.5 text-[#D97706]" />
              )}
              <span>{scheme.eligibilityReason}</span>
            </p>
          </section>

          {/* Documents Checklist */}
          <section className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <h3 className="text-sm font-bold text-slate-900">
              {m.documentsTitle}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {m.documentsSubtitle}
            </p>
            <ul className="mt-3 space-y-2">
              {docsChecklist.map((doc, idx) => (
                <li key={`${doc}-${idx}`}>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-sm text-slate-700 transition hover:border-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(checkedDocs[idx])}
                      onChange={() => toggleDoc(idx)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#15803D]"
                    />
                    <span
                      className={
                        checkedDocs[idx]
                          ? "text-slate-400 line-through"
                          : "text-slate-700"
                      }
                    >
                      {doc}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>

          {/* Farmer Application Tracker */}
          {userRole === "FARMER" ? (
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {m.trackerTitle}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {m.trackerSubtitle}
                  </p>
                </div>
                {scheme.bookmarkStatus && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${BOOKMARK_STATUS_STYLES[scheme.bookmarkStatus]}`}
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    {s.statuses[scheme.bookmarkStatus]}
                  </span>
                )}
              </div>

              <div className="mt-3">
                <span className="block text-xs font-semibold text-slate-700">
                  {m.statusLabel}
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {APPLICATION_STAGES.map((stage) => {
                    const active = selectedStatus === stage;
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setSelectedStatus(stage)}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                          active
                            ? "border-[#15803D] bg-emerald-50 text-[#15803D]"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {s.statuses[stage]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3">
                <label
                  htmlFor="scheme-tracker-notes"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {m.notesLabel}
                </label>
                <textarea
                  id="scheme-tracker-notes"
                  rows={2}
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={m.notesPlaceholder}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none"
                />
              </div>

              {feedback && (
                <p
                  className={`mt-2 text-xs font-medium ${
                    feedback.tone === "success"
                      ? "text-[#15803D]"
                      : "text-red-600"
                  }`}
                >
                  {feedback.text}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={saving || removing}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  <span>{saving ? m.savingTracker : m.saveTracker}</span>
                </button>

                {scheme.bookmarkStatus && (
                  <button
                    type="button"
                    disabled={saving || removing}
                    onClick={handleRemove}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{removing ? m.removingBookmark : m.removeBookmark}</span>
                  </button>
                )}
              </div>
            </section>
          ) : (
            <p className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-slate-600">
              {m.nonFarmerHint}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-[#F8FAFC] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            {m.close}
          </button>

          <a
            href={scheme.officialPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#D97706] px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700"
          >
            <span>{m.openPortalCta}</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
