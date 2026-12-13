"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  BellPlus,
  IndianRupee,
  Store,
  TrendingUp,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { formatInr } from "@/components/farmer/formatters";
import { MandiFilterBar } from "@/components/mandi/MandiFilterBar";
import { MandiPricesView } from "@/components/mandi/MandiPricesView";
import { MandiTrendChart } from "@/components/mandi/MandiTrendChart";
import { PriceAlertsPanel } from "@/components/mandi/PriceAlertsPanel";
import {
  ApiError,
  createPriceAlert,
  deletePriceAlert,
  fetchCurrentUser,
  fetchMandiFilters,
  fetchMandiPrices,
  fetchMandiTrends,
  fetchPriceAlerts,
  syncMandiPrices,
  togglePriceAlert,
} from "@/lib/api";
import { clearSession, getToken, updateCachedUser } from "@/lib/auth";
import type {
  CreatePriceAlertPayload,
  MandiFiltersResponse,
  MandiPricesPageResponse,
  MandiTrendsResponse,
  PriceAlertResponse,
  UserSummary,
} from "@/lib/types";

const PAGE_SIZE = 12;
const DEFAULT_TREND_COMMODITY = "Onion";

const EMPTY_FILTERS: MandiFiltersResponse = {
  states: [],
  districts: [],
  commodities: [],
};

export default function MandiExplorerPage() {
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [filtersData, setFiltersData] = useState<MandiFiltersResponse>(EMPTY_FILTERS);
  const [selectedState, setSelectedState] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedCommodity, setSelectedCommodity] = useState("");
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(0);

  const [pricesPage, setPricesPage] = useState<MandiPricesPageResponse | null>(null);
  const [pricesLoading, setPricesLoading] = useState(false);

  const [trends, setTrends] = useState<MandiTrendsResponse | null>(null);
  const [trendsLoading, setTrendsLoading] = useState(false);

  const [syncing, setSyncing] = useState(false);
  const [syncBanner, setSyncBanner] = useState<{
    tone: "success" | "info";
    text: string;
  } | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<PriceAlertResponse[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [alertsError, setAlertsError] = useState<string | null>(null);
  const [alertModalOpen, setAlertModalOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchText]);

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

  const loadFilters = useCallback(
    async (stateFilter: string) => {
      const token = getToken();
      if (!token) return;
      try {
        const data = await fetchMandiFilters(token, stateFilter || undefined);
        setFiltersData(data);
      } catch {
        // Non-blocking dropdown error; prices fetch handles auth/redirect
      }
    },
    []
  );

  const loadPrices = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setPricesLoading(true);
    setErrorBanner(null);
    try {
      const data = await fetchMandiPrices(token, {
        state: selectedState || undefined,
        district: selectedDistrict || undefined,
        commodity: selectedCommodity || undefined,
        search: debouncedSearch || undefined,
        page,
        size: PAGE_SIZE,
      });
      setPricesPage(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace("/login");
        return;
      }
      setErrorBanner(err instanceof ApiError ? err.message : t.mandi.feedback.loadError);
    } finally {
      setPricesLoading(false);
    }
  }, [
    debouncedSearch,
    page,
    router,
    selectedCommodity,
    selectedDistrict,
    selectedState,
    t.mandi.feedback.loadError,
  ]);

  const loadTrends = useCallback(async () => {
    const token = getToken();
    if (!token) return;

    const trendCommodity = selectedCommodity || DEFAULT_TREND_COMMODITY;
    setTrendsLoading(true);
    try {
      const data = await fetchMandiTrends(
        token,
        trendCommodity,
        selectedState || undefined
      );
      setTrends(data);
    } catch {
      setTrends(null);
    } finally {
      setTrendsLoading(false);
    }
  }, [selectedCommodity, selectedState]);

  useEffect(() => {
    if (!authLoading && user) {
      void loadFilters(selectedState);
    }
  }, [authLoading, user, selectedState, loadFilters]);

  useEffect(() => {
    if (!authLoading && user) {
      void loadPrices();
    }
  }, [authLoading, user, loadPrices]);

  useEffect(() => {
    if (!authLoading && user) {
      void loadTrends();
    }
  }, [authLoading, user, loadTrends]);

  const loadPriceAlerts = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setAlertsLoading(true);
    setAlertsError(null);
    try {
      const data = await fetchPriceAlerts(token);
      setAlerts(data);
    } catch (err) {
      setAlertsError(
        err instanceof ApiError ? err.message : t.mandi.alerts.feedback.loadError
      );
    } finally {
      setAlertsLoading(false);
    }
  }, [t.mandi.alerts.feedback.loadError]);

  useEffect(() => {
    if (!authLoading && user?.role === "FARMER") {
      void loadPriceAlerts();
    }
  }, [authLoading, user, loadPriceAlerts]);

  const handleStateChange = (nextState: string) => {
    setSelectedState(nextState);
    setSelectedDistrict("");
    setPage(0);
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setSelectedDistrict(nextDistrict);
    setPage(0);
  };

  const handleCommodityChange = (nextCommodity: string) => {
    setSelectedCommodity(nextCommodity);
    setPage(0);
  };

  const handleResetFilters = () => {
    setSelectedState("");
    setSelectedDistrict("");
    setSelectedCommodity("");
    setSearchText("");
    setDebouncedSearch("");
    setPage(0);
  };

  const handleRefreshRates = async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setSyncing(true);
    setSyncBanner(null);
    try {
      const res = await syncMandiPrices(
        token,
        selectedState || undefined,
        selectedCommodity || undefined
      );
      if (res.status === "SYNCED") {
        setSyncBanner({ tone: "success", text: t.mandi.sync.synced });
      } else if (res.status === "COOLDOWN_ACTIVE") {
        setSyncBanner({ tone: "info", text: t.mandi.sync.cooldown });
      } else {
        setSyncBanner({ tone: "info", text: t.mandi.sync.fallback });
      }
      await Promise.all([
        loadFilters(selectedState),
        loadPrices(),
        loadTrends(),
        user?.role === "FARMER" ? loadPriceAlerts() : Promise.resolve(),
      ]);
      window.dispatchEvent(new Event("agritrack:notifications-refresh"));
    } catch (err) {
      setSyncBanner({
        tone: "info",
        text: err instanceof ApiError ? err.message : t.mandi.sync.fallback,
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleCreatePriceAlert = async (payload: CreatePriceAlertPayload) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    try {
      const created = await createPriceAlert(token, payload);
      setAlerts((prev) => [created, ...prev]);
      setAlertsError(null);
      setSyncBanner({ tone: "success", text: t.mandi.alerts.feedback.created });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : t.mandi.alerts.feedback.actionError;
      throw new Error(msg);
    }
  };

  const handleTogglePriceAlert = async (alertId: string) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    try {
      const updated = await togglePriceAlert(token, alertId);
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
      setAlertsError(null);
    } catch (err) {
      setAlertsError(
        err instanceof ApiError ? err.message : t.mandi.alerts.feedback.actionError
      );
    }
  };

  const handleDeletePriceAlert = async (alertId: string) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    try {
      await deletePriceAlert(token, alertId);
      setAlerts((prev) => prev.filter((a) => a.id !== alertId));
      setAlertsError(null);
    } catch (err) {
      setAlertsError(
        err instanceof ApiError ? err.message : t.mandi.alerts.feedback.actionError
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

  const summary = pricesPage?.summary;
  const totalElements = pricesPage?.totalElements ?? 0;
  const highest = summary?.highestMarket ?? null;
  const lowest = summary?.lowestMarket ?? null;
  const avgModal = summary?.avgModalPrice ?? 0;

  return (
    <section className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Header + 4 KPI Cards */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803D]">
              <TrendingUp className="h-3.5 w-3.5" />
              {pricesPage?.dataSource === "LIVE"
                ? t.mandi.sourceLive
                : t.mandi.sourceSeed}
            </span>
            <h1 className="mt-2.5 text-2xl font-bold text-slate-900 sm:text-3xl">
              {t.mandi.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t.mandi.subtitle}</p>
          </div>
          {user.role === "FARMER" && (
            <button
              type="button"
              onClick={() => setAlertModalOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#D97706] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-700"
            >
              <BellPlus className="h-4 w-4" />
              {t.mandi.alerts.setPriceAlert}
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{t.mandi.kpis.matchingMarkets}</span>
              <Store className="h-4 w-4 text-[#15803D]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{totalElements}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{t.mandi.kpis.highestModal}</span>
              <ArrowUpRight className="h-4 w-4 text-[#15803D]" />
            </div>
            {highest ? (
              <>
                <p className="mt-2 text-xl font-bold text-[#15803D] sm:text-2xl">
                  {formatInr(highest.modalPrice, language)}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {highest.marketName} · {highest.district}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm font-medium text-slate-500">
                {t.mandi.kpis.noData}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{t.mandi.kpis.lowestModal}</span>
              <ArrowDownRight className="h-4 w-4 text-[#D97706]" />
            </div>
            {lowest ? (
              <>
                <p className="mt-2 text-xl font-bold text-[#D97706] sm:text-2xl">
                  {formatInr(lowest.modalPrice, language)}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-600">
                  {lowest.marketName} · {lowest.district}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm font-medium text-slate-500">
                {t.mandi.kpis.noData}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{t.mandi.kpis.averageModal}</span>
              <IndianRupee className="h-4 w-4 text-[#15803D]" />
            </div>
            <p className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
              {formatInr(avgModal, language)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{t.mandi.kpis.perQuintal}</p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <MandiFilterBar
        filtersData={filtersData}
        selectedState={selectedState}
        selectedDistrict={selectedDistrict}
        selectedCommodity={selectedCommodity}
        searchText={searchText}
        lastSyncedAt={pricesPage?.lastSyncedAt ?? null}
        syncing={syncing}
        language={language}
        t={t}
        onStateChange={handleStateChange}
        onDistrictChange={handleDistrictChange}
        onCommodityChange={handleCommodityChange}
        onSearchChange={setSearchText}
        onReset={handleResetFilters}
        onRefresh={() => void handleRefreshRates()}
      />

      {/* Sync Banner */}
      {syncBanner && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            syncBanner.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-[#15803D]"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          {syncBanner.text}
        </div>
      )}

      {/* Farmer Price Alerts Panel */}
      {user.role === "FARMER" && (
        <PriceAlertsPanel
          alerts={alerts}
          loading={alertsLoading}
          error={alertsError}
          commodities={filtersData.commodities}
          states={filtersData.states}
          districts={filtersData.districts}
          modalOpen={alertModalOpen}
          onCloseModal={() => setAlertModalOpen(false)}
          defaultCommodity={selectedCommodity || DEFAULT_TREND_COMMODITY}
          defaultState={selectedState}
          defaultDistrict={selectedDistrict}
          language={language}
          t={t}
          onCreateAlert={handleCreatePriceAlert}
          onToggleAlert={handleTogglePriceAlert}
          onDeleteAlert={handleDeletePriceAlert}
        />
      )}

      {/* Price Trend Strip */}
      <MandiTrendChart
        trends={trends}
        loading={trendsLoading}
        language={language}
        t={t}
      />

      {/* Error Banner */}
      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadPrices()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {t.mandi.feedback.retry}
          </button>
        </div>
      )}

      {/* Price Table / Cards */}
      {pricesLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : !pricesPage || pricesPage.prices.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-[#D97706]">
            <BarChart3 className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            {t.mandi.empty.title}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {t.mandi.empty.description}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800"
          >
            {t.mandi.empty.resetCta}
          </button>
        </div>
      ) : (
        <MandiPricesView
          prices={pricesPage.prices}
          page={pricesPage.page}
          totalPages={pricesPage.totalPages}
          language={language}
          t={t}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}
