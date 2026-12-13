"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sprout } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { ApiError, loginUser } from "@/lib/api";
import { getRoleHomePath, saveSession } from "@/lib/auth";

export default function LoginPage() {
  const { t, syncLanguageIfUnset } = useLanguage();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const auth = await loginUser({ email, password });
      saveSession(auth);
      syncLanguageIfUnset(auth.user.preferredLanguage);
      router.push(getRoleHomePath(auth.user.role));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(t.auth.serverUnreachable);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-md items-center px-4 py-10">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2.5 text-[#15803D]">
          <Sprout className="h-6 w-6" />
          <span className="text-base font-bold">{t.brand}</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold text-slate-900">{t.auth.loginTitle}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.auth.loginSubtitle}</p>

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
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              {t.auth.email}
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              placeholder={t.auth.emailPlaceholder}
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              {t.auth.password}
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#15803D] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
          >
            {submitting ? t.auth.submitting : t.auth.submitLogin}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          {t.auth.noAccount}{" "}
          <Link href="/register" className="font-semibold text-[#15803D] hover:underline">
            {t.nav.register}
          </Link>
        </p>
      </div>
    </div>
  );
}
