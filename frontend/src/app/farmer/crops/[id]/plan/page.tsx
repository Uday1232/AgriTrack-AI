"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  History,
  MapPin,
  RefreshCw,
  Sparkles,
  Sprout,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PriceForecastCard } from "@/components/ai/PriceForecastCard";
import { RiskAlertsCard } from "@/components/ai/RiskAlertsCard";
import { ScheduleTimeline } from "@/components/ai/ScheduleTimeline";
import { formatDateLabel } from "@/components/farmer/formatters";
import {
  ApiError,
  fetchCropAiPlanHistory,
  fetchCurrentUser,
  fetchFarmerCropById,
  generateCropAiPlan,
} from "@/lib/api";
import { clearSession, getRoleHomePath, getToken, updateCachedUser } from "@/lib/auth";
import type {
  CropAiPlanResponse,
  CropResponse,
  LanguagePreference,
  UserSummary,
} from "@/lib/types";

function formatPlanTimestamp(iso: string, language: LanguagePreference): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const locale = language === "MR" ? "mr-IN" : "en-IN";
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function CropAiPlanPage() {
  const params = useParams<{ id: string }>();
  const cropId = params?.id;
  const router = useRouter();
  const { language, syncLanguageIfUnset, t } = useLanguage();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [crop, setCrop] = useState<CropResponse | null>(null);
  const [history, setHistory] = useState<CropAiPlanResponse[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [planLanguage, setPlanLanguage] = useState<LanguagePreference>("EN");

  const [loadingData, setLoadingData] = useState(true);
  const [generating, setGenerating] = useState(false);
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
          syncLanguageIfUnset(me.preferredLanguage);
          const saved = localStorage.getItem("agritrack_lang");
          setPlanLanguage(saved === "EN" || saved === "MR" ? saved : me.preferredLanguage);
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
  }, [router, syncLanguageIfUnset]);

  const loadCropAndHistory = useCallback(async () => {
    if (!cropId) return;
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoadingData(true);
    setErrorBanner(null);
    try {
      const [cropData, plansHistory] = await Promise.all([
        fetchFarmerCropById(token, cropId),
        fetchCropAiPlanHistory(token, cropId),
      ]);
      setCrop(cropData);
      setHistory(plansHistory);
      if (plansHistory.length > 0) {
        setSelectedPlanId(plansHistory[0].id);
        setPlanLanguage(plansHistory[0].language);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace("/login");
        return;
      }
      setErrorBanner(
        err instanceof ApiError ? err.message : t.aiPlan.feedback.loadError
      );
    } finally {
      setLoadingData(false);
    }
  }, [cropId, router, t.aiPlan.feedback.loadError]);

  useEffect(() => {
    if (!authLoading && user && cropId) {
      void loadCropAndHistory();
    }
  }, [authLoading, user, cropId, loadCropAndHistory]);

  const handlePlanLanguageSwitch = (nextLang: LanguagePreference) => {
    setPlanLanguage(nextLang);
    const matchingSaved = history.find((item) => item.language === nextLang);
    if (matchingSaved) {
      setSelectedPlanId(matchingSaved.id);
    }
  };

  const handleGenerate = async (force: boolean) => {
    if (!cropId) return;
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setGenerating(true);
    setErrorBanner(null);
    try {
      const generated = await generateCropAiPlan(token, cropId, planLanguage, force);
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.id !== generated.id);
        return [generated, ...filtered];
      });
      setSelectedPlanId(generated.id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace("/login");
        return;
      }
      setErrorBanner(
        err instanceof ApiError ? err.message : t.aiPlan.feedback.generateError
      );
    } finally {
      setGenerating(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const activePlan =
    history.find((item) => item.id === selectedPlanId) ?? history[0] ?? null;
  const hasPlanInSelectedLanguage = history.some(
    (item) => item.language === planLanguage
  );

  return (
    <section className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <div>
        <Link
          href="/farmer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.aiPlan.backToCrops}
        </Link>
      </div>

      {/* Crop & Action Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        {loadingData ? (
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
        ) : crop ? (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803D]">
                <Sparkles className="h-3.5 w-3.5" />
                {t.aiPlan.pageTitle}
              </span>
              <h1 className="mt-2.5 text-2xl font-bold text-slate-900 sm:text-3xl">
                {crop.cropName}
                {crop.variety ? ` (${crop.variety})` : ""}
              </h1>
              <p className="mt-1 text-sm text-slate-600">{t.aiPlan.pageSubtitle}</p>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <Sprout className="h-3.5 w-3.5 text-[#15803D]" />
                  {crop.areaAcres} {t.farmer.kpis.acresUnit}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                  {crop.district}, {crop.state}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  {t.aiPlan.sowingToHarvest}:{" "}
                  {formatDateLabel(crop.sowingDate, language, t.farmer.card.notSet)} →{" "}
                  {formatDateLabel(
                    crop.expectedHarvestDate,
                    language,
                    t.farmer.card.notSet
                  )}
                </span>
              </div>
            </div>

            {/* Plan Language Toggle + Generate / Regenerate CTA */}
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">
                  {t.aiPlan.planLanguageLabel}:
                </span>
                <div className="inline-flex rounded-xl border border-slate-200 bg-[#F8FAFC] p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => handlePlanLanguageSwitch("EN")}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      planLanguage === "EN"
                        ? "bg-[#15803D] text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() => handlePlanLanguageSwitch("MR")}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      planLanguage === "MR"
                        ? "bg-[#15803D] text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    मराठी
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={generating}
                onClick={() => void handleGenerate(hasPlanInSelectedLanguage)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60"
              >
                {generating ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {generating
                  ? t.aiPlan.generating
                  : hasPlanInSelectedLanguage
                    ? t.aiPlan.regenerateCta
                    : t.aiPlan.generateCta}
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Error Banner */}
      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadCropAndHistory()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {t.aiPlan.feedback.retry}
          </button>
        </div>
      )}

      {/* Saved Plan History Selector */}
      {history.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <History className="h-3.5 w-3.5 text-[#15803D]" />
            {t.aiPlan.historyLabel}:
          </span>
          <div className="flex flex-wrap gap-2">
            {history.map((item) => {
              const selected = activePlan?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedPlanId(item.id);
                    setPlanLanguage(item.language);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "bg-[#15803D] text-white"
                      : "border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {item.language === "MR" ? "मराठी" : "EN"} ·{" "}
                  {formatPlanTimestamp(item.generatedAt, language)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Loading Skeleton or Plan Content */}
      {loadingData || generating ? (
        <div className="space-y-4">
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white lg:col-span-2" />
            <div className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          </div>
        </div>
      ) : !activePlan && crop ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#15803D]">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            {t.aiPlan.empty.title}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {t.aiPlan.empty.description}
          </p>
          <button
            type="button"
            onClick={() => void handleGenerate(false)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800"
          >
            <Sparkles className="h-4 w-4" />
            {t.aiPlan.empty.cta}
          </button>
        </div>
      ) : activePlan ? (
        <div className="space-y-5">
          <PriceForecastCard plan={activePlan} language={language} t={t} />
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ScheduleTimeline schedule={activePlan.schedule} t={t} />
            </div>
            <div>
              <RiskAlertsCard alerts={activePlan.riskAlerts} t={t} />
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
