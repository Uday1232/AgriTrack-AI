"use client";

import React, { useState } from "react";
import { Star, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { Dictionary } from "@/lib/i18n";
import type { CreateReviewPayload } from "@/lib/types";

interface RatingModalProps {
  targetType: "CONSULTATION" | "TRADE";
  targetId: string;
  recipientName: string;
  t: Dictionary;
  onClose: () => void;
  onSubmit: (payload: CreateReviewPayload) => Promise<void>;
}

export function RatingModal({
  targetType,
  targetId,
  recipientName,
  t,
  onClose,
  onSubmit,
}: RatingModalProps) {
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const r = t.reviews.modal;
  const activeStars = hoverRating || rating;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (rating < 1 || rating > 5) {
      setError(r.validationRatingRequired);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        consultationId: targetType === "CONSULTATION" ? targetId : null,
        tradeRequestId: targetType === "TRADE" ? targetId : null,
        rating,
        comment: comment.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : r.submitError
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 bg-[#F8FAFC] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {targetType === "CONSULTATION" ? r.consultationTitle : r.tradeTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {r.subtitlePrefix} <span className="font-semibold text-slate-800">{recipientName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={r.cancel}
            className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {r.ratingLabel}
            </label>
            <div
              className="mt-2 flex items-center gap-2"
              role="radiogroup"
              aria-label={r.ratingLabel}
            >
              {[1, 2, 3, 4, 5].map((value) => {
                const filled = value <= activeStars;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={`${value} / 5`}
                    onMouseEnter={() => setHoverRating(value)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(value)}
                    className="rounded-lg p-1.5 transition hover:bg-amber-50 focus:outline-none focus:ring-2 focus:ring-amber-300"
                  >
                    <Star
                      className={`h-7 w-7 transition ${
                        filled
                          ? "fill-[#D97706] text-[#D97706]"
                          : "text-slate-300"
                      }`}
                    />
                  </button>
                );
              })}
              {rating > 0 && (
                <span className="ml-2 text-sm font-bold text-[#D97706]">
                  {rating}/5
                </span>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                {r.commentLabel}
              </label>
              <span className="text-[11px] text-slate-400">
                {comment.length}/500
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={r.commentPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#15803D] focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {r.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? r.submitting : r.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
