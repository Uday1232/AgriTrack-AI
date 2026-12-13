"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  MapPin,
  Stethoscope,
  UserCog,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { ConsultationRequestCard } from "@/components/expert/ConsultationRequestCard";
import {
  ApproveScheduleModal,
  CompleteAdviceModal,
} from "@/components/expert/DecisionAndAdviceModals";
import { ExpertProfileForm } from "@/components/expert/ExpertProfileForm";
import { PrintableDocumentModal } from "@/components/pdf/PrintableDocumentModal";
import { RatingModal } from "@/components/reviews/RatingModal";
import {
  ApiError,
  completeConsultation,
  decideConsultation,
  fetchCurrentUser,
  fetchExpertConsultations,
  fetchMyExpertProfile,
  submitReview,
  upsertMyExpertProfile,
} from "@/lib/api";
import { clearSession, getRoleHomePath, getToken, updateCachedUser } from "@/lib/auth";
import type {
  CompleteConsultationPayload,
  ConsultationResponse,
  ConsultationStatus,
  CreateReviewPayload,
  ExpertProfileResponse,
  UpsertExpertProfilePayload,
  UserSummary,
} from "@/lib/types";

type ExpertTab = "requests" | "profile";
type RequestFilter = "ALL" | "REQUESTED" | "APPROVED" | "COMPLETED" | "REJECTED";

const FILTER_OPTIONS: RequestFilter[] = [
  "ALL",
  "REQUESTED",
  "APPROVED",
  "COMPLETED",
  "REJECTED",
];

export default function ExpertDashboardPage() {
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<ExpertTab>("requests");
  const [statusFilter, setStatusFilter] = useState<RequestFilter>("ALL");
  const [consultations, setConsultations] = useState<ConsultationResponse[]>([]);
  const [profile, setProfile] = useState<ExpertProfileResponse | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [approvingTarget, setApprovingTarget] = useState<ConsultationResponse | null>(null);
  const [completingTarget, setCompletingTarget] = useState<ConsultationResponse | null>(null);
  const [ratingTarget, setRatingTarget] = useState<ConsultationResponse | null>(null);
  const [pdfConsultation, setPdfConsultation] = useState<ConsultationResponse | null>(null);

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
        if (me.role !== "EXPERT") {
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

  const loadConsultations = useCallback(
    async (filter: RequestFilter) => {
      const token = getToken();
      if (!token) return;
      const statusParam: ConsultationStatus | undefined =
        filter === "ALL" ? undefined : filter;
      const rows = await fetchExpertConsultations(token, statusParam);
      setConsultations(rows);
    },
    []
  );

  const loadExpertWorkspace = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoadingData(true);
    setErrorBanner(null);
    try {
      const profilePromise = fetchMyExpertProfile(token).catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 404) {
          return null;
        }
        throw err;
      });
      const [loadedProfile] = await Promise.all([
        profilePromise,
        loadConsultations(statusFilter),
      ]);
      setProfile(loadedProfile);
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
      setLoadingData(false);
    }
  }, [loadConsultations, router, statusFilter, t.consultations.feedback.loadError]);

  useEffect(() => {
    if (!authLoading && user) {
      void loadExpertWorkspace();
    }
  }, [authLoading, user, loadExpertWorkspace]);

  const handleSaveProfile = async (payload: UpsertExpertProfilePayload) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    const updated = await upsertMyExpertProfile(token, payload);
    setProfile(updated);
  };

  const handleConfirmApprove = async (
    consultationId: string,
    scheduledTimeIso: string | null
  ) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await decideConsultation(token, consultationId, {
      decision: "APPROVED",
      scheduledTime: scheduledTimeIso,
    });
    await loadConsultations(statusFilter);
  };

  const handleReject = async (consultation: ConsultationResponse) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    setBusyId(consultation.id);
    setErrorBanner(null);
    try {
      await decideConsultation(token, consultation.id, { decision: "REJECTED" });
      await loadConsultations(statusFilter);
    } catch (err) {
      setErrorBanner(
        err instanceof ApiError ? err.message : t.consultations.feedback.actionError
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCompleteAdvice = async (
    consultationId: string,
    payload: CompleteConsultationPayload
  ) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await completeConsultation(token, consultationId, payload);
    await loadConsultations(statusFilter);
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
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const ep = t.consultations.expertPortal;
  const locationText =
    user.district && user.state
      ? `${user.district}, ${user.state}`
      : user.state || user.district || t.dashboard.notSpecified;

  return (
    <section className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#15803D]">
                <Stethoscope className="h-3.5 w-3.5" />
                {ep.title}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
                <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                {locationText}
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-bold text-slate-900 sm:text-3xl">
              {t.dashboard.welcome}, {user.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{ep.subtitle}</p>
          </div>

          {/* Portal Tabs */}
          <div className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={() => setActiveTab("requests")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "requests"
                  ? "bg-[#15803D] text-white shadow-xs"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              {ep.tabs.requests}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                activeTab === "profile"
                  ? "bg-[#15803D] text-white shadow-xs"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              <UserCog className="h-4 w-4" />
              {ep.tabs.profile}
            </button>
          </div>
        </div>
      </div>

      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => void loadExpertWorkspace()}
            className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
          >
            {t.consultations.feedback.retry}
          </button>
        </div>
      )}

      {activeTab === "profile" ? (
        <ExpertProfileForm
          key={profile?.id ?? "new-profile"}
          initialProfile={profile}
          t={t}
          onSave={handleSaveProfile}
        />
      ) : (
        <>
          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2" role="tablist">
            {FILTER_OPTIONS.map((opt) => {
              const active = statusFilter === opt;
              const label =
                opt === "ALL" ? ep.filters.all : ep.filters[opt];
              return (
                <button
                  key={opt}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(opt)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-[#15803D] text-white shadow-xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {loadingData ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : consultations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <h2 className="text-base font-bold text-slate-900">{ep.emptyTitle}</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
                {ep.emptyDescription}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {consultations.map((item) => (
                <ConsultationRequestCard
                  key={item.id}
                  consultation={item}
                  viewerRole="EXPERT"
                  language={language}
                  t={t}
                  busy={busyId === item.id}
                  onApprove={(c) => setApprovingTarget(c)}
                  onReject={(c) => void handleReject(c)}
                  onComplete={(c) => setCompletingTarget(c)}
                  onRate={(c) => setRatingTarget(c)}
                  onExportPdf={(c) => setPdfConsultation(c)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {approvingTarget && (
        <ApproveScheduleModal
          consultation={approvingTarget}
          t={t}
          onClose={() => setApprovingTarget(null)}
          onConfirm={handleConfirmApprove}
        />
      )}

      {completingTarget && (
        <CompleteAdviceModal
          consultationId={completingTarget.id}
          issueTitle={completingTarget.issueTitle}
          t={t}
          onClose={() => setCompletingTarget(null)}
          onConfirm={handleCompleteAdvice}
        />
      )}

      {ratingTarget && (
        <RatingModal
          targetType="CONSULTATION"
          targetId={ratingTarget.id}
          recipientName={ratingTarget.farmerName}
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
