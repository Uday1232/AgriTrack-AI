"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CloudSun, MapPin } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { DailyOutlookGrid } from "@/components/weather/DailyOutlookGrid";
import { HourlySprayStrip } from "@/components/weather/HourlySprayStrip";
import { SprayAdvisoryCard } from "@/components/weather/SprayAdvisoryCard";
import {
  ApiError,
  fetchCurrentUser,
  fetchWeatherAdvisory,
  fetchWeatherDistricts,
} from "@/lib/api";
import { clearSession, getToken, updateCachedUser } from "@/lib/auth";
import type {
  DistrictOptionResponse,
  UserSummary,
  WeatherAdvisoryResponse,
} from "@/lib/types";

export default function WeatherAdvisorPage() {
  const { language, syncLanguageIfUnset, t } = useLanguage();
  const router = useRouter();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [districts, setDistricts] = useState<DistrictOptionResponse[]>([]);
  const [selectedState, setSelectedState] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [advisory, setAdvisory] = useState<WeatherAdvisoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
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

  const loadWeather = useCallback(
    async (stateArg?: string, districtArg?: string) => {
      const token = getToken();
      if (!token) {
        router.replace("/login");
        return;
      }

      setLoading(true);
      setErrorBanner(null);
      try {
        const [districtList, forecast] = await Promise.all([
          districts.length > 0 ? Promise.resolve(districts) : fetchWeatherDistricts(token),
          fetchWeatherAdvisory(token, stateArg, districtArg),
        ]);
        if (districts.length === 0) {
          setDistricts(districtList);
        }
        setAdvisory(forecast);
        setSelectedState(forecast.state);
        setSelectedDistrict(forecast.district);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          router.replace("/login");
          return;
        }
        setErrorBanner(
          err instanceof ApiError ? err.message : t.weather.loadError
        );
      } finally {
        setLoading(false);
      }
    },
    [districts, router, t.weather.loadError]
  );

  useEffect(() => {
    if (!authLoading && user && !advisory && districts.length === 0) {
      void loadWeather();
    }
  }, [authLoading, user, advisory, districts.length, loadWeather]);

  const statesList = useMemo(() => {
    return Array.from(new Set(districts.map((d) => d.state)));
  }, [districts]);

  const districtsForState = useMemo(() => {
    if (!selectedState) return districts;
    return districts.filter((d) => d.state === selectedState);
  }, [districts, selectedState]);

  const handleStateChange = (nextState: string) => {
    setSelectedState(nextState);
    const firstDistrict = districts.find((d) => d.state === nextState)?.district ?? "";
    setSelectedDistrict(firstDistrict);
    if (nextState && firstDistrict) {
      void loadWeather(nextState, firstDistrict);
    }
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setSelectedDistrict(nextDistrict);
    if (selectedState && nextDistrict) {
      void loadWeather(selectedState, nextDistrict);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const w = t.weather;
  const selectClass =
    "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100";

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Open Header & State/District Selector */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
            <CloudSun className="h-3.5 w-3.5" />
            {advisory?.dataSource === "FALLBACK" ? w.sourceFallback : w.sourceLive}
          </span>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {w.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{w.pageSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:grid-cols-2 lg:min-w-[360px]">
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
              {w.stateLabel}
            </label>
            <select
              value={selectedState}
              onChange={(e) => handleStateChange(e.target.value)}
              className={selectClass}
            >
              {statesList.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {w.districtLabel}
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className={selectClass}
            >
              {districtsForState.map((d) => (
                <option key={`${d.state}-${d.district}`} value={d.district}>
                  {d.district}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadWeather(selectedState || undefined, selectedDistrict || undefined)}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {w.retry}
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="h-56 animate-pulse rounded-xl border border-slate-200/80 bg-white" />
          <div className="h-44 animate-pulse rounded-xl border border-slate-200/80 bg-white" />
          <div className="h-44 animate-pulse rounded-xl border border-slate-200/80 bg-white" />
        </div>
      ) : advisory ? (
        <div className="space-y-6">
          <SprayAdvisoryCard advisory={advisory} t={t} />
          <HourlySprayStrip
            hourlyForecast={advisory.hourlyForecast}
            language={language}
            t={t}
          />
          <DailyOutlookGrid
            dailyForecast={advisory.dailyForecast}
            language={language}
            t={t}
          />
        </div>
      ) : null}
    </section>
  );
}
