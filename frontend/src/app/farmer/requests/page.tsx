"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Handshake } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  FarmerCounterModal,
  TradeRequestCard,
} from "@/components/marketplace/TradeRequestCard";
import { PrintableDocumentModal } from "@/components/pdf/PrintableDocumentModal";
import { RatingModal } from "@/components/reviews/RatingModal";
import {
  ApiError,
  decideTradeRequestAsFarmer,
  fetchCurrentUser,
  fetchFarmerTradeRequests,
  submitReview,
} from "@/lib/api";
import { clearSession, getRoleHomePath, getToken, updateCachedUser } from "@/lib/auth";
import type {
  CreateReviewPayload,
  TradeRequestResponse,
  TradeRequestStatus,
  TradeRequestType,
  UserSummary,
} from "@/lib/types";

export default function FarmerRequestsInboxPage() {
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [typeFilter, setTypeFilter] = useState<"" | TradeRequestType>("");
  const [statusFilter, setStatusFilter] = useState<"" | TradeRequestStatus>("");
  const [requests, setRequests] = useState<TradeRequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [counterTarget, setCounterTarget] = useState<TradeRequestResponse | null>(null);
  const [ratingTarget, setRatingTarget] = useState<TradeRequestResponse | null>(null);
  const [pdfTrade, setPdfTrade] = useState<TradeRequestResponse | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    fetchCurrentUser(token)
      .then((me) => {
        if (!active) return;
        updateCachedUser(me);
        if (me.role !== "FARMER") {
          router.replace(getRoleHomePath(me.role));
          return;
        }
        if (!initializedLanguageRef.current) {
          initializedLanguageRef.current = true;
          setLanguage(me.preferredLanguage);
        }
        setUser(me);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!active) return;
        clearSession();
        router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [router, setLanguage]);

  const loadRequests = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setErrorBanner(null);
    try {
      const data = await fetchFarmerTradeRequests(
        token,
        typeFilter || undefined,
        statusFilter || undefined
      );
      setRequests(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace("/login");
        return;
      }
      setErrorBanner(
        err instanceof ApiError ? err.message : t.marketplace.feedback.loadError
      );
    } finally {
      setLoading(false);
    }
  }, [router, statusFilter, t.marketplace.feedback.loadError, typeFilter]);

  useEffect(() => {
    if (!authLoading && user) {
      void loadRequests();
    }
  }, [authLoading, user, loadRequests]);

  const handleDecision = async (
    trade: TradeRequestResponse,
    action: "ACCEPT" | "REJECT"
  ) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setBusyId(trade.id);
    setErrorBanner(null);
    try {
      await decideTradeRequestAsFarmer(token, trade.id, { action });
      await loadRequests();
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError ? err.message : t.marketplace.feedback.actionError
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCounter = async (
    tradeId: string,
    counterPrice: number,
    note: string | null
  ) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await decideTradeRequestAsFarmer(token, tradeId, {
      action: "COUNTER",
      counterPricePerQuintal: counterPrice,
      farmerResponseNote: note,
    });
    await loadRequests();
  };

  const handleSubmitReview = async (payload: CreateReviewPayload) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await submitReview(token, payload);
    if (payload.tradeRequestId) {
      setRequests((prev) =>
        prev.map((item) =>
          item.id === payload.tradeRequestId
            ? { ...item, hasReviewedByCurrentUser: true }
            : item
        )
      );
    }
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const fi = t.marketplace.farmerInbox;
  const selectClass =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100";

  return (
    <section className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <div>
        <Link
          href="/farmer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.aiPlan.backToCrops}
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-[#D97706]">
          <Handshake className="h-3.5 w-3.5" />
          {fi.title}
        </span>
        <h1 className="mt-2.5 text-2xl font-bold text-slate-900 sm:text-3xl">
          {fi.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{fi.subtitle}</p>
      </div>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as "" | TradeRequestType)}
          className={selectClass}
        >
          <option value="">{t.marketplace.buyerPortal.filters.allTypes}</option>
          <option value="READY_STOCK">{t.marketplace.types.READY_STOCK}</option>
          <option value="PRODUCTION_DEMAND">
            {t.marketplace.types.PRODUCTION_DEMAND}
          </option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "" | TradeRequestStatus)}
          className={selectClass}
        >
          <option value="">{t.marketplace.buyerPortal.filters.allStatuses}</option>
          {(
            ["PENDING", "NEGOTIATING", "ACCEPTED", "REJECTED", "CANCELLED"] as TradeRequestStatus[]
          ).map((st) => (
            <option key={st} value={st}>
              {t.marketplace.statuses[st]}
            </option>
          ))}
        </select>
      </div>

      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadRequests()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {t.marketplace.feedback.retry}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <h2 className="text-base font-bold text-slate-900">{fi.emptyTitle}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {fi.emptyDesc}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {requests.map((trade) => (
            <TradeRequestCard
              key={trade.id}
              trade={trade}
              viewerRole="FARMER"
              language={language}
              t={t}
              busy={busyId === trade.id}
              onFarmerAccept={(tr) => void handleDecision(tr, "ACCEPT")}
              onFarmerCounter={(tr) => setCounterTarget(tr)}
              onFarmerReject={(tr) => void handleDecision(tr, "REJECT")}
              onRate={(tr) => setRatingTarget(tr)}
              onExportPdf={(tr) => setPdfTrade(tr)}
            />
          ))}
        </div>
      )}

      {counterTarget && (
        <FarmerCounterModal
          trade={counterTarget}
          t={t}
          onClose={() => setCounterTarget(null)}
          onConfirm={handleConfirmCounter}
        />
      )}

      {ratingTarget && (
        <RatingModal
          targetType="TRADE"
          targetId={ratingTarget.id}
          recipientName={ratingTarget.buyerName}
          t={t}
          onClose={() => setRatingTarget(null)}
          onSubmit={handleSubmitReview}
        />
      )}

      {pdfTrade && (
        <PrintableDocumentModal
          documentData={{
            kind: "TRADE_AGREEMENT",
            trade: pdfTrade,
          }}
          initialLanguage={language}
          onClose={() => setPdfTrade(null)}
        />
      )}
    </section>
  );
}
