"use client";

import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Stethoscope, Wheat } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import type { Role } from "@/lib/types";

const roleIcons: Record<Role, React.ReactNode> = {
  FARMER: <Wheat className="h-6 w-6 text-[#15803D]" />,
  EXPERT: <Stethoscope className="h-6 w-6 text-[#15803D]" />,
  BUYER: <BriefcaseBusiness className="h-6 w-6 text-[#D97706]" />,
};

const orderedRoles: Role[] = ["FARMER", "EXPERT", "BUYER"];

export default function HomePage() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-white via-emerald-50/40 to-amber-50/40 p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-[#15803D]">
          {t.tagline}
        </p>
        <h1 className="mt-3 max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          {t.landing.heroTitle}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
          {t.landing.heroSubtitle}
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
          >
            <span>{t.landing.getStarted}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            {t.landing.signIn}
          </Link>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
          {t.landing.rolesHeading}
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {orderedRoles.map((role) => (
            <div
              key={role}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-200"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50">
                {roleIcons[role]}
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                {t.landing.roles[role].title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {t.landing.roles[role].description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
