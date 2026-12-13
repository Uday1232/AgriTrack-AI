"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  FileText,
  MapPin,
  Pencil,
  Sparkles,
  Sprout,
  Trash2,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import type { CropResponse, CropStatus, LanguagePreference } from "@/lib/types";
import { formatDateLabel, formatInr } from "./formatters";

interface CropCardProps {
  crop: CropResponse;
  language: LanguagePreference;
  t: Dictionary;
  busy: boolean;
  onEdit: (crop: CropResponse) => void;
  onMarkGrowing: (crop: CropResponse) => void;
  onOpenHarvest: (crop: CropResponse) => void;
  onExportPdf: (crop: CropResponse) => void;
  onDelete: (cropId: string) => Promise<void>;
}

const STAGES: CropStatus[] = ["PLANNED", "GROWING", "HARVESTED"];

const STATUS_BADGE_STYLES: Record<CropStatus, string> = {
  PLANNED: "border-amber-200 bg-amber-50 text-[#D97706]",
  GROWING: "border-emerald-200 bg-emerald-50 text-[#15803D]",
  HARVESTED: "border-slate-300 bg-slate-100 text-slate-800",
};

export function CropCard({
  crop,
  language,
  t,
  busy,
  onEdit,
  onMarkGrowing,
  onOpenHarvest,
  onExportPdf,
  onDelete,
}: CropCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const c = t.farmer.card;
  const currentStageIdx = STAGES.indexOf(crop.status);

  const profitBadge = (() => {
    if (crop.netProfit === null) {
      return {
        label: c.pendingActuals,
        style: "border-slate-200 bg-slate-50 text-slate-600",
      };
    }
    if (crop.netProfit > 0) {
      return {
        label: `${c.profit}: ${formatInr(crop.netProfit, language)}`,
        style: "border-emerald-200 bg-emerald-50 text-[#15803D]",
      };
    }
    if (crop.netProfit < 0) {
      return {
        label: `${c.loss}: ${formatInr(Math.abs(crop.netProfit), language)}`,
        style: "border-red-200 bg-red-50 text-red-700",
      };
    }
    return {
      label: `${c.breakEven}: ${formatInr(0, language)}`,
      style: "border-amber-200 bg-amber-50 text-[#D97706]",
    };
  })();

  const displayCost = crop.actualCost ?? crop.estimatedCost;
  const costLabel = crop.actualCost !== null ? c.actualCost : c.estimatedCost;
  const displayYield = crop.actualYieldQuintal ?? crop.expectedYieldQuintal;
  const yieldLabel =
    crop.actualYieldQuintal !== null ? c.actualYield : c.expectedYield;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-200 hover:shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-slate-900">{crop.cropName}</h3>
              {crop.variety && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {crop.variety}
                </span>
              )}
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Sprout className="h-3.5 w-3.5 text-[#15803D]" />
                {crop.areaAcres} {t.farmer.kpis.acresUnit}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                {crop.district}, {crop.state}
              </span>
            </p>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_BADGE_STYLES[crop.status]}`}
          >
            {t.farmer.statuses[crop.status]}
          </span>
        </div>

        {/* Lifecycle stage stepper */}
        <div className="mt-4 grid grid-cols-3 gap-1.5">
          {STAGES.map((stage, idx) => {
            const reached = idx <= currentStageIdx;
            return (
              <div key={stage} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full ${
                    reached ? "bg-[#15803D]" : "bg-slate-200"
                  }`}
                />
                <p
                  className={`text-[11px] font-medium ${
                    reached ? "text-slate-800" : "text-slate-400"
                  }`}
                >
                  {t.farmer.statuses[stage]}
                </p>
              </div>
            );
          })}
        </div>

        {/* Dates & metrics */}
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-xs">
          <div>
            <dt className="flex items-center gap-1 text-slate-500">
              <Calendar className="h-3 w-3" />
              {c.sowing}
            </dt>
            <dd className="mt-0.5 font-semibold text-slate-800">
              {formatDateLabel(crop.sowingDate, language, c.notSet)}
            </dd>
          </div>

          <div>
            <dt className="flex items-center gap-1 text-slate-500">
              <Calendar className="h-3 w-3" />
              {crop.actualHarvestDate ? c.actualHarvest : c.expectedHarvest}
            </dt>
            <dd className="mt-0.5 font-semibold text-slate-800">
              {formatDateLabel(
                crop.actualHarvestDate ?? crop.expectedHarvestDate,
                language,
                c.notSet
              )}
            </dd>
          </div>

          <div>
            <dt className="text-slate-500">{yieldLabel}</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">
              {displayYield !== null
                ? `${displayYield} ${c.quintalUnit}`
                : c.notSet}
            </dd>
          </div>

          <div>
            <dt className="text-slate-500">{costLabel}</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">
              {displayCost !== null ? formatInr(displayCost, language) : c.notSet}
            </dd>
          </div>

          {crop.saleRevenue !== null && (
            <div className="col-span-2 flex items-center justify-between border-t border-slate-200/70 pt-2">
              <dt className="text-slate-500">{c.saleRevenue}</dt>
              <dd className="font-semibold text-slate-900">
                {formatInr(crop.saleRevenue, language)}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex rounded-lg border px-2.5 py-1 text-xs font-semibold ${profitBadge.style}`}
          >
            {profitBadge.label}
          </span>

          {(crop.soilType || crop.irrigationType) && (
            <span className="text-xs text-slate-500">
              {[crop.soilType, crop.irrigationType].filter(Boolean).join(" · ")}
            </span>
          )}
        </div>

        {crop.notes && (
          <p className="mt-2.5 line-clamp-2 text-xs text-slate-600">{crop.notes}</p>
        )}
      </div>

      {/* Actions */}
      <div className="mt-4 border-t border-slate-100 pt-3.5">
        {confirmingDelete ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 px-3 py-2">
            <span className="text-xs font-semibold text-red-800">
              {c.confirmDeleteTitle}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmingDelete(false)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {c.cancel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  await onDelete(crop.id);
                  setConfirmingDelete(false);
                }}
                className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {c.confirmDeleteAction}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onEdit(crop)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                {c.edit}
              </button>

              <Link
                href={`/farmer/crops/${crop.id}/plan`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#15803D] transition hover:bg-emerald-100"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {c.aiPlan}
              </Link>

              {crop.status === "PLANNED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onMarkGrowing(crop)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                >
                  {c.markGrowing}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              {crop.status !== "HARVESTED" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onOpenHarvest(crop)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#D97706] transition hover:bg-amber-100 disabled:opacity-50"
                >
                  {c.recordHarvest}
                </button>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => onExportPdf(crop)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5 text-[#15803D]" />
                {t.pdf.exportPdf}
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmingDelete(true)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {c.delete}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
