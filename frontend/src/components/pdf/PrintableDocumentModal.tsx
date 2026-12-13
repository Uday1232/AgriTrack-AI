"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Globe, Printer, Sprout, X } from "lucide-react";
import { formatDateLabel, formatInr } from "@/components/farmer/formatters";
import { dictionaries } from "@/lib/i18n";
import type {
  ConsultationResponse,
  CropResponse,
  LanguagePreference,
  TradeRequestResponse,
} from "@/lib/types";

export type PrintableDocumentPayload =
  | {
      kind: "CROP_PL";
      farmerName: string;
      crop: CropResponse;
    }
  | {
      kind: "CONSULTATION_ADVICE";
      consultation: ConsultationResponse;
    }
  | {
      kind: "TRADE_AGREEMENT";
      trade: TradeRequestResponse;
    };

interface PrintableDocumentModalProps {
  documentData: PrintableDocumentPayload;
  initialLanguage: LanguagePreference;
  onClose: () => void;
}

function formatTimestamp(
  iso: string | null,
  language: LanguagePreference,
  fallback: string
): string {
  if (!iso) return fallback;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return fallback;
  const locale = language === "MR" ? "mr-IN" : "en-IN";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

export function PrintableDocumentModal({
  documentData,
  initialLanguage,
  onClose,
}: PrintableDocumentModalProps) {
  const [docLang, setDocLang] = useState<LanguagePreference>(initialLanguage);

  useEffect(() => {
    document.body.classList.add("agritrack-printing");
    return () => {
      document.body.classList.remove("agritrack-printing");
    };
  }, []);

  if (typeof document === "undefined") {
    return null;
  }

  const dict = dictionaries[docLang];
  const pdf = dict.pdf;
  const generatedLabel = new Intl.DateTimeFormat(docLang === "MR" ? "mr-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const handlePrint = () => {
    window.print();
  };

  const renderCropStatement = (farmerName: string, crop: CropResponse) => {
    const r = pdf.cropReport;
    const fc = dict.farmer.card;
    const soilIrrigation =
      [crop.soilType, crop.irrigationType].filter(Boolean).join(" · ") || fc.notSet;

    const netOutcomeText = (() => {
      if (crop.netProfit === null) return fc.pendingActuals;
      if (crop.netProfit > 0) return `${fc.profit}: ${formatInr(crop.netProfit, docLang)}`;
      if (crop.netProfit < 0) {
        return `${fc.loss}: ${formatInr(Math.abs(crop.netProfit), docLang)}`;
      }
      return `${fc.breakEven}: ${formatInr(0, docLang)}`;
    })();

    return (
      <div className="space-y-5">
        <div className="border-b border-slate-200 pb-3">
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#15803D]">
            {r.badge}
          </span>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            {crop.cropName}
            {crop.variety ? ` (${crop.variety})` : ""}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">{r.farmerName}</p>
            <p className="mt-0.5 font-semibold text-slate-900">{farmerName}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.location}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {crop.district}, {crop.state}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.cultivatedArea}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {crop.areaAcres} {dict.farmer.kpis.acresUnit}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.lifecycleStage}</p>
            <p className="mt-0.5 font-semibold text-[#15803D]">
              {dict.farmer.statuses[crop.status]}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.sowingDate}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {formatDateLabel(crop.sowingDate, docLang, fc.notSet)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.harvestDate}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {formatDateLabel(
                crop.actualHarvestDate ?? crop.expectedHarvestDate,
                docLang,
                fc.notSet
              )}
            </p>
          </div>
          <div className="col-span-2">
            <p className="text-xs font-medium text-slate-500">{r.soilIrrigation}</p>
            <p className="mt-0.5 font-semibold text-slate-900">{soilIrrigation}</p>
          </div>
        </div>

        <table className="w-full border-collapse overflow-hidden rounded-xl border border-slate-200 text-sm">
          <tbody className="divide-y divide-slate-200">
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-medium text-slate-600">
                {r.expectedYield}
              </td>
              <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                {crop.expectedYieldQuintal !== null
                  ? `${crop.expectedYieldQuintal} ${fc.quintalUnit}`
                  : fc.notSet}
              </td>
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-medium text-slate-600">
                {r.actualYield}
              </td>
              <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                {crop.actualYieldQuintal !== null
                  ? `${crop.actualYieldQuintal} ${fc.quintalUnit}`
                  : fc.notSet}
              </td>
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-medium text-slate-600">
                {r.estimatedCost}
              </td>
              <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                {crop.estimatedCost !== null
                  ? formatInr(crop.estimatedCost, docLang)
                  : fc.notSet}
              </td>
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-medium text-slate-600">
                {r.actualCost}
              </td>
              <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                {crop.actualCost !== null
                  ? formatInr(crop.actualCost, docLang)
                  : fc.notSet}
              </td>
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-medium text-slate-600">
                {r.saleRevenue}
              </td>
              <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                {crop.saleRevenue !== null
                  ? formatInr(crop.saleRevenue, docLang)
                  : fc.notSet}
              </td>
            </tr>
            <tr className="bg-emerald-50">
              <td className="px-4 py-3 font-bold text-[#15803D]">{r.netOutcome}</td>
              <td className="px-4 py-3 text-right font-bold text-[#15803D]">
                {netOutcomeText}
              </td>
            </tr>
          </tbody>
        </table>

        {crop.notes && (
          <div className="rounded-xl border border-slate-200 p-4 text-sm">
            <p className="text-xs font-semibold text-slate-500">{r.notes}</p>
            <p className="mt-1 whitespace-pre-wrap text-slate-800">{crop.notes}</p>
          </div>
        )}
      </div>
    );
  };

  const renderAdviceNote = (c: ConsultationResponse) => {
    const r = pdf.adviceReport;
    const notSpecified = dict.consultations.notSpecified;
    const farmerLoc = [c.farmerDistrict, c.farmerState].filter(Boolean).join(", ");

    return (
      <div className="space-y-5">
        <div className="border-b border-slate-200 pb-3">
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#15803D]">
            {r.badge}
          </span>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">{c.issueTitle}</h2>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">{r.farmerLabel}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {c.farmerName}
              {farmerLoc ? ` (${farmerLoc})` : ""}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.expertLabel}</p>
            <p className="mt-0.5 font-semibold text-slate-900">{c.expertName}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.specialization}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {c.expertSpecialization || notSpecified}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.scheduledDate}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {formatTimestamp(c.scheduledTime ?? c.updatedAt, docLang, notSpecified)}
            </p>
          </div>
          {c.linkedCrop && (
            <div className="col-span-2">
              <p className="text-xs font-medium text-slate-500">{r.linkedCrop}</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {c.linkedCrop.cropName}
                {c.linkedCrop.variety ? ` (${c.linkedCrop.variety})` : ""} ·{" "}
                {c.linkedCrop.areaAcres} {dict.farmer.kpis.acresUnit} ·{" "}
                {c.linkedCrop.district}, {c.linkedCrop.state}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 p-4 text-sm">
            <p className="text-xs font-semibold text-slate-500">{r.issueDescription}</p>
            <p className="mt-1 whitespace-pre-wrap text-slate-800">
              {c.issueDescription}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm">
            <p className="text-xs font-bold text-[#15803D]">{r.adviceNotes}</p>
            <p className="mt-1 whitespace-pre-wrap font-medium text-slate-900">
              {c.adviceNotes || notSpecified}
            </p>
          </div>

          {c.recommendedActions && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm">
              <p className="text-xs font-bold text-[#D97706]">{r.recommendedActions}</p>
              <p className="mt-1 whitespace-pre-wrap text-slate-900">
                {c.recommendedActions}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderTradeSummary = (trade: TradeRequestResponse) => {
    const r = pdf.tradeReport;
    const mc = dict.marketplace.card;
    const agreedRate =
      trade.agreedPricePerQuintal ??
      trade.counterPricePerQuintal ??
      trade.offeredPricePerQuintal;
    const buyerLoc = [trade.buyerDistrict, trade.buyerState].filter(Boolean).join(", ");
    const farmerLoc = [trade.farmerDistrict, trade.farmerState].filter(Boolean).join(", ");

    return (
      <div className="space-y-5">
        <div className="border-b border-slate-200 pb-3">
          <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#15803D]">
            {r.badge}
          </span>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            {trade.cropName}
            {trade.variety ? ` (${trade.variety})` : ""}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">{r.dealType}</p>
            <p className="mt-0.5 font-semibold text-[#15803D]">
              {dict.marketplace.types[trade.requestType]}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.targetDelivery}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {formatDateLabel(trade.targetDeliveryDate, docLang, mc.notSet)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.farmerLabel}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {trade.farmerName}
              {farmerLoc ? ` (${farmerLoc})` : ""}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{r.buyerLabel}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {trade.buyerName}
              {buyerLoc ? ` (${buyerLoc})` : ""}
            </p>
          </div>
        </div>

        <table className="w-full border-collapse overflow-hidden rounded-xl border border-slate-200 text-sm">
          <tbody className="divide-y divide-slate-200">
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-medium text-slate-600">
                {r.commodityVariety}
              </td>
              <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                {trade.cropName}
                {trade.variety ? ` (${trade.variety})` : ""}
              </td>
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-medium text-slate-600">
                {r.quantity}
              </td>
              <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                {trade.quantityQuintal} {mc.quintalUnit}
              </td>
            </tr>
            <tr>
              <td className="bg-slate-50 px-4 py-2.5 font-medium text-slate-600">
                {r.agreedRate}
              </td>
              <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                {formatInr(agreedRate, docLang)} {mc.perQuintal}
              </td>
            </tr>
            <tr className="bg-emerald-50">
              <td className="px-4 py-3 font-bold text-[#15803D]">{r.totalValue}</td>
              <td className="px-4 py-3 text-right text-base font-bold text-[#15803D]">
                {formatInr(trade.estimatedDealValue, docLang)}
              </td>
            </tr>
          </tbody>
        </table>

        {(trade.buyerMessage || trade.farmerResponseNote) && (
          <div className="space-y-3 text-sm">
            {trade.buyerMessage && (
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-semibold text-slate-500">{r.buyerTerms}</p>
                <p className="mt-1 whitespace-pre-wrap text-slate-800">
                  {trade.buyerMessage}
                </p>
              </div>
            )}
            {trade.farmerResponseNote && (
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-semibold text-slate-500">{r.farmerTerms}</p>
                <p className="mt-1 whitespace-pre-wrap text-slate-800">
                  {trade.farmerResponseNote}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const modalContent = (
    <div className="agritrack-print-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Toolbar (hidden in print) */}
        <div className="agritrack-no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#F8FAFC] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-600">
              {pdf.documentLanguageLabel}
            </span>
            <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDocLang("EN")}
                className={`rounded-md px-2.5 py-1 transition ${
                  docLang === "EN"
                    ? "bg-[#15803D] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setDocLang("MR")}
                className={`rounded-md px-2.5 py-1 transition ${
                  docLang === "MR"
                    ? "bg-[#15803D] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                मराठी
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800"
            >
              <Printer className="h-4 w-4" />
              {pdf.printSaveCta}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={pdf.close}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet */}
        <div
          id="agritrack-print-sheet"
          className="overflow-y-auto bg-white p-6 sm:p-8"
        >
          <div className="mb-6 flex items-center justify-between border-b-2 border-[#15803D] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#15803D] text-white">
                <Sprout className="h-5 w-5" />
              </span>
              <div>
                <p className="text-lg font-bold text-slate-900">{dict.brand}</p>
                <p className="text-xs text-slate-500">{dict.tagline}</p>
              </div>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p className="font-semibold text-slate-700">{pdf.generatedOn}</p>
              <p>{generatedLabel}</p>
            </div>
          </div>

          {documentData.kind === "CROP_PL" &&
            renderCropStatement(documentData.farmerName, documentData.crop)}
          {documentData.kind === "CONSULTATION_ADVICE" &&
            renderAdviceNote(documentData.consultation)}
          {documentData.kind === "TRADE_AGREEMENT" &&
            renderTradeSummary(documentData.trade)}

          <div className="mt-8 border-t border-slate-200 pt-3 text-center text-[11px] text-slate-500">
            {pdf.officialSummaryFooter}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
