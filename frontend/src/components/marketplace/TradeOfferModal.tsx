"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { formatInr } from "@/components/farmer/formatters";
import { ApiError } from "@/lib/api";
import type { Dictionary } from "@/lib/i18n";
import type {
  CreateTradeRequestPayload,
  LanguagePreference,
  MarketplaceFarmerSummary,
  MarketplaceListingResponse,
} from "@/lib/types";

interface TradeOfferModalProps {
  listing: MarketplaceListingResponse | null;
  farmer: MarketplaceFarmerSummary | null;
  language: LanguagePreference;
  t: Dictionary;
  onClose: () => void;
  onSubmit: (payload: CreateTradeRequestPayload) => Promise<void>;
}

export function TradeOfferModal({
  listing,
  farmer,
  language,
  t,
  onClose,
  onSubmit,
}: TradeOfferModalProps) {
  const isReadyStock = listing !== null;
  const om = t.marketplace.offerModal;

  const initialQuantity = listing
    ? String(listing.actualYieldQuintal ?? listing.expectedYieldQuintal ?? "")
    : "";
  const initialDate = listing
    ? (listing.actualHarvestDate ?? listing.expectedHarvestDate ?? "")
    : "";

  const [cropName, setCropName] = useState(
    listing?.cropName ?? farmer?.cropSpecialties[0] ?? ""
  );
  const [variety, setVariety] = useState(listing?.variety ?? "");
  const [quantity, setQuantity] = useState(initialQuantity);
  const [price, setPrice] = useState("");
  const [targetDate, setTargetDate] = useState(initialDate);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const qtyNum = Number(quantity);
  const priceNum = Number(price);
  const liveTotal =
    Number.isFinite(qtyNum) && qtyNum > 0 && Number.isFinite(priceNum) && priceNum > 0
      ? qtyNum * priceNum
      : 0;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (
      !cropName.trim() ||
      !Number.isFinite(qtyNum) ||
      qtyNum <= 0 ||
      !Number.isFinite(priceNum) ||
      priceNum <= 0
    ) {
      setError(om.validationRequired);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        requestType: isReadyStock ? "READY_STOCK" : "PRODUCTION_DEMAND",
        farmerId: listing ? listing.farmerId : farmer?.farmerId ?? null,
        farmerCropId: listing ? listing.cropId : null,
        cropName: cropName.trim(),
        variety: variety.trim() || null,
        quantityQuintal: qtyNum,
        offeredPricePerQuintal: priceNum,
        targetDeliveryDate: targetDate || null,
        buyerMessage: message.trim() || null,
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = err.fieldErrors
          ? Object.values(err.fieldErrors)[0]
          : undefined;
        setError(firstField || err.message);
      } else {
        setError(t.marketplace.feedback.actionError);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100";

  const targetFarmerLabel = listing ? listing.farmerName : farmer?.fullName ?? "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isReadyStock ? om.readyTitle : om.demandTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {targetFarmerLabel} — {isReadyStock ? om.readySubtitle : om.demandSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={om.cancel}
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

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {om.cropNameLabel} *
              </label>
              <input
                type="text"
                required
                readOnly={isReadyStock}
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder={om.cropNamePlaceholder}
                className={`${inputClass} ${isReadyStock ? "bg-slate-50 text-slate-600" : ""}`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {om.varietyLabel}
              </label>
              <input
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                placeholder={om.varietyPlaceholder}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {om.quantityLabel} *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {om.priceLabel} *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
            <span className="text-xs font-semibold text-[#15803D]">
              {om.estimatedTotal}
            </span>
            <span className="text-base font-bold text-[#15803D]">
              {formatInr(liveTotal, language)}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {om.targetDateLabel}
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {om.messageLabel}
            </label>
            <textarea
              rows={2}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={om.messagePlaceholder}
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
              {om.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting
                ? om.submitting
                : isReadyStock
                  ? om.submitOffer
                  : om.submitDemand}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
