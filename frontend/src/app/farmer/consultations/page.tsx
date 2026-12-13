"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  Languages,
  MapPin,
  Search,
  Stethoscope,
  Users,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { BookConsultationModal } from "@/components/expert/BookConsultationModal";
import { ConsultationRequestCard } from "@/components/expert/ConsultationRequestCard";
import { formatInr } from "@/components/farmer/formatters";
import { PrintableDocumentModal } from "@/components/pdf/PrintableDocumentModal";
import { RatingModal } from "@/components/reviews/RatingModal";
import { TrustBadge } from "@/components/reviews/TrustBadge";
import {
  ApiError,
  cancelConsultation,
  createConsultation,
  fetchCurrentUser,
  fetchExpertsDirectory,
  fetchFarmerConsultations,
  fetchFarmerCrops,
  submitReview,
} from "@/lib/api";
import { clearSession, getRoleHomePath, getToken, updateCachedUser } from "@/lib/auth";
import type {
  ConsultationResponse,
  CreateConsultationPayload,
  CreateReviewPayload,
  CropResponse,
  ExpertSummaryResponse,
  UserSummary,
} from "@/lib/types";

type GuidanceTab = "experts" | "mine";

export default function FarmerConsultationsPage() {
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<GuidanceTab>("experts");
  const [experts, setExperts] = useState<ExpertSummaryResponse[]>([]);
  const [consultations, setConsultations] = useState<ConsultationResponse[]>([]);
  const [crops, setCrops] = useState<CropResponse[]>([]);

  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedSpec, setSelectedSpec] = useState("");

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bookingExpert, setBookingExpert] = useState<ExpertSummaryResponse | null>(null);
  const [ratingTarget, setRatingTarget] = useState<ConsultationResponse | null>(null);
  const [pdfConsultation, setPdfConsultation] = useState<ConsultationResponse | null>(null);
  const [bookedBanner, setBookedBanner] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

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
        if (me.role !== "FARMER") {
          router.replace(getRoleHomePath(me.role));
          return;
        }
        if (!initializedLanguageRef.current) {
          initializedLanguageRef.current = true;
          setLanguage(me.preferredLanguage);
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
  }, [router, setLanguage]);

  const loadData = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setErrorBanner(null);
    try {
      const [expertsList, myConsultations, cropsList] = await Promise.all([
        fetchExpertsDirectory(
          token,
          selectedSpec || undefined,
          debouncedSearch || undefined
        ),
        fetchFarmerConsultations(token),
        fetchFarmerCrops(token),
      ]);
      setExperts(expertsList);
      setConsultations(myConsultations);
      setCrops(cropsList.crops);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace("/login");
        return;
      }
      setErrorBanner(
        err instanceof ApiError ? err.message : t.consultations.feedback.loadError
      );
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, router, selectedSpec, t.consultations.feedback.loadError]);

  useEffect(() => {
    if (!authLoading && user) {
      void loadData();
    }
  }, [authLoading, user, loadData]);

  const specializationOptions = useMemo(() => {
    const set = new Set<string>();
    experts.forEach((e) => set.add(e.specialization));
    if (selectedSpec) set.add(selectedSpec);
    return Array.from(set).sort();
  }, [experts, selectedSpec]);

  const handleBookConsultation = async (payload: CreateConsultationPayload) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await createConsultation(token, payload);
    setBookedBanner(true);
    setActiveTab("mine");
    await loadData();
  };

  const handleCancelConsultation = async (consultation: ConsultationResponse) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setBusyId(consultation.id);
    setErrorBanner(null);
    try {
      await cancelConsultation(token, consultation.id);
      await loadData();
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError ? err.message : t.consultations.feedback.actionError
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitReview = async (payload: CreateReviewPayload) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await submitReview(token, payload);
    if (payload.consultationId) {
      setConsultations((prev) =>
        prev.map((item) =>
          item.id === payload.consultationId
            ? { ...item, hasReviewedByCurrentUser: true }
            : item
        )
      );
    }
    await loadData();
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const fg = t.consultations.farmerGuidance;

  return (
    <section className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803D]">
              <Stethoscope className="h-3.5 w-3.5" />
              {fg.title}
            </span>
            <h1 className="mt-2.5 text-2xl font-bold text-slate-900 sm:text-3xl">
              {fg.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{fg.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("experts")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "experts"
                  ? "bg-[#15803D] text-white shadow-xs"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              <Users className="h-4 w-4" />
              {fg.tabs.findExperts}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("mine")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "mine"
                  ? "bg-[#15803D] text-white shadow-xs"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              {fg.tabs.myConsultations} ({consultations.length})
            </button>
          </div>
        </div>
      </div>

      {bookedBanner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#15803D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{fg.bookedSuccess}</span>
        </div>
      )}

      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {t.consultations.feedback.retry}
          </button>
        </div>
      )}

      {activeTab === "experts" ? (
        <>
          {/* Search & Specialization Filter */}
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={fg.searchPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <select
              value={selectedSpec}
              onChange={(e) => setSelectedSpec(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100"
            >
              <option value="">{fg.allSpecializations}</option>
              {specializationOptions.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : experts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
              {fg.emptyExperts}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {experts.map((expert) => (
                <article
                  key={expert.profileId}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-emerald-200 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-bold text-slate-900">
                            {expert.fullName}
                          </h2>
                          <TrustBadge
                            averageRating={expert.averageRating}
                            reviewCount={expert.reviewCount}
                            t={t}
                          />
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-[#15803D]">
                          {expert.specialization}
                        </p>
                      </div>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#15803D]">
                        {expert.consultationFee > 0
                          ? formatInr(expert.consultationFee, language)
                          : fg.freeLabel}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Award className="h-3.5 w-3.5 text-[#D97706]" />
                        {expert.qualification} · {expert.experienceYears}{" "}
                        {fg.experienceYearsUnit}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Languages className="h-3.5 w-3.5 text-[#15803D]" />
                        {expert.languagesSpoken}
                      </p>
                      {(expert.district || expert.state) && (
                        <p className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {[expert.district, expert.state].filter(Boolean).join(", ")}
                        </p>
                      )}
                    </div>

                    {expert.bio && (
                      <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-600">
                        {expert.bio}
                      </p>
                    )}

                    {expert.availableSlots.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#D97706]" />
                        {expert.availableSlots.map((slot) => (
                          <span
                            key={slot}
                            className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900"
                          >
                            {slot}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setBookedBanner(false);
                      setBookingExpert(expert);
                    }}
                    className="mt-4 w-full rounded-xl bg-[#15803D] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800"
                  >
                    {fg.requestGuidanceCta}
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      ) : consultations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <h2 className="text-base font-bold text-slate-900">
            {fg.emptyConsultations}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {fg.emptyConsultationsDesc}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {consultations.map((item) => (
            <ConsultationRequestCard
              key={item.id}
              consultation={item}
              viewerRole="FARMER"
              language={language}
              t={t}
              busy={busyId === item.id}
              onCancel={(c) => void handleCancelConsultation(c)}
              onRate={(c) => setRatingTarget(c)}
              onExportPdf={(c) => setPdfConsultation(c)}
            />
          ))}
        </div>
      )}

      {bookingExpert && (
        <BookConsultationModal
          expert={bookingExpert}
          crops={crops}
          t={t}
          onClose={() => setBookingExpert(null)}
          onSubmit={handleBookConsultation}
        />
      )}

      {ratingTarget && (
        <RatingModal
          targetType="CONSULTATION"
          targetId={ratingTarget.id}
          recipientName={ratingTarget.expertName}
          t={t}
          onClose={() => setRatingTarget(null)}
          onSubmit={handleSubmitReview}
        />
      )}

      {pdfConsultation && (
        <PrintableDocumentModal
          documentData={{
            kind: "CONSULTATION_ADVICE",
            consultation: pdfConsultation,
          }}
          initialLanguage={language}
          onClose={() => setPdfConsultation(null)}
        />
      )}
    </section>
  );
}
