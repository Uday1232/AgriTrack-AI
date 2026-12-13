"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Sprout,
  UserCheck,
  Video,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { CompleteAdviceModal } from "@/components/expert/DecisionAndAdviceModals";
import { JitsiMeetingFrame } from "@/components/expert/JitsiMeetingFrame";
import {
  ApiError,
  completeConsultation,
  fetchCurrentUser,
  fetchVideoRoomAccess,
} from "@/lib/api";
import { clearSession, getRoleHomePath, getToken, updateCachedUser } from "@/lib/auth";
import type {
  CompleteConsultationPayload,
  UserSummary,
  VideoRoomAccessResponse,
} from "@/lib/types";

export default function ConsultationVideoCallPage() {
  const params = useParams<{ id: string }>();
  const consultationId = params?.id;
  const router = useRouter();
  const { language, syncLanguageIfUnset, t } = useLanguage();
  const initializedLanguageRef = useRef(false);

  const [user, setUser] = useState<UserSummary | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [room, setRoom] = useState<VideoRoomAccessResponse | null>(null);
  const [loadingRoom, setLoadingRoom] = useState(true);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [adviceModalOpen, setAdviceModalOpen] = useState(false);
  const [completedBanner, setCompletedBanner] = useState(false);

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
        if (me.role !== "FARMER" && me.role !== "EXPERT") {
          router.replace(getRoleHomePath(me.role));
          return;
        }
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

  const loadRoom = useCallback(async () => {
    if (!consultationId) return;
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    setLoadingRoom(true);
    setErrorDetail(null);
    try {
      const access = await fetchVideoRoomAccess(token, consultationId);
      setRoom(access);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace("/login");
        return;
      }
      setErrorDetail(
        err instanceof ApiError ? err.message : t.consultations.videoCall.unavailableDesc
      );
    } finally {
      setLoadingRoom(false);
    }
  }, [consultationId, router, t.consultations.videoCall.unavailableDesc]);

  useEffect(() => {
    if (!authLoading && user && consultationId) {
      void loadRoom();
    }
  }, [authLoading, user, consultationId, loadRoom]);

  const handleCompleteFromCall = async (
    targetId: string,
    payload: CompleteConsultationPayload
  ) => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    await completeConsultation(token, targetId, payload);
    setCompletedBanner(true);
  };

  if (authLoading || !user) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-6xl items-center justify-center px-4">
        <p className="text-sm font-medium text-slate-600">{t.dashboard.loading}</p>
      </div>
    );
  }

  const vc = t.consultations.videoCall;
  const backHref = user.role === "EXPERT" ? "/expert" : "/farmer/consultations";

  return (
    <section className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {vc.backToWorkspace}
        </Link>

        {user.role === "EXPERT" && room && !completedBanner && (
          <button
            type="button"
            onClick={() => setAdviceModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-[#D97706] shadow-xs transition hover:bg-amber-100"
          >
            <ClipboardCheck className="h-4 w-4" />
            {vc.endAndSaveAdvice}
          </button>
        )}
      </div>

      {completedBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#15803D]">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {vc.adviceSavedSuccess}
          </span>
          <Link href={backHref} className="underline">
            {vc.backToWorkspace}
          </Link>
        </div>
      )}

      {loadingRoom ? (
        <div className="h-[62vh] animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : !room || errorDetail ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-[#D97706]">
            <Video className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            {vc.unavailableTitle}
          </h1>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {errorDetail || vc.unavailableDesc}
          </p>
          <Link
            href={backHref}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white"
          >
            {vc.backToWorkspace}
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <JitsiMeetingFrame
              jitsiDomain={room.jitsiDomain}
              videoRoomId={room.videoRoomId}
              displayName={room.participantDisplayName}
              openInNewTabLabel={vc.openInNewTab}
            />
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#15803D]">
                <Video className="h-3.5 w-3.5" />
                {vc.title}
              </span>
              <h1 className="mt-2.5 text-lg font-bold text-slate-900">
                {room.issueTitle}
              </h1>

              <dl className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-xs">
                <div>
                  <dt className="flex items-center gap-1 text-slate-500">
                    <UserCheck className="h-3.5 w-3.5 text-[#15803D]" />
                    {vc.participantLabel}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {room.participantDisplayName} ({t.auth.roleOptions[room.participantRole]})
                  </dd>
                </div>

                {room.scheduledTime && (
                  <div>
                    <dt className="flex items-center gap-1 text-slate-500">
                      <Calendar className="h-3.5 w-3.5 text-[#D97706]" />
                      {t.consultations.scheduledTime}
                    </dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {new Intl.DateTimeFormat(language === "MR" ? "mr-IN" : "en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(room.scheduledTime))}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Sprout className="h-4 w-4 text-[#15803D]" />
                {vc.issueContextTitle}
              </h2>
              {room.linkedCrop ? (
                <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3 text-xs">
                  <p className="font-bold text-[#15803D]">
                    {room.linkedCrop.cropName}
                    {room.linkedCrop.variety ? ` (${room.linkedCrop.variety})` : ""}
                  </p>
                  <p className="mt-1 text-slate-700">
                    {room.linkedCrop.areaAcres} {t.farmer.kpis.acresUnit} ·{" "}
                    {t.farmer.statuses[room.linkedCrop.status]}
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    {room.linkedCrop.district}, {room.linkedCrop.state}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">{vc.noCropLinked}</p>
              )}
            </div>
          </aside>
        </div>
      )}

      {adviceModalOpen && room && (
        <CompleteAdviceModal
          consultationId={room.consultationId}
          issueTitle={room.issueTitle}
          t={t}
          onClose={() => setAdviceModalOpen(false)}
          onConfirm={handleCompleteFromCall}
        />
      )}
    </section>
  );
}
