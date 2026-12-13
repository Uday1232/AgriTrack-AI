"use client";

import React from "react";
import { Star } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

interface TrustBadgeProps {
  averageRating: number;
  reviewCount: number;
  t: Dictionary;
  className?: string;
}

export function TrustBadge({
  averageRating,
  reviewCount,
  t,
  className = "",
}: TrustBadgeProps) {
  if (!reviewCount || reviewCount <= 0) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 ${className}`}
      >
        {t.reviews.newBadge}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-[#D97706] ${className}`}
      title={`${averageRating.toFixed(1)} (${reviewCount} ${t.reviews.reviewsUnit})`}
    >
      <Star className="h-3.5 w-3.5 fill-[#D97706] text-[#D97706]" />
      <span>{averageRating.toFixed(1)}</span>
      <span className="font-medium text-amber-800">({reviewCount})</span>
    </span>
  );
}
