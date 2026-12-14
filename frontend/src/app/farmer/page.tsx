"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  IndianRupee,
  Layers,
  MapPin,
  Plus,
  Sprout,
  Wheat,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { CropCard } from "@/components/farmer/CropCard";
import { CropFormModal } from "@/components/farmer/CropFormModal";
import { HarvestModal } from "@/components/farmer/HarvestModal";
import { formatInr } from "@/components/farmer/formatters";
import { PrintableDocumentModal } from "@/components/pdf/PrintableDocumentModal";
import { FarmerSprayStrip } from "@/components/weather/FarmerSprayStrip";
import {
  ApiError,
  createFarmerCrop,
  deleteFarmerCrop,
  fetchCurrentUser,
  fetchFarmerCrops,
  fetchWeatherAdvisory,
  updateFarmerCrop,
  updateFarmerCropStatus,
} from "@/lib/api";
import { clearSession, getRoleHomePath, getToken, updateCachedUser } from "@/lib/auth";
import type {
  CreateCropPayload,
  CropResponse,
  CropStatus,
  FarmerCropSummaryResponse,
  UpdateCropPayload,
  UpdateCropStatusPayload,
  UserSummary,
  WeatherAdvisoryResponse,
} from "@/lib/types";

type StatusFilter = "ALL" | CropStatus;

const EMPTY_SUMMARY: FarmerCropSummaryResponse = {
  totalCrops: 0,
  activeCropsCount: 0,
  activeAreaAcres: 0,
  harvestedCount: 0,
  totalCost: 0,
  totalRevenue: 0,
  netProfitLoss: 0,
};

const FILTER_OPTIONS: StatusFilter[] = ["ALL", "PLANNED", "GROWING", "HARVESTED"];

export default function FarmerDashboardPage() {
  const { language, syncLanguageIfUnset, t } = useLanguage();
  const router = useRouter();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [crops, setCrops] = useState<CropResponse[]>([]);
  const [summary, setSummary] = useState<FarmerCropSummaryResponse>(EMPTY_SUMMARY);
  const [cropsLoading, setCropsLoading] = useState(false);
  const [busyCropId, setBusyCropId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState<CropResponse | null>(null);
  const [harvestingCrop, setHarvestingCrop] = useState<CropResponse | null>(null);
  const [pdfCrop, setPdfCrop] = useState<CropResponse | null>(null);
  const [sprayAdvisory, setSprayAdvisory] = useState<WeatherAdvisoryResponse | null>(null);
  const [sprayLoading, setSprayLoading] = useState(true);

  const loadCrops = useCallback(
    async (activeFilter: StatusFilter) => {
      const token = getToken();
      if (!token) {
        router.replace("/login");
        return;
      }

      setCropsLoading(true);
      setErrorBanner(null);
      try {
        const statusParam = activeFilter === "ALL" ? undefined : activeFilter;
        const data = await fetchFarmerCrops(token, statusParam);
        setSummary(data.summary);
        setCrops(data.crops);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          router.replace("/login");
          return;
        }
        setErrorBanner(
          err instanceof ApiError ? err.message : t.farmer.feedback.loadError
        );
      } finally {
        setCropsLoading(false);
      }
    },
    [router, t.farmer.feedback.loadError]
  );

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

  useEffect(() => {
    if (!authLoading && user) {
      void loadCrops(filter);
    }
  }, [authLoading, user, filter, loadCrops]);

  useEffect(() => {
    if (authLoading || !user) return;
    const token = getToken();
    if (!token) return;
    let active = true;
    fetchWeatherAdvisory(token)
      .then((res) => {
        if (active) setSprayAdvisory(res);
      })
      .catch(() => {
        if (active) setSprayAdvisory(null);
      })
      .finally(() => {
        if (active) setSprayLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const handleCreateOrUpdateCrop = async (
    payload: CreateCropPayload | UpdateCropPayload,
    cropId?: string
  ) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    if (cropId) {
      await updateFarmerCrop(token, cropId, payload as UpdateCropPayload);
    } else {
      await createFarmerCrop(token, payload);
    }
    await loadCrops(filter);
  };

  const handleMarkGrowing = async (crop: CropResponse) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setBusyCropId(crop.id);
    setErrorBanner(null);
    try {
      await updateFarmerCropStatus(token, crop.id, { status: "GROWING" });
      await loadCrops(filter);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError ? err.message : t.farmer.feedback.actionError
      );
    } finally {
      setBusyCropId(null);
    }
  };

  const handleConfirmHarvest = async (
    cropId: string,
    payload: UpdateCropStatusPayload
  ) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await updateFarmerCropStatus(token, cropId, payload);
    await loadCrops(filter);
  };

  const handleDeleteCrop = async (cropId: string) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setBusyCropId(cropId);
    setErrorBanner(null);
    try {
      await deleteFarmerCrop(token, cropId);
      await loadCrops(filter);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError ? err.message : t.farmer.feedback.actionError
      );
    } finally {
      setBusyCropId(null);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const locationText =
    user.district && user.state
      ? `${user.district}, ${user.state}`
      : user.state || user.district || t.dashboard.notSpecified;

  const profitPositive = summary.netProfitLoss >= 0;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Minimal Open Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span className="text-[#15803D]">{t.farmer.portalTitle}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
              {locationText}
            </span>
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t.dashboard.welcome}, {user.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t.farmer.portalSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingCrop(null);
            setFormModalOpen(true);
          }}
          className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          {t.farmer.addCrop}
        </button>
      </div>

      {/* 4 Flat KPI Summary Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.farmer.kpis.activeCrops}</span>
            <Sprout className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
            {summary.activeCropsCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.farmer.kpis.cultivatedArea}</span>
            <Layers className="h-4 w-4 text-[#D97706]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
            {Number(summary.activeAreaAcres).toFixed(2)}{" "}
            <span className="text-sm font-medium text-slate-500">
              {t.farmer.kpis.acresUnit}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.farmer.kpis.harvestedSeasons}</span>
            <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
            {summary.harvestedCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>{t.farmer.kpis.netProfitLoss}</span>
            <IndianRupee
              className={`h-4 w-4 ${
                profitPositive ? "text-[#15803D]" : "text-red-600"
              }`}
            />
          </div>
          <p
            className={`mt-2.5 text-xl font-bold tracking-tight sm:text-2xl ${
              profitPositive ? "text-[#15803D]" : "text-red-600"
            }`}
          >
            {formatInr(summary.netProfitLoss, language)}
          </p>
        </div>
      </div>

      {/* Compact Today's Spray Window Strip */}
      <FarmerSprayStrip advisory={sprayAdvisory} loading={sprayLoading} t={t} />

      {/* Filter Tabs */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option;
            const label =
              option === "ALL" ? t.farmer.filters.all : t.farmer.filters[option];
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(option)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "bg-[#15803D] text-white shadow-xs"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Error banner */}
      {errorBanner && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadCrops(filter)}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {t.farmer.feedback.retry}
          </button>
        </div>
      )}

      {/* Crop Grid / Loading / Empty State */}
      {cropsLoading ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : crops.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#15803D]">
            <Wheat className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            {filter === "ALL" ? t.farmer.empty.title : t.farmer.empty.filteredTitle}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {t.farmer.empty.description}
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingCrop(null);
              setFormModalOpen(true);
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" />
            {t.farmer.empty.cta}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {crops.map((crop) => (
            <CropCard
              key={crop.id}
              crop={crop}
              language={language}
              t={t}
              busy={busyCropId === crop.id}
              onEdit={(selected) => {
                setEditingCrop(selected);
                setFormModalOpen(true);
              }}
              onMarkGrowing={handleMarkGrowing}
              onOpenHarvest={(selected) => setHarvestingCrop(selected)}
              onExportPdf={(selected) => setPdfCrop(selected)}
              onDelete={handleDeleteCrop}
            />
          ))}
        </div>
      )}

      {/* Add / Edit Crop Modal */}
      {formModalOpen && (
        <CropFormModal
          crop={editingCrop}
          defaultState={user.state}
          defaultDistrict={user.district}
          t={t}
          onClose={() => {
            setFormModalOpen(false);
            setEditingCrop(null);
          }}
          onSubmit={handleCreateOrUpdateCrop}
        />
      )}

      {/* Record Harvest Modal */}
      {harvestingCrop && (
        <HarvestModal
          crop={harvestingCrop}
          t={t}
          onClose={() => setHarvestingCrop(null)}
          onConfirm={handleConfirmHarvest}
        />
      )}

      {/* Printable Crop P&L PDF Modal */}
      {pdfCrop && (
        <PrintableDocumentModal
          documentData={{
            kind: "CROP_PL",
            farmerName: user.fullName,
            crop: pdfCrop,
          }}
          initialLanguage={language}
          onClose={() => setPdfCrop(null)}
        />
      )}
    </section>
  );
}
