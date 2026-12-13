"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { fetchCurrentUser } from "@/lib/api";
import { clearSession, getRoleHomePath, getToken, updateCachedUser } from "@/lib/auth";
import type { Role, UserSummary } from "@/lib/types";

interface RoleDashboardShellProps {
  expectedRole: Role;
}

export function RoleDashboardShell({ expectedRole }: RoleDashboardShellProps) {
  const { t, syncLanguageIfUnset } = useLanguage();
  const router = useRouter();
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);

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
        if (me.role !== expectedRole) {
          router.replace(getRoleHomePath(me.role));
          return;
        }
        syncLanguageIfUnset(me.preferredLanguage);
        setUser(me);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        clearSession();
        router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [expectedRole, router, syncLanguageIfUnset]);

  if (loading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-4xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const locationText =
    user.district && user.state
      ? `${user.district}, ${user.state}`
      : user.state || user.district || t.dashboard.notSpecified;

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803D]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{t.auth.roleOptions[user.role]}</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              {t.dashboard.welcome}, {user.fullName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base">
              {t.dashboard.portalDescriptions[user.role]}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 self-start rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
            <MapPin className="h-4 w-4 text-[#D97706]" />
            <span>
              <span className="font-medium">{t.dashboard.locationLabel}:</span> {locationText}
            </span>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {t.dashboard.highlights[user.role].map((item) => (
            <div
              key={item}
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D]" />
              <p className="text-sm font-medium text-slate-800">{item}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
