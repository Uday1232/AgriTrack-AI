"use client";

import React, { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  FileText,
  MapPin,
  MessageSquare,
  Scale,
  Star,
  UserCheck,
  X,
  XCircle,
} from "lucide-react";
import { formatDateLabel, formatInr } from "@/components/farmer/formatters";
import { ApiError } from "@/lib/api";
import type { Dictionary } from "@/lib/i18n";
import type {
  LanguagePreference,
  TradeRequestResponse,
  TradeRequestStatus,
} from "@/lib/types";

interface TradeRequestCardProps {
  trade: TradeRequestResponse;
  viewerRole: "BUYER" | "FARMER";
  language: LanguagePreference;
  t: Dictionary;
  busy: boolean;
  onFarmerAccept?: (trade: TradeRequestResponse) => void;
  onFarmerCounter?: (trade: TradeRequestResponse) => void;
  onFarmerReject?: (trade: TradeRequestResponse) => void;
  onBuyerAcceptCounter?: (trade: TradeRequestResponse) => void;
  onBuyerCancel?: (trade: TradeRequestResponse) => void;
  onRate?: (trade: TradeRequestResponse) => void;
  onExportPdf?: (trade: TradeRequestResponse) => void;
}

const STATUS_BADGES: Record<TradeRequestStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-[#D97706]",
  NEGOTIATING: "border-emerald-200 bg-emerald-50 text-[#15803D]",
  ACCEPTED: "border-emerald-300 bg-emerald-100 text-[#15803D]",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  CANCELLED: "border-slate-200 bg-slate-100 text-slate-500",
};

export function TradeRequestCard({
  trade,
  viewerRole,
  language,
  t,
  busy,
  onFarmerAccept,
  onFarmerCounter,
  onFarmerReject,
  onBuyerAcceptCounter,
  onBuyerCancel,
  onRate,
  onExportPdf,
}: TradeRequestCardProps) {
  const m = t.marketplace;
  const counterpartyName =
    viewerRole === "BUYER" ? trade.farmerName : trade.buyerName;
  const counterpartyState =
    viewerRole === "BUYER" ? trade.farmerState : trade.buyerState;
  const counterpartyDistrict =
    viewerRole === "BUYER" ? trade.farmerDistrict : trade.buyerDistrict;
  const locationText =
    counterpartyDistrict && counterpartyState
      ? `${counterpartyDistrict}, ${counterpartyState}`
      : counterpartyState || counterpartyDistrict;

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 transition hover:border-slate-300 sm:p-6">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                {m.types[trade.requestType]}
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                {trade.cropName}
                {trade.variety ? ` (${trade.variety})` : ""}
              </h3>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                <UserCheck className="h-3.5 w-3.5 text-[#15803D]" />
                {counterpartyName}
              </span>
              {locationText && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                  {locationText}
                </span>
              )}
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_BADGES[trade.status]}`}
          >
            {m.statuses[trade.status]}
          </span>
        </div>

        {/* Pricing & Quantity Summary */}
        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-xs">
          <div>
            <dt className="flex items-center gap-1 text-slate-500">
              <Scale className="h-3.5 w-3.5" />
              {m.card.quantity}
            </dt>
            <dd className="mt-0.5 font-bold text-slate-900">
              {trade.quantityQuintal} {m.card.quintalUnit}
            </dd>
          </div>

          <div>
            <dt className="text-slate-500">{m.card.offeredPrice}</dt>
            <dd className="mt-0.5 font-bold text-slate-900">
              {formatInr(trade.offeredPricePerQuintal, language)}
              {m.card.perQuintal}
            </dd>
          </div>

          {trade.counterPricePerQuintal !== null && (
            <div>
              <dt className="text-slate-500">{m.card.counterPrice}</dt>
              <dd className="mt-0.5 font-bold text-[#D97706]">
                {formatInr(trade.counterPricePerQuintal, language)}
                {m.card.perQuintal}
              </dd>
            </div>
          )}

          {trade.agreedPricePerQuintal !== null && (
            <div>
              <dt className="text-slate-500">{m.card.agreedPrice}</dt>
              <dd className="mt-0.5 font-bold text-[#15803D]">
                {formatInr(trade.agreedPricePerQuintal, language)}
                {m.card.perQuintal}
              </dd>
            </div>
          )}

          <div>
            <dt className="flex items-center gap-1 text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              {m.card.targetDelivery}
            </dt>
            <dd className="mt-0.5 font-semibold text-slate-800">
              {formatDateLabel(trade.targetDeliveryDate, language, m.card.notSet)}
            </dd>
          </div>

          <div>
            <dt className="text-slate-500">{m.card.dealValue}</dt>
            <dd className="mt-0.5 font-bold text-[#15803D]">
              {formatInr(trade.estimatedDealValue, language)}
            </dd>
          </div>
        </dl>

        {(trade.buyerMessage || trade.farmerResponseNote) && (
          <div className="mt-3 space-y-2 text-xs">
            {trade.buyerMessage && (
              <p className="flex items-start gap-1.5 rounded-xl bg-slate-50 p-2.5 text-slate-700">
                <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>
                  <strong className="text-slate-800">{m.card.buyerNote}:</strong>{" "}
                  {trade.buyerMessage}
                </span>
              </p>
            )}
            {trade.farmerResponseNote && (
              <p className="flex items-start gap-1.5 rounded-xl bg-amber-50/60 p-2.5 text-slate-700">
                <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                <span>
                  <strong className="text-amber-900">{m.card.farmerNote}:</strong>{" "}
                  {trade.farmerResponseNote}
                </span>
              </p>
            )}
          </div>
        )}
      </div>

      {/* Role Actions */}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
        {viewerRole === "FARMER" && trade.status === "PENDING" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onFarmerAccept?.(trade)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {m.farmerInbox.actions.accept}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onFarmerCounter?.(trade)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-[#D97706] transition hover:bg-amber-100 disabled:opacity-50"
            >
              {m.farmerInbox.actions.counter}
            </button>
          </>
        )}

        {viewerRole === "FARMER" &&
          (trade.status === "PENDING" || trade.status === "NEGOTIATING") && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onFarmerReject?.(trade)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              {m.farmerInbox.actions.reject}
            </button>
          )}

        {viewerRole === "BUYER" && trade.status === "NEGOTIATING" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onBuyerAcceptCounter?.(trade)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {m.buyerPortal.actions.acceptCounter}
          </button>
        )}

        {viewerRole === "BUYER" &&
          (trade.status === "PENDING" || trade.status === "NEGOTIATING") && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onBuyerCancel?.(trade)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              {m.buyerPortal.actions.cancel}
            </button>
          )}

        {trade.status === "ACCEPTED" && (
          <>
            {onExportPdf && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onExportPdf(trade)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5 text-slate-500" />
                {t.pdf.exportPdf}
              </button>
            )}

            {trade.hasReviewedByCurrentUser ? (
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#15803D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.reviews.ratedBadge}
              </span>
            ) : (
              onRate && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRate(trade)}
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

interface FarmerCounterModalProps {
  trade: TradeRequestResponse;
  t: Dictionary;
  onClose: () => void;
  onConfirm: (
    tradeId: string,
    counterPrice: number,
    note: string | null
  ) => Promise<void>;
}

export function FarmerCounterModal({
  trade,
  t,
  onClose,
  onConfirm,
}: FarmerCounterModalProps) {
  const cm = t.marketplace.farmerInbox.counterModal;
  const [counterPrice, setCounterPrice] = useState(
    String(trade.offeredPricePerQuintal)
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsedPrice = Number(counterPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError(cm.invalidPrice);
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm(trade.id, parsedPrice, note.trim() || null);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : t.marketplace.feedback.actionError
      );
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
            <h2 className="text-lg font-bold text-slate-900">{cm.title}</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {trade.cropName} ({trade.quantityQuintal}{" "}
              {t.marketplace.card.quintalUnit}) — {cm.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={cm.cancel}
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
              {cm.counterPriceLabel} *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={counterPrice}
              onChange={(e) => setCounterPrice(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {cm.noteLabel}
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={cm.notePlaceholder}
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
              {cm.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#D97706] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-amber-700 disabled:opacity-60"
            >
              {submitting ? cm.submitting : cm.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
