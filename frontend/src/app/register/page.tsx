"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sprout } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { ApiError, registerUser } from "@/lib/api";
import { getRoleHomePath, saveSession } from "@/lib/auth";
import type { LanguagePreference, Role } from "@/lib/types";

const ROLES: Role[] = ["FARMER", "EXPERT", "BUYER"];
const LANGUAGES: LanguagePreference[] = ["EN", "MR"];

export default function RegisterPage() {
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<Role>("FARMER");
  const [stateName, setStateName] = useState("");
  const [district, setDistrict] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<LanguagePreference>(language);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const auth = await registerUser({
        fullName,
        email,
        password,
        phone: phone || undefined,
        role,
        state: stateName || undefined,
        district: district || undefined,
        preferredLanguage,
      });
      saveSession(auth);
      setLanguage(auth.user.preferredLanguage);
      router.push(getRoleHomePath(auth.user.role));
    } catch (err) {
      if (err instanceof ApiError) {
        const fieldMsg = err.fieldErrors
          ? Object.values(err.fieldErrors).join(" ")
          : "";
        setError(fieldMsg || err.message);
      } else {
        setError(t.auth.serverUnreachable);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2.5 text-[#15803D]">
          <Sprout className="h-6 w-6" />
          <span className="text-base font-bold">{t.brand}</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">{t.auth.registerTitle}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.auth.registerSubtitle}</p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">{t.auth.role}</label>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {ROLES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRole(item)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    role === item
                      ? "border-[#15803D] bg-emerald-50 text-[#15803D]"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {t.auth.roleOptions[item]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
                {t.auth.fullName}
              </label>
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
                {t.auth.phone}
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
                {t.auth.email}
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
                {t.auth.password}
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="state" className="block text-sm font-medium text-slate-700">
                {t.auth.state}
              </label>
              <input
                id="state"
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder={t.auth.statePlaceholder}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label htmlFor="district" className="block text-sm font-medium text-slate-700">
                {t.auth.district}
              </label>
              <input
                id="district"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder={t.auth.districtPlaceholder}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label htmlFor="lang" className="block text-sm font-medium text-slate-700">
                {t.auth.preferredLanguage}
              </label>
              <select
                id="lang"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as LanguagePreference)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              >
                {LANGUAGES.map((item) => (
                  <option key={item} value={item}>
                    {t.auth.languageOptions[item]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#15803D] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
          >
            {submitting ? t.auth.submitting : t.auth.submitRegister}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          {t.auth.hasAccount}{" "}
          <Link href="/login" className="font-semibold text-[#15803D] hover:underline">
            {t.nav.login}
          </Link>
        </p>
      </div>
    </div>
  );
}
