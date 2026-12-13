"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Globe, Handshake, LogOut, Sprout, Stethoscope, Store, TrendingUp } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { NotificationBell } from "./NotificationBell";
import { clearSession, getCachedUser } from "@/lib/auth";
import type { UserSummary } from "@/lib/types";

export function Navbar() {
  const { language, setLanguage, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserSummary | null>(null);

  useEffect(() => {
    setUser(getCachedUser());
  }, [pathname]);

  const handleLogout = () => {
    clearSession();
    setUser(null);
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#15803D] text-white shadow-sm">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">{t.brand}</span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <div
            className="flex items-center rounded-lg border border-slate-200 bg-[#F8FAFC] p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Language switcher"
          >
            <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-500" />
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

          {user ? (
            <>
              {user.role === "FARMER" && (
                <>
                  <Link
                    href="/farmer"
                    className={`rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      pathname === "/farmer" || pathname.startsWith("/farmer/crops")
                        ? "bg-emerald-50 text-[#15803D]"
                        : "text-slate-700 hover:bg-emerald-50 hover:text-[#15803D]"
                    }`}
                  >
                    {t.nav.myCrops}
                  </Link>
                  <Link
                    href="/farmer/requests"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      pathname.startsWith("/farmer/requests")
                        ? "bg-amber-50 text-[#D97706]"
                        : "text-slate-700 hover:bg-amber-50 hover:text-[#D97706]"
                    }`}
                  >
                    <Handshake className="h-4 w-4" />
                    <span className="hidden lg:inline">{t.nav.buyerOffers}</span>
                  </Link>
                  <Link
                    href="/mandi"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      pathname === "/mandi"
                        ? "bg-amber-50 text-[#D97706]"
                        : "text-slate-700 hover:bg-amber-50 hover:text-[#D97706]"
                    }`}
                  >
                    <TrendingUp className="h-4 w-4" />
                    <span className="hidden md:inline">{t.nav.liveMandi}</span>
                  </Link>
                  <Link
                    href="/farmer/consultations"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      pathname.startsWith("/farmer/consultations")
                        ? "bg-emerald-50 text-[#15803D]"
                        : "text-slate-700 hover:bg-emerald-50 hover:text-[#15803D]"
                    }`}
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
                    className={`rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      pathname === "/expert"
                        ? "bg-emerald-50 text-[#15803D]"
                        : "text-slate-700 hover:bg-emerald-50 hover:text-[#15803D]"
                    }`}
                  >
                    {t.nav.expertDesk}
                  </Link>
                  <Link
                    href="/mandi"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      pathname === "/mandi"
                        ? "bg-amber-50 text-[#D97706]"
                        : "text-slate-700 hover:bg-amber-50 hover:text-[#D97706]"
                    }`}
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
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      pathname === "/buyer"
                        ? "bg-emerald-50 text-[#15803D]"
                        : "text-slate-700 hover:bg-emerald-50 hover:text-[#15803D]"
                    }`}
                  >
                    <Store className="h-4 w-4" />
                    <span>{t.nav.buyerMarketplace}</span>
                  </Link>
                  <Link
                    href="/mandi"
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
                      pathname === "/mandi"
                        ? "bg-amber-50 text-[#D97706]"
                        : "text-slate-700 hover:bg-amber-50 hover:text-[#D97706]"
                    }`}
                  >
                    <TrendingUp className="h-4 w-4" />
                    <span className="hidden sm:inline">{t.nav.liveMandi}</span>
                  </Link>
                </>
              )}

              <NotificationBell />

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{t.nav.logout}</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#15803D] px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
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
