"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { Dictionary } from "@/lib/i18n";
import type { CropResponse, UpdateCropStatusPayload } from "@/lib/types";
import { parseOptionalNumber, todayIsoDate } from "./formatters";

interface HarvestModalProps {
  crop: CropResponse;
  t: Dictionary;
  onClose: () => void;
  onConfirm: (cropId: string, payload: UpdateCropStatusPayload) => Promise<void>;
}

export function HarvestModal({ crop, t, onClose, onConfirm }: HarvestModalProps) {
  const h = t.farmer.harvestModal;
  const [actualHarvestDate, setActualHarvestDate] = useState(
    crop.actualHarvestDate ?? todayIsoDate()
  );
  const [actualYieldQuintal, setActualYieldQuintal] = useState(
    crop.actualYieldQuintal !== null ? String(crop.actualYieldQuintal) : ""
  );
  const [actualCost, setActualCost] = useState(
    crop.actualCost !== null
      ? String(crop.actualCost)
      : crop.estimatedCost !== null
        ? String(crop.estimatedCost)
        : ""
  );
  const [saleRevenue, setSaleRevenue] = useState(
    crop.saleRevenue !== null ? String(crop.saleRevenue) : ""
  );
  const [notes, setNotes] = useState(crop.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsedYield = parseOptionalNumber(actualYieldQuintal);
    const parsedCost = parseOptionalNumber(actualCost);
    const parsedRevenue = parseOptionalNumber(saleRevenue);

    if (
      [parsedYield, parsedCost, parsedRevenue].some(
        (val) => val !== null && (Number.isNaN(val) || val < 0)
      )
    ) {
      setError(t.farmer.form.validation.nonNegativeNumber);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(crop.id, {
        status: "HARVESTED",
        actualHarvestDate: actualHarvestDate || null,
        actualYieldQuintal: parsedYield,
        actualCost: parsedCost,
        saleRevenue: parsedRevenue,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(t.farmer.feedback.actionError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{h.title}</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {crop.cropName}
              {crop.variety ? ` (${crop.variety})` : ""} — {h.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={h.cancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {h.actualHarvestDate}
            </label>
            <input
              type="date"
              value={actualHarvestDate}
              onChange={(e) => setActualHarvestDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {h.actualYieldQuintal}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={actualYieldQuintal}
                onChange={(e) => setActualYieldQuintal(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {h.actualCost}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={actualCost}
                onChange={(e) => setActualCost(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {h.saleRevenue}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={saleRevenue}
              onChange={(e) => setSaleRevenue(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">{h.notes}</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              {h.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? h.saving : h.confirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
