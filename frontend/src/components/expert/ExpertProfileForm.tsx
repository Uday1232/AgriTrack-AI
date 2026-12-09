"use client";

import React, { useState } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { Dictionary } from "@/lib/i18n";
import type {
  ExpertProfileResponse,
  UpsertExpertProfilePayload,
} from "@/lib/types";

interface ExpertProfileFormProps {
  initialProfile: ExpertProfileResponse | null;
  t: Dictionary;
  onSave: (payload: UpsertExpertProfilePayload) => Promise<void>;
}

export function ExpertProfileForm({
  initialProfile,
  t,
  onSave,
}: ExpertProfileFormProps) {
  const pf = t.consultations.expertPortal.profileForm;

  const [qualification, setQualification] = useState(
    initialProfile?.qualification ?? ""
  );
  const [specialization, setSpecialization] = useState(
    initialProfile?.specialization ?? ""
  );
  const [experienceYears, setExperienceYears] = useState(
    String(initialProfile?.experienceYears ?? 0)
  );
  const [languagesSpoken, setLanguagesSpoken] = useState(
    initialProfile?.languagesSpoken ?? "English, Marathi"
  );
  const [consultationFee, setConsultationFee] = useState(
    String(initialProfile?.consultationFee ?? 0)
  );
  const [bio, setBio] = useState(initialProfile?.bio ?? "");
  const [slotsText, setSlotsText] = useState(
    initialProfile?.availableSlots.join(", ") ?? "10:00 AM - 12:00 PM, 04:00 PM - 06:00 PM"
  );
  const [acceptingRequests, setAcceptingRequests] = useState(
    initialProfile?.isAcceptingRequests ?? true
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSavedBanner(false);

    const parsedExp = Number(experienceYears);
    const parsedFee = Number(consultationFee);

    if (!Number.isInteger(parsedExp) || parsedExp < 0) {
      setError(t.farmer.form.validation.nonNegativeNumber);
      return;
    }
    if (!Number.isFinite(parsedFee) || parsedFee < 0) {
      setError(t.farmer.form.validation.nonNegativeNumber);
      return;
    }

    const availableSlots = slotsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await onSave({
        qualification: qualification.trim(),
        specialization: specialization.trim(),
        experienceYears: parsedExp,
        languagesSpoken: languagesSpoken.trim(),
        bio: bio.trim() || null,
        availableSlots,
        isAcceptingRequests: acceptingRequests,
        consultationFee: parsedFee,
      });
      setSavedBanner(true);
    } catch (err) {
      if (err instanceof ApiError) {
        const firstField = err.fieldErrors
          ? Object.values(err.fieldErrors)[0]
          : undefined;
        setError(firstField || err.message);
      } else {
        setError(t.consultations.feedback.actionError);
      }
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-emerald-100";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-slate-900">{pf.title}</h2>
        <p className="mt-1 text-sm text-slate-600">{pf.subtitle}</p>
      </div>

      {!initialProfile && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {pf.createNotice}
        </div>
      )}

      {savedBanner && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-[#15803D]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{pf.savedSuccess}</span>
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {pf.qualification} *
            </label>
            <input
              type="text"
              required
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
              placeholder={pf.qualificationPlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {pf.specialization} *
            </label>
            <input
              type="text"
              required
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              placeholder={pf.specializationPlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {pf.experienceYears} *
            </label>
            <input
              type="number"
              min="0"
              max="80"
              required
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {pf.languagesSpoken} *
            </label>
            <input
              type="text"
              required
              value={languagesSpoken}
              onChange={(e) => setLanguagesSpoken(e.target.value)}
              placeholder={pf.languagesPlaceholder}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {pf.consultationFee}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={consultationFee}
              onChange={(e) => setConsultationFee(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {pf.availableSlots}
            </label>
            <input
              type="text"
              value={slotsText}
              onChange={(e) => setSlotsText(e.target.value)}
              placeholder={pf.availableSlotsPlaceholder}
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-slate-500">{pf.availableSlotsHelp}</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">{pf.bio}</label>
          <textarea
            rows={3}
            maxLength={2000}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={pf.bioPlaceholder}
            className={inputClass}
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-sm font-medium text-slate-800">
          <input
            type="checkbox"
            checked={acceptingRequests}
            onChange={(e) => setAcceptingRequests(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#15803D] focus:ring-[#15803D]"
          />
          <span>{pf.acceptingRequests}</span>
        </label>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? pf.saving : pf.saveProfile}
          </button>
        </div>
      </form>
    </div>
  );
}
