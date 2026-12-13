"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Handshake,
  Stethoscope,
  TrendingUp,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { NotificationItemResponse, NotificationType } from "@/lib/types";

const POLL_INTERVAL_MS = 30_000;

function formatRelativeTime(
  isoTimestamp: string,
  t: ReturnType<typeof useLanguage>["t"]
): string {
  const createdMs = new Date(isoTimestamp).getTime();
  if (Number.isNaN(createdMs)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - createdMs) / 1000));
  if (diffSec < 60) return t.notifications.justNow;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}${t.notifications.minutesAgoSuffix}`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}${t.notifications.hoursAgoSuffix}`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}${t.notifications.daysAgoSuffix}`;
}

function NotificationTypeIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case "PRICE_ALERT":
      return (
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-[#D97706]">
          <TrendingUp className="h-4 w-4" />
        </span>
      );
    case "TRADE_OFFER":
    case "TRADE_UPDATE":
      return (
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-[#15803D]">
          <Handshake className="h-4 w-4" />
        </span>
      );
    case "CONSULTATION_UPDATE":
      return (
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
          <Stethoscope className="h-4 w-4" />
        </span>
      );
  }
}

export function NotificationBell() {
  const { t } = useLanguage();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItemResponse[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);

  const loadInbox = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetchNotifications(token, false);
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // Quiet failure for background polling; interactive actions still work cleanly
    }
  }, []);

  useEffect(() => {
    void loadInbox();

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadInbox();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void loadInbox();
      }
    };

    const handleRefreshEvent = () => {
      void loadInbox();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("agritrack:notifications-refresh", handleRefreshEvent);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("agritrack:notifications-refresh", handleRefreshEvent);
    };
  }, [loadInbox]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleToggleDropdown = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      void loadInbox();
    }
  };

  const handleNotificationClick = async (item: NotificationItemResponse) => {
    const token = getToken();
    if (!item.read && token) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await markNotificationRead(token, item.id);
      } catch {
        void loadInbox();
      }
    }

    setOpen(false);
    if (item.linkPath) {
      router.push(item.linkPath);
    }
  };

  const handleMarkAllRead = async () => {
    const token = getToken();
    if (!token || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      const updated = await markAllNotificationsRead(token);
      setNotifications(updated.notifications);
      setUnreadCount(updated.unreadCount);
    } catch {
      void loadInbox();
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggleDropdown}
        aria-label={t.notifications.bellAriaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 inline-flex min-w-[1.15rem] items-center justify-center rounded-full bg-[#D97706] px-1 py-0.5 text-[10px] font-bold leading-none text-white shadow-xs">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t.notifications.title}
          className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-slate-200 bg-[#F8FAFC] px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                {t.notifications.title}
              </h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-[#15803D]">
                  {unreadCount} {t.notifications.unreadLabel}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                disabled={markingAll}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#15803D] transition hover:bg-emerald-50 disabled:opacity-60"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {markingAll ? t.notifications.markingAll : t.notifications.markAllRead}
              </button>
            )}
          </div>

          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-[#15803D]">
                  <Bell className="h-5 w-5" />
                </div>
                <p className="mt-2.5 text-sm font-semibold text-slate-900">
                  {t.notifications.emptyTitle}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {t.notifications.emptyDesc}
                </p>
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  onClick={() => void handleNotificationClick(item)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${
                    !item.read ? "bg-emerald-50/45" : "bg-white"
                  }`}
                >
                  <NotificationTypeIcon type={item.notificationType} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs leading-snug ${
                          !item.read
                            ? "font-bold text-slate-900"
                            : "font-semibold text-slate-700"
                        }`}
                      >
                        {item.title}
                      </p>
                      {!item.read && (
                        <span
                          className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#D97706]"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                      {item.message}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-slate-400">
                      {formatRelativeTime(item.createdAt, t)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
