"use client";

import React, { useState } from "react";
import {
  BellPlus,
  BellRing,
  ChevronDown,
  ChevronUp,
  PauseCircle,
  PlayCircle,
  Trash2,
  X,
} from "lucide-react";
import { formatInr } from "@/components/farmer/formatters";
import type { useLanguage } from "@/components/LanguageProvider";
import type {
  CreatePriceAlertPayload,
  LanguagePreference,
  PriceAlertResponse,
} from "@/lib/types";

interface PriceAlertsPanelProps {
  alerts: PriceAlertResponse[];
  loading: boolean;
  error: string | null;
  commodities: string[];
  states: string[];
  districts: string[];
  modalOpen: boolean;
  onCloseModal: () => void;
  defaultCommodity: string;
  defaultState: string;
  defaultDistrict: string;
  language: LanguagePreference;
  t: ReturnType<typeof useLanguage>["t"];
  onCreateAlert: (payload: CreatePriceAlertPayload) => Promise<void>;
  onToggleAlert: (alertId: string) => Promise<void>;
  onDeleteAlert: (alertId: string) => Promise<void>;
}

interface PriceAlertModalProps {
  commodities: string[];
  states: string[];
  districts: string[];
  defaultCommodity: string;
  defaultState: string;
  defaultDistrict: string;
  t: ReturnType<typeof useLanguage>["t"];
  onClose: () => void;
  onSubmit: (payload: CreatePriceAlertPayload) => Promise<void>;
}

function formatTriggeredDate(
  isoDateTime: string | null,
  language: LanguagePreference,
  neverLabel: string
): string {
  if (!isoDateTime) return neverLabel;
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return isoDateTime;
  const locale = language === "MR" ? "mr-IN" : "en-IN";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

function PriceAlertModal({
  commodities,
  states,
  districts,
  defaultCommodity,
  defaultState,
  defaultDistrict,
  t,
  onClose,
  onSubmit,
}: PriceAlertModalProps) {
  const [commodity, setCommodity] = useState(defaultCommodity);
  const [state, setState] = useState(defaultState);
  const [district, setDistrict] = useState(defaultDistrict);
  const [targetModalPrice, setTargetModalPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedCommodity = commodity.trim();
    const parsedPrice = Number(targetModalPrice);
    if (!trimmedCommodity || !Number.isFinite(parsedPrice) || parsedPrice < 1) {
      setValidationError(t.mandi.alerts.modal.validationError);
      return;
    }

    setSubmitting(true);
    setValidationError(null);
    try {
      await onSubmit({
        commodity: trimmedCommodity,
        state: state.trim() || null,
        district: district.trim() || null,
        targetModalPrice: parsedPrice,
      });
      onClose();
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : t.mandi.alerts.feedback.actionError
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 bg-[#F8FAFC] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-[#D97706]">
              <BellPlus className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {t.mandi.alerts.modal.title}
              </h2>
              <p className="text-xs text-slate-600">{t.mandi.alerts.modal.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.mandi.alerts.modal.cancel}
            className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-200/60 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          {validationError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {validationError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {t.mandi.alerts.modal.commodityLabel}
            </label>
            <input
              type="text"
              list="mandi-alert-commodities"
              value={commodity}
              onChange={(e) => setCommodity(e.target.value)}
              placeholder={t.mandi.alerts.modal.commodityPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
            />
            <datalist id="mandi-alert-commodities">
              {commodities.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {t.mandi.alerts.modal.stateLabel}
              </label>
              <select
                value={state}
                onChange={(e) => {
                  setState(e.target.value);
                  setDistrict("");
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              >
                <option value="">{t.mandi.alerts.allStatesOption}</option>
                {states.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                {t.mandi.alerts.modal.districtLabel}
              </label>
              <input
                type="text"
                list="mandi-alert-districts"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder={t.mandi.alerts.allDistrictsOption}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              />
              <datalist id="mandi-alert-districts">
                {districts.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {t.mandi.alerts.modal.targetPriceLabel}
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={targetModalPrice}
              onChange={(e) => setTargetModalPrice(e.target.value)}
              placeholder={t.mandi.alerts.modal.targetPricePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {t.mandi.alerts.modal.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting
                ? t.mandi.alerts.modal.submitting
                : t.mandi.alerts.modal.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PriceAlertsPanel({
  alerts,
  loading,
  error,
  commodities,
  states,
  districts,
  modalOpen,
  onCloseModal,
  defaultCommodity,
  defaultState,
  defaultDistrict,
  language,
  t,
  onCreateAlert,
  onToggleAlert,
  onDeleteAlert,
}: PriceAlertsPanelProps) {
  const [expanded, setExpanded] = useState(true);
  const [busyAlertId, setBusyAlertId] = useState<string | null>(null);

  const activeCount = alerts.filter((a) => a.active).length;

  const handleToggle = async (alertId: string) => {
    setBusyAlertId(alertId);
    try {
      await onToggleAlert(alertId);
    } finally {
      setBusyAlertId(null);
    }
  };

  const handleDelete = async (alertId: string) => {
    setBusyAlertId(alertId);
    try {
      await onDeleteAlert(alertId);
    } finally {
      setBusyAlertId(null);
    }
  };

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left transition hover:bg-slate-50"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-[#D97706]">
              <BellRing className="h-4 w-4" />
            </span>
            <div>
              <span className="text-sm font-bold text-slate-900">
                {t.mandi.alerts.myPriceAlerts}
              </span>
              <span className="ml-2 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#15803D]">
                {activeCount} {t.mandi.alerts.activeCountSuffix}
              </span>
            </div>
          </div>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {expanded && (
          <div className="border-t border-slate-100 bg-[#F8FAFC] px-5 py-4">
            {error && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : alerts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-5 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  {t.mandi.alerts.emptyTitle}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t.mandi.alerts.emptyDesc}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {alerts.map((alert) => {
                  const busy = busyAlertId === alert.id;
                  const scopeLabel = [
                    alert.district || t.mandi.alerts.allDistrictsOption,
                    alert.state || t.mandi.alerts.allStatesOption,
                  ].join(", ");

                  return (
                    <div
                      key={alert.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {alert.commodity}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">{scopeLabel}</p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              alert.active
                                ? "bg-emerald-50 text-[#15803D]"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {alert.active
                              ? t.mandi.alerts.statusActive
                              : t.mandi.alerts.statusPaused}
                          </span>
                        </div>

                        <p className="mt-2.5 text-sm font-bold text-[#D97706]">
                          {t.mandi.alerts.targetPrefix}{" "}
                          {formatInr(alert.targetModalPrice, language)}
                          <span className="text-xs font-medium text-slate-500">
                            {t.mandi.alerts.perQuintal}
                          </span>
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                        <span className="text-[11px] text-slate-500">
                          {alert.lastTriggeredAt
                            ? `${t.mandi.alerts.lastTriggered}: ${formatTriggeredDate(
                                alert.lastTriggeredAt,
                                language,
                                t.mandi.alerts.neverTriggered
                              )}`
                            : t.mandi.alerts.neverTriggered}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleToggle(alert.id)}
                            title={
                              alert.active
                                ? t.mandi.alerts.pause
                                : t.mandi.alerts.resume
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                          >
                            {alert.active ? (
                              <>
                                <PauseCircle className="h-3.5 w-3.5 text-slate-600" />
                                {t.mandi.alerts.pause}
                              </>
                            ) : (
                              <>
                                <PlayCircle className="h-3.5 w-3.5 text-[#15803D]" />
                                {t.mandi.alerts.resume}
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDelete(alert.id)}
                            aria-label={t.mandi.alerts.delete}
                            className="inline-flex items-center rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {modalOpen && (
        <PriceAlertModal
          commodities={commodities}
          states={states}
          districts={districts}
          defaultCommodity={defaultCommodity}
          defaultState={defaultState}
          defaultDistrict={defaultDistrict}
          t={t}
          onClose={onCloseModal}
          onSubmit={onCreateAlert}
        />
      )}
    </>
  );
}
