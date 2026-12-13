"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Handshake,
  MapPin,
  Search,
  Sprout,
  Store,
  Users,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { formatDateLabel } from "@/components/farmer/formatters";
import { TradeOfferModal } from "@/components/marketplace/TradeOfferModal";
import { TradeRequestCard } from "@/components/marketplace/TradeRequestCard";
import { PrintableDocumentModal } from "@/components/pdf/PrintableDocumentModal";
import { RatingModal } from "@/components/reviews/RatingModal";
import { TrustBadge } from "@/components/reviews/TrustBadge";
import {
  ApiError,
  createTradeRequest,
  fetchBuyerTradeRequests,
  fetchCurrentUser,
  fetchMarketplaceFarmers,
  fetchMarketplaceListings,
  respondToTradeRequestAsBuyer,
  submitReview,
} from "@/lib/api";
import { clearSession, getRoleHomePath, getToken, updateCachedUser } from "@/lib/auth";
import type {
  CreateReviewPayload,
  CreateTradeRequestPayload,
  MarketplaceFarmerSummary,
  MarketplaceListingResponse,
  TradeRequestResponse,
  TradeRequestStatus,
  TradeRequestType,
  UserSummary,
} from "@/lib/types";

type BuyerTab = "harvests" | "production" | "requests";

export default function BuyerDashboardPage() {
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<BuyerTab>("harvests");

  // Harvests filters
  const [cropFilter, setCropFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [stageFilter, setStageFilter] = useState<"" | "GROWING" | "HARVESTED">("");

  // Farmers directory filters
  const [farmerSearch, setFarmerSearch] = useState("");
  const [farmerState, setFarmerState] = useState("");
  const [farmerDistrict, setFarmerDistrict] = useState("");

  // Requests filters
  const [requestTypeFilter, setRequestTypeFilter] = useState<"" | TradeRequestType>("");
  const [requestStatusFilter, setRequestStatusFilter] = useState<"" | TradeRequestStatus>("");

  const [listings, setListings] = useState<MarketplaceListingResponse[]>([]);
  const [farmers, setFarmers] = useState<MarketplaceFarmerSummary[]>([]);
  const [requests, setRequests] = useState<TradeRequestResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [offerSentBanner, setOfferSentBanner] = useState(false);

  const [offerListing, setOfferListing] = useState<MarketplaceListingResponse | null>(null);
  const [offerFarmer, setOfferFarmer] = useState<MarketplaceFarmerSummary | null>(null);
  const [ratingTarget, setRatingTarget] = useState<TradeRequestResponse | null>(null);
  const [pdfTrade, setPdfTrade] = useState<TradeRequestResponse | null>(null);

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
        if (me.role !== "BUYER") {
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

  const loadMarketplace = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setErrorBanner(null);
    try {
      const [loadedListings, loadedFarmers, loadedRequests] = await Promise.all([
        fetchMarketplaceListings(token, {
          crop: cropFilter.trim() || undefined,
          state: stateFilter.trim() || undefined,
          district: districtFilter.trim() || undefined,
          status: stageFilter || undefined,
        }),
        fetchMarketplaceFarmers(token, {
          state: farmerState.trim() || undefined,
          district: farmerDistrict.trim() || undefined,
          search: farmerSearch.trim() || undefined,
        }),
        fetchBuyerTradeRequests(
          token,
          requestTypeFilter || undefined,
          requestStatusFilter || undefined
        ),
      ]);
      setListings(loadedListings);
      setFarmers(loadedFarmers);
      setRequests(loadedRequests);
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
  }, [
    cropFilter,
    districtFilter,
    farmerDistrict,
    farmerSearch,
    farmerState,
    requestStatusFilter,
    requestTypeFilter,
    router,
    stageFilter,
    stateFilter,
    t.marketplace.feedback.loadError,
  ]);

  useEffect(() => {
    if (!authLoading && user) {
      const timer = setTimeout(() => {
        void loadMarketplace();
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [authLoading, user, loadMarketplace]);

  const handleCreateOffer = async (payload: CreateTradeRequestPayload) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await createTradeRequest(token, payload);
    setOfferSentBanner(true);
    setActiveTab("requests");
    await loadMarketplace();
  };

  const handleBuyerAction = async (
    trade: TradeRequestResponse,
    action: "ACCEPT_COUNTER" | "CANCEL"
  ) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setBusyId(trade.id);
    setErrorBanner(null);
    try {
      await respondToTradeRequestAsBuyer(token, trade.id, { action });
      await loadMarketplace();
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError ? err.message : t.marketplace.feedback.actionError
      );
    } finally {
      setBusyId(null);
    }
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
    await loadMarketplace();
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const bp = t.marketplace.buyerPortal;
  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100";

  return (
    <section className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Header & Tabs */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803D]">
              <Store className="h-3.5 w-3.5" />
              {bp.title}
            </span>
            <h1 className="mt-2.5 text-2xl font-bold text-slate-900 sm:text-3xl">
              {t.dashboard.welcome}, {user.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{bp.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("harvests")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "harvests"
                  ? "bg-[#15803D] text-white shadow-xs"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              <Sprout className="h-4 w-4" />
              {bp.tabs.harvests}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("production")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "production"
                  ? "bg-[#15803D] text-white shadow-xs"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              <Users className="h-4 w-4" />
              {bp.tabs.production}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("requests")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "requests"
                  ? "bg-[#15803D] text-white shadow-xs"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              {bp.tabs.requests} ({requests.length})
            </button>
          </div>
        </div>
      </div>

      {offerSentBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#15803D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{bp.offerSentSuccess}</span>
        </div>
      )}

      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadMarketplace()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {t.marketplace.feedback.retry}
          </button>
        </div>
      )}

      {/* TAB 1: Ready & Upcoming Harvests */}
      {activeTab === "harvests" && (
        <>
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={cropFilter}
                onChange={(e) => setCropFilter(e.target.value)}
                placeholder={bp.filters.cropPlaceholder}
                className={`${inputClass} pl-9`}
              />
            </div>
            <input
              type="text"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              placeholder={bp.filters.statePlaceholder}
              className={inputClass}
            />
            <input
              type="text"
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              placeholder={bp.filters.districtPlaceholder}
              className={inputClass}
            />
            <select
              value={stageFilter}
              onChange={(e) =>
                setStageFilter(e.target.value as "" | "GROWING" | "HARVESTED")
              }
              className={inputClass}
            >
              <option value="">{bp.filters.allStages}</option>
              <option value="GROWING">{t.farmer.statuses.GROWING}</option>
              <option value="HARVESTED">{t.farmer.statuses.HARVESTED}</option>
            </select>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
              {bp.emptyHarvests}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {listings.map((item) => {
                const yieldVal = item.actualYieldQuintal ?? item.expectedYieldQuintal;
                const yieldLabel =
                  item.actualYieldQuintal !== null
                    ? bp.listing.actualYield
                    : bp.listing.expectedYield;
                const harvestDate = item.actualHarvestDate ?? item.expectedHarvestDate;
                const harvestLabel = item.actualHarvestDate
                  ? bp.listing.actualHarvest
                  : bp.listing.expectedHarvest;

                return (
                  <article
                    key={item.cropId}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-200 hover:shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-bold text-slate-900">
                            {item.cropName}
                          </h2>
                          {item.variety && (
                            <p className="text-xs font-medium text-slate-500">
                              {item.variety}
                            </p>
                          )}
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            item.status === "HARVESTED"
                              ? "border-emerald-300 bg-emerald-50 text-[#15803D]"
                              : "border-amber-200 bg-amber-50 text-[#D97706]"
                          }`}
                        >
                          {t.farmer.statuses[item.status]}
                        </span>
                      </div>

                      <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                        <p className="font-semibold text-slate-800">{item.farmerName}</p>
                        <p className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                          {item.district}, {item.state}
                        </p>
                      </div>

                      <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#F8FAFC] p-3 text-xs">
                        <div>
                          <dt className="text-slate-500">{yieldLabel}</dt>
                          <dd className="mt-0.5 font-bold text-slate-900">
                            {yieldVal !== null
                              ? `${yieldVal} ${t.marketplace.card.quintalUnit}`
                              : `${item.areaAcres} ${t.farmer.kpis.acresUnit}`}
                          </dd>
                        </div>
                        <div>
                          <dt className="flex items-center gap-1 text-slate-500">
                            <Calendar className="h-3 w-3" />
                            {harvestLabel}
                          </dt>
                          <dd className="mt-0.5 font-semibold text-slate-800">
                            {formatDateLabel(
                              harvestDate,
                              language,
                              t.marketplace.card.notSet
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setOfferSentBanner(false);
                        setOfferFarmer(null);
                        setOfferListing(item);
                      }}
                      className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800"
                    >
                      <Handshake className="h-4 w-4" />
                      {bp.listing.sendOffer}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: Request Future Production */}
      {activeTab === "production" && (
        <>
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={farmerSearch}
                onChange={(e) => setFarmerSearch(e.target.value)}
                placeholder={bp.filters.searchFarmerPlaceholder}
                className={`${inputClass} pl-9`}
              />
            </div>
            <input
              type="text"
              value={farmerState}
              onChange={(e) => setFarmerState(e.target.value)}
              placeholder={bp.filters.statePlaceholder}
              className={inputClass}
            />
            <input
              type="text"
              value={farmerDistrict}
              onChange={(e) => setFarmerDistrict(e.target.value)}
              placeholder={bp.filters.districtPlaceholder}
              className={inputClass}
            />
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : farmers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
              {bp.emptyFarmers}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {farmers.map((farmer) => (
                <article
                  key={farmer.farmerId}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900">
                          {farmer.fullName}
                        </h2>
                        <TrustBadge
                          averageRating={farmer.averageRating}
                          reviewCount={farmer.reviewCount}
                          t={t}
                          className="mt-1"
                        />
                      </div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#15803D]">
                        {farmer.activeCropsCount} {bp.farmerCard.activeCrops}
                      </span>
                    </div>

                    {(farmer.district || farmer.state) && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                        <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                        {[farmer.district, farmer.state].filter(Boolean).join(", ")}
                      </p>
                    )}

                    <div className="mt-3">
                      <p className="text-xs font-semibold text-slate-500">
                        {bp.farmerCard.specialties}
                      </p>
                      {farmer.cropSpecialties.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {farmer.cropSpecialties.map((crop) => (
                            <span
                              key={crop}
                              className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900"
                            >
                              {crop}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-slate-500">
                          {bp.farmerCard.noSpecialties}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setOfferSentBanner(false);
                      setOfferListing(null);
                      setOfferFarmer(farmer);
                    }}
                    className="mt-4 w-full rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-[#D97706] transition hover:bg-amber-100"
                  >
                    {bp.farmerCard.requestProduction}
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 3: My Trade Requests */}
      {activeTab === "requests" && (
        <>
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2">
            <select
              value={requestTypeFilter}
              onChange={(e) =>
                setRequestTypeFilter(e.target.value as "" | TradeRequestType)
              }
              className={inputClass}
            >
              <option value="">{bp.filters.allTypes}</option>
              <option value="READY_STOCK">{t.marketplace.types.READY_STOCK}</option>
              <option value="PRODUCTION_DEMAND">
                {t.marketplace.types.PRODUCTION_DEMAND}
              </option>
            </select>

            <select
              value={requestStatusFilter}
              onChange={(e) =>
                setRequestStatusFilter(e.target.value as "" | TradeRequestStatus)
              }
              className={inputClass}
            >
              <option value="">{bp.filters.allStatuses}</option>
              {(
                ["PENDING", "NEGOTIATING", "ACCEPTED", "REJECTED", "CANCELLED"] as TradeRequestStatus[]
              ).map((st) => (
                <option key={st} value={st}>
                  {t.marketplace.statuses[st]}
                </option>
              ))}
            </select>
          </div>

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
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
              {bp.emptyRequests}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {requests.map((trade) => (
                <TradeRequestCard
                  key={trade.id}
                  trade={trade}
                  viewerRole="BUYER"
                  language={language}
                  t={t}
                  busy={busyId === trade.id}
                  onBuyerAcceptCounter={(tr) =>
                    void handleBuyerAction(tr, "ACCEPT_COUNTER")
                  }
                  onBuyerCancel={(tr) => void handleBuyerAction(tr, "CANCEL")}
                  onRate={(tr) => setRatingTarget(tr)}
                  onExportPdf={(tr) => setPdfTrade(tr)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {(offerListing || offerFarmer) && (
        <TradeOfferModal
          listing={offerListing}
          farmer={offerFarmer}
          language={language}
          t={t}
          onClose={() => {
            setOfferListing(null);
            setOfferFarmer(null);
          }}
          onSubmit={handleCreateOffer}
        />
      )}

      {ratingTarget && (
        <RatingModal
          targetType="TRADE"
          targetId={ratingTarget.id}
          recipientName={ratingTarget.farmerName}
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
