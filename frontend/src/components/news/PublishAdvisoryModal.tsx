"use client";

import React, { useState } from "react";
import { Award, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { Dictionary } from "@/lib/i18n";
import type {
  AgriNewsCategory,
  AgriNewsTargetRole,
  CreateExpertAdvisoryPayload,
} from "@/lib/types";

interface PublishAdvisoryModalProps {
  t: Dictionary;
  onClose: () => void;
  onSubmit: (payload: CreateExpertAdvisoryPayload) => Promise<void>;
}

const CATEGORIES: AgriNewsCategory[] = [
  "AGRONOMY_PEST",
  "WEATHER_BULLETIN",
  "POLICY_MSP",
  "MARKET_TRADE",
];

const TARGET_ROLES: AgriNewsTargetRole[] = ["FARMER", "ALL", "BUYER", "EXPERT"];

export function PublishAdvisoryModal({
  t,
  onClose,
  onSubmit,
}: PublishAdvisoryModalProps) {
  const m = t.news.modal;
  const [category, setCategory] = useState<AgriNewsCategory>("AGRONOMY_PEST");
  const [targetRole, setTargetRole] = useState<AgriNewsTargetRole>("FARMER");
  const [titleEn, setTitleEn] = useState("");
  const [titleMr, setTitleMr] = useState("");
  const [summaryEn, setSummaryEn] = useState("");
  const [summaryMr, setSummaryMr] = useState("");
  const [contentEn, setContentEn] = useState("");
  const [contentMr, setContentMr] = useState("");
  const [keyTakeawaysEn, setKeyTakeawaysEn] = useState("");
  const [keyTakeawaysMr, setKeyTakeawaysMr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!titleEn.trim() || !summaryEn.trim()) {
      setError(m.validationRequired);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        category,
        targetRole,
        titleEn: titleEn.trim(),
        titleMr: titleMr.trim() || null,
        summaryEn: summaryEn.trim(),
        summaryMr: summaryMr.trim() || null,
        contentEn: contentEn.trim() || null,
        contentMr: contentMr.trim() || null,
        keyTakeawaysEn: keyTakeawaysEn.trim() || null,
        keyTakeawaysMr: keyTakeawaysMr.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t.news.loadError
      );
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
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#15803D]">
              <Award className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{m.title}</h2>
              <p className="mt-0.5 text-xs text-slate-600">{m.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={m.cancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {m.categoryLabel}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AgriNewsCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.news.categories[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {m.targetRoleLabel}
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as AgriNewsTargetRole)}
                className={inputClass}
              >
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t.news.roles[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {m.titleEnLabel} *
            </label>
            <input
              type="text"
              required
              maxLength={300}
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder={m.titleEnPlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {m.titleMrLabel}
            </label>
            <input
              type="text"
              maxLength={300}
              value={titleMr}
              onChange={(e) => setTitleMr(e.target.value)}
              placeholder={m.titleMrPlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {m.summaryEnLabel} *
            </label>
            <textarea
              rows={3}
              required
              maxLength={4000}
              value={summaryEn}
              onChange={(e) => setSummaryEn(e.target.value)}
              placeholder={m.summaryEnPlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {m.summaryMrLabel}
            </label>
            <textarea
              rows={2}
              maxLength={4000}
              value={summaryMr}
              onChange={(e) => setSummaryMr(e.target.value)}
              placeholder={m.summaryMrPlaceholder}
              className={inputClass}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {m.contentEnLabel}
              </label>
              <textarea
                rows={4}
                maxLength={12000}
                value={contentEn}
                onChange={(e) => setContentEn(e.target.value)}
                placeholder={m.contentEnPlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {m.contentMrLabel}
              </label>
              <textarea
                rows={4}
                maxLength={12000}
                value={contentMr}
                onChange={(e) => setContentMr(e.target.value)}
                placeholder={m.contentMrPlaceholder}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {m.takeawaysEnLabel}
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={keyTakeawaysEn}
                onChange={(e) => setKeyTakeawaysEn(e.target.value)}
                placeholder={m.takeawaysEnPlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {m.takeawaysMrLabel}
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={keyTakeawaysMr}
                onChange={(e) => setKeyTakeawaysMr(e.target.value)}
                placeholder={m.takeawaysMrPlaceholder}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {m.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? m.submitting : m.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
