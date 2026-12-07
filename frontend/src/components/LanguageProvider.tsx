"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { dictionaries, type Dictionary } from "@/lib/i18n";
import type { LanguagePreference } from "@/lib/types";

interface LanguageContextValue {
  language: LanguagePreference;
  setLanguage: (lang: LanguagePreference) => void;
  t: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const STORAGE_KEY = "agritrack_lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguagePreference>("EN");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "EN" || saved === "MR") {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: LanguagePreference) => {
    setLanguageState(lang);
    localStorage.setItem(STORAGE_KEY, lang);
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: dictionaries[language],
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
