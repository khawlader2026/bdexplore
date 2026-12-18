import React from 'react';
import { BENGAL_SEASONS, useSeasonTheme } from '../lib/seasonTheme';
import { useLanguage } from '../lib/i18n';

export const SeasonSwitcher: React.FC = () => {
  const { season, setSeason } = useSeasonTheme();
  const { lang, tr } = useLanguage();

  return (
    <div
      className="well-3d rounded-xl p-1 inline-flex items-center gap-0.5 overflow-x-auto max-w-full"
      role="group"
      aria-label={tr('বাংলাদেশের ষড়ঋতু থিম নির্বাচন করুন', 'Select Bengal season accent theme')}
    >
      <span className="text-[11px] text-[#9CB3AA] px-2 shrink-0 hidden sm:inline">
        {tr('ঋতু:', 'Season:')}
      </span>
      {BENGAL_SEASONS.map((s) => {
        const active = season === s.id;
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => setSeason(s.id)}
            title={`${lang === 'bn' ? s.nameBn : s.nameEn} (${lang === 'bn' ? s.monthsBn : s.monthsEn})`}
            aria-pressed={active}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              active
                ? 'bg-white/10 text-[#ECF5F1] border border-white/20 shadow-sm'
                : 'text-[#9CB3AA] hover:text-[#ECF5F1] border border-transparent'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: s.swatch,
                boxShadow: active ? `0 0 8px ${s.swatch}` : 'none',
              }}
              aria-hidden="true"
            />
            <span>{lang === 'bn' ? s.nameBn : s.nameEn}</span>
          </button>
        );
      })}
    </div>
  );
};
