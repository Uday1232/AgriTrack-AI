"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Newspaper, Plus, RefreshCw, Search } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { AgriNewsCard } from "@/components/news/AgriNewsCard";
import { AgriNewsDetailModal } from "@/components/news/AgriNewsDetailModal";
import { PublishAdvisoryModal } from "@/components/news/PublishAdvisoryModal";
import {
  ApiError,
  fetchAgriNews,
  fetchCurrentUser,
  publishExpertAdvisory,
  syncAgriNews,
} from "@/lib/api";
import { clearSession, getToken, updateCachedUser } from "@/lib/auth";
import type {
  AgriNewsCategory,
  AgriNewsItemResponse,
  AgriNewsTargetRole,
  CreateExpertAdvisoryPayload,
  UserSummary,
} from "@/lib/types";

type RoleTab = "MY_ROLE" | AgriNewsTargetRole;

const ROLE_TABS: RoleTab[] = ["MY_ROLE", "ALL", "FARMER", "BUYER", "EXPERT"];
const CATEGORY_OPTIONS: ("" | AgriNewsCategory)[] = [
  "",
  "POLICY_MSP",
  "MARKET_TRADE",
  "AGRONOMY_PEST",
  "WEATHER_BULLETIN",
];

export default function AgriNewsHubPage() {
  const { language, syncLanguageIfUnset, t } = useLanguage();
  const router = useRouter();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [roleTab, setRoleTab] = useState<RoleTab>("MY_ROLE");
  const [selectedCategory, setSelectedCategory] = useState<"" | AgriNewsCategory>("");
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [items, setItems] = useState<AgriNewsItemResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncBanner, setSyncBanner] = useState<{
    tone: "success" | "info";
    text: string;
  } | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText.trim());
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

  const loadNews = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setErrorBanner(null);
    try {
      const data = await fetchAgriNews(token, {
        role: roleTab === "MY_ROLE" ? undefined : roleTab,
        category: selectedCategory || undefined,
        search: debouncedSearch || undefined,
      });
      setItems(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace("/login");
        return;
      }
      setErrorBanner(err instanceof ApiError ? err.message : t.news.loadError);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, roleTab, router, selectedCategory, t.news.loadError]);

  useEffect(() => {
    if (!authLoading && user) {
      void loadNews();
    }
  }, [authLoading, user, loadNews]);

  const handleRefreshFeed = async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setSyncing(true);
    setSyncBanner(null);
    try {
      const res = await syncAgriNews(token);
      if (res.externalFeedReachable || res.status === "SYNCED") {
        setSyncBanner({
          tone: "success",
          text: `${t.news.syncSuccessPrefix} ${res.insertedCount}`,
        });
      } else {
        setSyncBanner({ tone: "info", text: t.news.syncFallback });
      }
      await loadNews();
    } catch {
      setSyncBanner({ tone: "info", text: t.news.syncFallback });
    } finally {
      setSyncing(false);
    }
  };

  const handlePublishAdvisory = async (payload: CreateExpertAdvisoryPayload) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await publishExpertAdvisory(token, payload);
    await loadNews();
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const n = t.news;
  const selectedArticle =
    items.find((article) => article.id === selectedArticleId) ?? null;

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Open Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
            <Newspaper className="h-3.5 w-3.5" />
            {n.pageTitle}
          </span>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {n.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{n.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            disabled={syncing}
            onClick={() => void handleRefreshFeed()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? n.refreshing : n.refreshFeed}
          </button>

          {user.role === "EXPERT" && (
            <button
              type="button"
              onClick={() => setPublishOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              <Plus className="h-4 w-4" />
              {n.publishCta}
            </button>
          )}
        </div>
      </div>

      {/* Role Filter Tabs + Search */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist">
            {ROLE_TABS.map((tab) => {
              const active = roleTab === tab;
              const label = tab === "MY_ROLE" ? n.forMyRole : n.roles[tab];
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setRoleTab(tab)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-[#15803D] text-white"
                      : "border border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={n.searchPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {CATEGORY_OPTIONS.map((cat) => {
            const active = selectedCategory === cat;
            const label = cat === "" ? n.allCategories : n.categories[cat];
            return (
              <button
                key={cat || "ALL_CATEGORIES"}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-amber-50 text-[#D97706] ring-1 ring-amber-300"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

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

      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadNews()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {n.retry}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-xl border border-slate-200/80 bg-white"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <h2 className="text-base font-bold text-slate-900">{n.emptyTitle}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{n.emptyDesc}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <AgriNewsCard
              key={item.id}
              item={item}
              language={language}
              t={t}
              onReadMore={(article) => setSelectedArticleId(article.id)}
            />
          ))}
        </div>
      )}

      <AgriNewsDetailModal
        article={selectedArticle}
        initialLanguage={language}
        onClose={() => setSelectedArticleId(null)}
      />

      {publishOpen && (
        <PublishAdvisoryModal
          t={t}
          onClose={() => setPublishOpen(false)}
          onSubmit={handlePublishAdvisory}
        />
      )}
    </section>
  );
}
