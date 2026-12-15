"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookmarkCheck,
  CheckCircle2,
  Landmark,
  RotateCcw,
  Search,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { GovtSchemeCard } from "@/components/schemes/GovtSchemeCard";
import { SchemeDetailsModal } from "@/components/schemes/SchemeDetailsModal";
import { INDIAN_AGRI_STATES } from "@/components/schemes/schemeStyles";
import {
  ApiError,
  fetchCurrentUser,
  fetchGovtSchemes,
  removeSchemeBookmark,
  upsertSchemeBookmark,
} from "@/lib/api";
import { clearSession, getToken, updateCachedUser } from "@/lib/auth";
import type {
  GovtSchemeResponse,
  SchemeApplicationStatus,
  SchemeCategory,
  SchemeDirectoryResponse,
  UserSummary,
} from "@/lib/types";

const CATEGORY_OPTIONS: ("" | SchemeCategory)[] = [
  "",
  "INCOME_SUPPORT",
  "CROP_INSURANCE",
  "IRRIGATION_EQUIPMENT",
  "CREDIT_LOAN",
  "INFRASTRUCTURE",
];

export default function GovtSchemesPage() {
  const { language, syncLanguageIfUnset, t } = useLanguage();
  const router = useRouter();
  const initializedLanguageRef = useRef(false);
  const initializedMatcherRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [selectedState, setSelectedState] = useState("");
  const [landAcresInput, setLandAcresInput] = useState("");
  const [debouncedLandAcres, setDebouncedLandAcres] = useState<number | undefined>(
    undefined
  );
  const [selectedCategory, setSelectedCategory] = useState<"" | SchemeCategory>(
    ""
  );
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [eligibleOnly, setEligibleOnly] = useState(false);

  const [directory, setDirectory] = useState<SchemeDirectoryResponse | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [selectedSchemeId, setSelectedSchemeId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = landAcresInput.trim();
      if (!trimmed) {
        setDebouncedLandAcres(undefined);
        return;
      }
      const parsed = Number(trimmed);
      if (!Number.isNaN(parsed) && parsed >= 0) {
        setDebouncedLandAcres(parsed);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [landAcresInput]);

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

  const loadSchemes = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setLoading(true);
    setErrorBanner(null);
    try {
      const data = await fetchGovtSchemes(token, {
        state: selectedState || undefined,
        category: selectedCategory || undefined,
        landAcres: debouncedLandAcres,
        search: debouncedSearch || undefined,
        eligibleOnly,
      });

      setDirectory(data);
      if (!initializedMatcherRef.current) {
        initializedMatcherRef.current = true;
        if (data.farmerState) {
          setSelectedState(data.farmerState);
        }
        if (data.farmerLandAcres > 0) {
          setLandAcresInput(String(data.farmerLandAcres));
          setDebouncedLandAcres(data.farmerLandAcres);
        }
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace("/login");
        return;
      }
      setErrorBanner(t.schemes.loadError);
    } finally {
      setLoading(false);
    }
  }, [
    debouncedLandAcres,
    debouncedSearch,
    eligibleOnly,
    router,
    selectedCategory,
    selectedState,
    t.schemes.loadError,
  ]);

  useEffect(() => {
    if (!authLoading && user) {
      void loadSchemes();
    }
  }, [authLoading, user, loadSchemes]);

  const handleReset = () => {
    setSelectedCategory("");
    setSearchText("");
    setDebouncedSearch("");
    setEligibleOnly(false);
    if (user?.state) {
      setSelectedState(user.state);
    } else {
      setSelectedState("");
    }
    setLandAcresInput("");
    setDebouncedLandAcres(undefined);
  };

  const handleSaveBookmark = async (
    schemeId: string,
    status: SchemeApplicationStatus,
    notes: string | null
  ) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    const updated = await upsertSchemeBookmark(token, schemeId, {
      applicationStatus: status,
      notes,
    });
    setDirectory((prev) => {
      if (!prev) return prev;
      const schemes = prev.schemes.map((item) =>
        item.id === schemeId
          ? {
              ...item,
              bookmarkStatus: updated.applicationStatus,
              bookmarkNotes: updated.notes,
            }
          : item
      );
      return {
        ...prev,
        schemes,
        bookmarkedCount: schemes.filter((item) => item.bookmarkStatus !== null)
          .length,
      };
    });
  };

  const handleRemoveBookmark = async (schemeId: string) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await removeSchemeBookmark(token, schemeId);
    setDirectory((prev) => {
      if (!prev) return prev;
      const schemes = prev.schemes.map((item) =>
        item.id === schemeId
          ? { ...item, bookmarkStatus: null, bookmarkNotes: null }
          : item
      );
      return {
        ...prev,
        schemes,
        bookmarkedCount: schemes.filter((item) => item.bookmarkStatus !== null)
          .length,
      };
    });
  };

  if (authLoading || !user) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-xl bg-slate-200"
            />
          ))}
        </div>
      </main>
    );
  }

  const s = t.schemes;
  const schemesList = directory?.schemes ?? [];
  const selectedScheme: GovtSchemeResponse | null =
    schemesList.find((item) => item.id === selectedSchemeId) ?? null;

  const stateChoices = Array.from(
    new Set([
      ...INDIAN_AGRI_STATES,
      ...(selectedState ? [selectedState] : []),
      ...(user.state ? [user.state] : []),
    ])
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Page Header */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#15803D]">
          <Landmark className="h-4 w-4" />
          <span>{t.nav.agriHub}</span>
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {s.pageTitle}
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">
          {s.pageSubtitle}
        </p>
      </div>

      {/* 3 Flat KPI Cards */}
      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {s.kpis.eligibleMatches}
            </span>
            <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#15803D]">
            {directory?.eligibleCount ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {s.kpis.totalSchemes}
            </span>
            <Landmark className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {directory?.totalCount ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {s.kpis.trackedApplications}
            </span>
            <BookmarkCheck className="h-4 w-4 text-[#D97706]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {directory?.bookmarkedCount ?? 0}
          </p>
        </div>
      </section>

      {/* Eligibility Matcher & Filter Bar */}
      <section className="mb-6 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">{s.matcher.title}</h2>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{s.matcher.resetFilters}</span>
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="scheme-state-select"
              className="block text-xs font-semibold text-slate-600"
            >
              {s.matcher.stateLabel}
            </label>
            <select
              id="scheme-state-select"
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#15803D] focus:outline-none"
            >
              <option value="">{s.matcher.allStatesOption}</option>
              {stateChoices.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="scheme-land-acres"
              className="block text-xs font-semibold text-slate-600"
            >
              {s.matcher.landAcresLabel}
            </label>
            <input
              id="scheme-land-acres"
              type="number"
              min="0"
              step="0.25"
              value={landAcresInput}
              onChange={(e) => setLandAcresInput(e.target.value)}
              placeholder={s.matcher.landAcresPlaceholder}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="scheme-search"
              className="block text-xs font-semibold text-slate-600"
            >
              {s.matcher.searchLabel}
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                id="scheme-search"
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={s.matcher.searchPlaceholder}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-end">
            <label className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-medium text-slate-700 transition hover:border-slate-300">
              <input
                type="checkbox"
                checked={eligibleOnly}
                onChange={(e) => setEligibleOnly(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#15803D]"
              />
              <span>{s.matcher.eligibleOnlyLabel}</span>
            </label>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {CATEGORY_OPTIONS.map((cat) => {
            const active = selectedCategory === cat;
            const label = cat ? s.categories[cat] : s.allCategories;
            return (
              <button
                key={cat || "ALL"}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "border-[#15803D] bg-[#15803D] text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Error State */}
      {errorBanner && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadSchemes()}
            className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"
          >
            {s.retry}
          </button>
        </div>
      )}

      {/* Scheme Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-xl border border-slate-200/80 bg-white"
            />
          ))}
        </div>
      ) : schemesList.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-white px-6 py-14 text-center">
          <Landmark className="mx-auto h-10 w-10 text-slate-300" />
          <h2 className="mt-3 text-base font-bold text-slate-800">
            {s.emptyTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-500">{s.emptyDesc}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {schemesList.map((scheme) => (
            <GovtSchemeCard
              key={scheme.id}
              scheme={scheme}
              language={language}
              t={t}
              onSelect={(item) => setSelectedSchemeId(item.id)}
            />
          ))}
        </div>
      )}

      {/* Document Checklist & Application Tracker Modal */}
      <SchemeDetailsModal
        scheme={selectedScheme}
        userRole={user.role}
        language={language}
        t={t}
        onClose={() => setSelectedSchemeId(null)}
        onSaveBookmark={handleSaveBookmark}
        onRemoveBookmark={handleRemoveBookmark}
      />
    </main>
  );
}
