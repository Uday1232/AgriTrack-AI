"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  CloudSun,
  Globe,
  Handshake,
  Landmark,
  LogOut,
  Newspaper,
  Sprout,
  Stethoscope,
  Store,
  TrendingUp,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { NotificationBell } from "./NotificationBell";
import { clearSession, getCachedUser } from "@/lib/auth";
import type { UserSummary } from "@/lib/types";

export function Navbar() {
  const { language, setLanguage, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const hubRef = useRef<HTMLDivElement | null>(null);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [hubOpen, setHubOpen] = useState(false);

  useEffect(() => {
    setUser(getCachedUser());
  }, [pathname]);

  useEffect(() => {
    if (!hubOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        hubRef.current &&
        event.target instanceof Node &&
        !hubRef.current.contains(event.target)
      ) {
        setHubOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setHubOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [hubOpen]);

  const handleLogout = () => {
    setHubOpen(false);
    clearSession();
    setUser(null);
    router.push("/login");
  };

  const navLinkClass = (active: boolean) =>
    `inline-flex h-16 items-center gap-1.5 border-b-2 px-2.5 text-sm font-medium transition ${
      active
        ? "border-[#15803D] text-[#15803D]"
        : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
    }`;

  const hubActive =
    pathname === "/weather" ||
    pathname === "/news" ||
    pathname === "/schemes";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#15803D] text-white">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            {t.brand}
          </span>
        </Link>

        <nav className="flex items-center gap-1.5 sm:gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-0.5 sm:gap-2">
                {user.role === "FARMER" && (
                  <>
                    <Link
                      href="/farmer"
                      className={navLinkClass(
                        pathname === "/farmer" || pathname.startsWith("/farmer/crops")
                      )}
                    >
                      <span>{t.nav.myCrops}</span>
                    </Link>
                    <Link
                      href="/farmer/requests"
                      className={navLinkClass(pathname.startsWith("/farmer/requests"))}
                    >
                      <Handshake className="h-4 w-4" />
                      <span className="hidden lg:inline">{t.nav.buyerOffers}</span>
                    </Link>
                    <Link
                      href="/mandi"
                      className={navLinkClass(pathname === "/mandi")}
                    >
                      <TrendingUp className="h-4 w-4" />
                      <span className="hidden md:inline">{t.nav.liveMandi}</span>
                    </Link>
                    <Link
                      href="/farmer/consultations"
                      className={navLinkClass(
                        pathname.startsWith("/farmer/consultations")
                      )}
                    >
                      <Stethoscope className="h-4 w-4" />
                      <span className="hidden sm:inline">{t.nav.expertGuidance}</span>
                    </Link>
                  </>
                )}

                {user.role === "EXPERT" && (
                  <>
                    <Link
                      href="/expert"
                      className={navLinkClass(pathname === "/expert")}
                    >
                      <span>{t.nav.expertDesk}</span>
                    </Link>
                    <Link
                      href="/mandi"
                      className={navLinkClass(pathname === "/mandi")}
                    >
                      <TrendingUp className="h-4 w-4" />
                      <span className="hidden sm:inline">{t.nav.liveMandi}</span>
                    </Link>
                  </>
                )}

                {user.role === "BUYER" && (
                  <>
                    <Link
                      href="/buyer"
                      className={navLinkClass(pathname === "/buyer")}
                    >
                      <Store className="h-4 w-4" />
                      <span>{t.nav.buyerMarketplace}</span>
                    </Link>
                    <Link
                      href="/mandi"
                      className={navLinkClass(pathname === "/mandi")}
                    >
                      <TrendingUp className="h-4 w-4" />
                      <span className="hidden sm:inline">{t.nav.liveMandi}</span>
                    </Link>
                  </>
                )}

                {/* Agri Hub Dropdown */}
                <div ref={hubRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setHubOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={hubOpen}
                    className={navLinkClass(hubActive)}
                  >
                    <CloudSun className="h-4 w-4" />
                    <span className="hidden sm:inline">{t.nav.agriHub}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        hubOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {hubOpen && (
                    <div
                      role="menu"
                      aria-label={t.nav.agriHub}
                      className="absolute right-0 z-50 mt-1 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
                    >
                      <Link
                        href="/weather"
                        role="menuitem"
                        onClick={() => setHubOpen(false)}
                        className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition hover:bg-slate-50 ${
                          pathname === "/weather"
                            ? "bg-emerald-50/70 font-semibold text-[#15803D]"
                            : "text-slate-700"
                        }`}
                      >
                        <CloudSun className="h-4 w-4 text-[#15803D]" />
                        <span>{t.nav.weatherAdvisor}</span>
                      </Link>
                      <Link
                        href="/news"
                        role="menuitem"
                        onClick={() => setHubOpen(false)}
                        className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition hover:bg-slate-50 ${
                          pathname === "/news"
                            ? "bg-emerald-50/70 font-semibold text-[#15803D]"
                            : "text-slate-700"
                        }`}
                      >
                        <Newspaper className="h-4 w-4 text-[#D97706]" />
                        <span>{t.nav.agriNews}</span>
                      </Link>
                      <Link
                        href="/schemes"
                        role="menuitem"
                        onClick={() => setHubOpen(false)}
                        className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition hover:bg-slate-50 ${
                          pathname === "/schemes"
                            ? "bg-emerald-50/70 font-semibold text-[#15803D]"
                            : "text-slate-700"
                        }`}
                      >
                        <Landmark className="h-4 w-4 text-[#15803D]" />
                        <span>{t.nav.govtSchemes}</span>
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              <div
                className="flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5 text-xs font-semibold"
                role="group"
                aria-label={t.nav.languageSwitcherLabel}
              >
                <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setLanguage("MR")}
                  className={`rounded-md px-2 py-1 transition ${
                    language === "MR"
                      ? "bg-[#15803D] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  MR
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("EN")}
                  className={`rounded-md px-2 py-1 transition ${
                    language === "EN"
                      ? "bg-[#15803D] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  EN
                </button>
              </div>

              <NotificationBell />

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{t.nav.logout}</span>
              </button>
            </>
          ) : (
            <>
              <div
                className="flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5 text-xs font-semibold"
                role="group"
                aria-label={t.nav.languageSwitcherLabel}
              >
                <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setLanguage("MR")}
                  className={`rounded-md px-2 py-1 transition ${
                    language === "MR"
                      ? "bg-[#15803D] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  MR
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("EN")}
                  className={`rounded-md px-2 py-1 transition ${
                    language === "EN"
                      ? "bg-[#15803D] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  EN
                </button>
              </div>

              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#15803D] px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                {t.nav.register}
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
