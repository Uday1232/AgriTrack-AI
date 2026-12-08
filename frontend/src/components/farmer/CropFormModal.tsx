"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { Dictionary } from "@/lib/i18n";
import type { CreateCropPayload, CropResponse, UpdateCropPayload } from "@/lib/types";
import { parseOptionalNumber } from "./formatters";

interface CropFormModalProps {
  crop: CropResponse | null;
  defaultState: string | null;
  defaultDistrict: string | null;
  t: Dictionary;
  onClose: () => void;
  onSubmit: (payload: CreateCropPayload | UpdateCropPayload, cropId?: string) => Promise<void>;
}

interface CropFormState {
  cropName: string;
  variety: string;
  areaAcres: string;
  soilType: string;
  irrigationType: string;
  state: string;
  district: string;
  sowingDate: string;
  expectedHarvestDate: string;
  expectedYieldQuintal: string;
  estimatedCost: string;
  actualHarvestDate: string;
  actualYieldQuintal: string;
  actualCost: string;
  saleRevenue: string;
  notes: string;
}

function toInputNumber(value: number | null): string {
  return value === null ? "" : String(value);
}

function buildInitialState(
  crop: CropResponse | null,
  defaultState: string | null,
  defaultDistrict: string | null
): CropFormState {
  if (!crop) {
    return {
      cropName: "",
      variety: "",
      areaAcres: "",
      soilType: "",
      irrigationType: "",
      state: defaultState ?? "",
      district: defaultDistrict ?? "",
      sowingDate: "",
      expectedHarvestDate: "",
      expectedYieldQuintal: "",
      estimatedCost: "",
      actualHarvestDate: "",
      actualYieldQuintal: "",
      actualCost: "",
      saleRevenue: "",
      notes: "",
    };
  }
  return {
    cropName: crop.cropName,
    variety: crop.variety ?? "",
    areaAcres: String(crop.areaAcres),
    soilType: crop.soilType ?? "",
    irrigationType: crop.irrigationType ?? "",
    state: crop.state,
    district: crop.district,
    sowingDate: crop.sowingDate ?? "",
    expectedHarvestDate: crop.expectedHarvestDate ?? "",
    expectedYieldQuintal: toInputNumber(crop.expectedYieldQuintal),
    estimatedCost: toInputNumber(crop.estimatedCost),
    actualHarvestDate: crop.actualHarvestDate ?? "",
    actualYieldQuintal: toInputNumber(crop.actualYieldQuintal),
    actualCost: toInputNumber(crop.actualCost),
    saleRevenue: toInputNumber(crop.saleRevenue),
    notes: crop.notes ?? "",
  };
}

export function CropFormModal({
  crop,
  defaultState,
  defaultDistrict,
  t,
  onClose,
  onSubmit,
}: CropFormModalProps) {
  const isEdit = crop !== null;
  const f = t.farmer.form;
  const [form, setForm] = useState<CropFormState>(() =>
    buildInitialState(crop, defaultState, defaultDistrict)
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key: keyof CropFormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!form.cropName.trim()) {
      setError(f.validation.cropNameRequired);
      return;
    }

    const area = Number(form.areaAcres);
    if (!Number.isFinite(area) || area <= 0) {
      setError(f.validation.areaInvalid);
      return;
    }

    if (!form.state.trim() || !form.district.trim()) {
      setError(f.validation.locationRequired);
      return;
    }

    if (
      form.sowingDate &&
      form.expectedHarvestDate &&
      form.expectedHarvestDate < form.sowingDate
    ) {
      setError(f.validation.harvestBeforeSowing);
      return;
    }

    const expectedYield = parseOptionalNumber(form.expectedYieldQuintal);
    const estimatedCost = parseOptionalNumber(form.estimatedCost);
    const actualYield = parseOptionalNumber(form.actualYieldQuintal);
    const actualCost = parseOptionalNumber(form.actualCost);
    const saleRevenue = parseOptionalNumber(form.saleRevenue);

    const numericValues = [expectedYield, estimatedCost, actualYield, actualCost, saleRevenue];
    if (numericValues.some((val) => val !== null && (Number.isNaN(val) || val < 0))) {
      setError(f.validation.nonNegativeNumber);
      return;
    }

    const basePayload: CreateCropPayload = {
      cropName: form.cropName.trim(),
      variety: form.variety.trim() || null,
      areaAcres: area,
      soilType: form.soilType.trim() || null,
      irrigationType: form.irrigationType.trim() || null,
      state: form.state.trim(),
      district: form.district.trim(),
      sowingDate: form.sowingDate || null,
      expectedHarvestDate: form.expectedHarvestDate || null,
      expectedYieldQuintal: expectedYield,
      estimatedCost,
      notes: form.notes.trim() || null,
    };

    const payload: CreateCropPayload | UpdateCropPayload = isEdit
      ? {
          ...basePayload,
          actualHarvestDate: form.actualHarvestDate || null,
          actualYieldQuintal: actualYield,
          actualCost,
          saleRevenue,
        }
      : basePayload;

    setSubmitting(true);
    try {
      await onSubmit(payload, crop?.id);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstFieldError = err.fieldErrors
          ? Object.values(err.fieldErrors)[0]
          : undefined;
        setError(firstFieldError || err.message);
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
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              {isEdit ? f.editTitle : f.addTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">{f.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={f.cancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {f.cropName} *
              </label>
              <input
                type="text"
                required
                value={form.cropName}
                onChange={(e) => updateField("cropName", e.target.value)}
                placeholder={f.cropNamePlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {f.variety}
              </label>
              <input
                type="text"
                value={form.variety}
                onChange={(e) => updateField("variety", e.target.value)}
                placeholder={f.varietyPlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {f.areaAcres} *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.areaAcres}
                onChange={(e) => updateField("areaAcres", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {f.soilType}
              </label>
              <input
                type="text"
                value={form.soilType}
                onChange={(e) => updateField("soilType", e.target.value)}
                placeholder={f.soilTypePlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {f.irrigationType}
              </label>
              <input
                type="text"
                value={form.irrigationType}
                onChange={(e) => updateField("irrigationType", e.target.value)}
                placeholder={f.irrigationTypePlaceholder}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {f.state} *
                </label>
                <input
                  type="text"
                  required
                  value={form.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {f.district} *
                </label>
                <input
                  type="text"
                  required
                  value={form.district}
                  onChange={(e) => updateField("district", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {f.sowingDate}
              </label>
              <input
                type="date"
                value={form.sowingDate}
                onChange={(e) => updateField("sowingDate", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {f.expectedHarvestDate}
              </label>
              <input
                type="date"
                value={form.expectedHarvestDate}
                onChange={(e) => updateField("expectedHarvestDate", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {f.expectedYieldQuintal}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.expectedYieldQuintal}
                onChange={(e) => updateField("expectedYieldQuintal", e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {f.estimatedCost}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.estimatedCost}
                onChange={(e) => updateField("estimatedCost", e.target.value)}
                className={inputClass}
              />
            </div>

            {isEdit && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {f.actualHarvestDate}
                  </label>
                  <input
                    type="date"
                    value={form.actualHarvestDate}
                    onChange={(e) => updateField("actualHarvestDate", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {f.actualYieldQuintal}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.actualYieldQuintal}
                    onChange={(e) => updateField("actualYieldQuintal", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {f.actualCost}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.actualCost}
                    onChange={(e) => updateField("actualCost", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {f.saleRevenue}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.saleRevenue}
                    onChange={(e) => updateField("saleRevenue", e.target.value)}
                    className={inputClass}
                  />
                </div>
              </>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">{f.notes}</label>
            <textarea
              rows={2}
              maxLength={2000}
              value={form.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder={f.notesPlaceholder}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {f.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? f.saving : isEdit ? f.saveUpdate : f.saveCreate}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
