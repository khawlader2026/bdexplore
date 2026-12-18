import React, { createContext, useContext, useEffect, useState } from 'react';
import { toBengaliDigits } from '../data/districts';

export type AppLang = 'bn' | 'en';

interface LanguageContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
  tr: (bn: string, en: string) => string;
  num: (val: number | string) => string;
  formatCurrency: (bdt: number) => string;
}

const LANG_STORAGE_KEY = 'bd64_lang';

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'bn',
  setLang: () => {},
  toggleLang: () => {},
  tr: (bn) => bn,
  num: (v) => toBengaliDigits(v),
  formatCurrency: (bdt) => `৳${toBengaliDigits(bdt.toLocaleString('en-US'))}`,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlLang = params.get('lang');
      if (urlLang === 'en' || urlLang === 'bn') return urlLang;
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      // Ignore storage failures
    }
  }, [lang]);

  const setLang = (next: AppLang) => {
    setLangState(next);
  };

  const toggleLang = () => {
    setLangState((prev) => (prev === 'bn' ? 'en' : 'bn'));
  };

  const tr = (bn: string, en: string) => (lang === 'bn' ? bn : en);

  const num = (val: number | string) =>
    lang === 'bn' ? toBengaliDigits(val) : String(val);

  const formatCurrency = (bdt: number) =>
    lang === 'bn'
      ? `৳${toBengaliDigits(bdt.toLocaleString('en-US'))}`
      : `BDT ${bdt.toLocaleString('en-US')}`;

  return (
    <LanguageContext.Provider
      value={{ lang, setLang, toggleLang, tr, num, formatCurrency }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  return useContext(LanguageContext);
}
