import React, { createContext, useContext, useEffect, useState } from 'react';

export type BengalSeasonId =
  | 'grishma'
  | 'barsha'
  | 'sharat'
  | 'hemanta'
  | 'sheet'
  | 'basanta';

export interface BengalSeasonMeta {
  id: BengalSeasonId;
  nameBn: string;
  nameEn: string;
  monthsBn: string;
  monthsEn: string;
  swatch: string;
}

export const BENGAL_SEASONS: BengalSeasonMeta[] = [
  {
    id: 'grishma',
    nameBn: 'গ্রীষ্ম',
    nameEn: 'Summer',
    monthsBn: 'বৈশাখ – জ্যৈষ্ঠ',
    monthsEn: 'Apr – Jun',
    swatch: '#F59E0B',
  },
  {
    id: 'barsha',
    nameBn: 'বর্ষা',
    nameEn: 'Monsoon',
    monthsBn: 'আষাঢ় – শ্রাবণ',
    monthsEn: 'Jun – Aug',
    swatch: '#14B8A6',
  },
  {
    id: 'sharat',
    nameBn: 'শরৎ',
    nameEn: 'Autumn',
    monthsBn: 'ভাদ্র – আশ্বিন',
    monthsEn: 'Aug – Oct',
    swatch: '#38BDF8',
  },
  {
    id: 'hemanta',
    nameBn: 'হেমন্ত',
    nameEn: 'Late Autumn',
    monthsBn: 'কার্তিক – অগ্রহায়ণ',
    monthsEn: 'Oct – Dec',
    swatch: '#D97706',
  },
  {
    id: 'sheet',
    nameBn: 'শীত',
    nameEn: 'Winter',
    monthsBn: 'পৌষ – মাঘ',
    monthsEn: 'Dec – Feb',
    swatch: '#2DD4BF',
  },
  {
    id: 'basanta',
    nameBn: 'বসন্ত',
    nameEn: 'Spring',
    monthsBn: 'ফাল্গুন – চৈত্র',
    monthsEn: 'Feb – Apr',
    swatch: '#10B981',
  },
];

export function detectCurrentBengalSeason(date = new Date()): BengalSeasonId {
  const m = date.getMonth() + 1; // 1..12
  if (m === 4 || m === 5) return 'grishma';
  if (m === 6 || m === 7) return 'barsha';
  if (m === 8 || m === 9) return 'sharat';
  if (m === 10 || m === 11) return 'hemanta';
  if (m === 12 || m === 1) return 'sheet';
  return 'basanta';
}

interface SeasonThemeContextValue {
  season: BengalSeasonId;
  setSeason: (season: BengalSeasonId) => void;
  meta: BengalSeasonMeta;
}

const STORAGE_KEY = 'bd64_season_theme';

const SeasonThemeContext = createContext<SeasonThemeContextValue>({
  season: 'sheet',
  setSeason: () => {},
  meta: BENGAL_SEASONS[4],
});

export const SeasonThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [season, setSeasonState] = useState<BengalSeasonId>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as BengalSeasonId | null;
      if (saved && BENGAL_SEASONS.some((s) => s.id === saved)) return saved;
    } catch {
      // Ignore storage errors
    }
    return detectCurrentBengalSeason();
  });

  useEffect(() => {
    document.documentElement.dataset.season = season;
    try {
      localStorage.setItem(STORAGE_KEY, season);
    } catch {
      // Ignore storage errors
    }
  }, [season]);

  const meta = BENGAL_SEASONS.find((s) => s.id === season) ?? BENGAL_SEASONS[4];

  return (
    <SeasonThemeContext.Provider value={{ season, setSeason: setSeasonState, meta }}>
      {children}
    </SeasonThemeContext.Provider>
  );
};

export function useSeasonTheme() {
  return useContext(SeasonThemeContext);
}
