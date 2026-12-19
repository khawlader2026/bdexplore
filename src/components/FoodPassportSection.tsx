import React, { useMemo, useState } from 'react';
import { Check, Search, Utensils, X } from 'lucide-react';
import type { District, DivisionId } from '../data/types';
import { DIVISIONS } from '../data/divisions';
import { toBengaliDigits } from '../data/districts';
import { useLanguage } from '../lib/i18n';

interface FoodPassportSectionProps {
  districts: District[];
  foodTastedIds: Set<string>;
  onToggleFoodTasted: (districtId: string) => void;
  onSelectDistrict: (district: District) => void;
}

export const FoodPassportSection: React.FC<FoodPassportSectionProps> = ({
  districts,
  foodTastedIds,
  onToggleFoodTasted,
  onSelectDistrict,
}) => {
  const { lang, tr, num } = useLanguage();
  const [activeDiv, setActiveDiv] = useState<DivisionId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'tasted' | 'untasted'>('all');

  const tastedCount = foodTastedIds.size;
  const pct = Math.round((tastedCount / Math.max(1, districts.length)) * 100);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return districts.filter((d) => {
      if (activeDiv !== 'all' && d.division !== activeDiv) return false;
      const isTasted = foodTastedIds.has(d.id);
      if (filterMode === 'tasted' && !isTasted) return false;
      if (filterMode === 'untasted' && isTasted) return false;
      if (!q) return true;
      const foodNames = d.foods.map((f) => f.nameBn.toLowerCase()).join(' ');
      return (
        d.nameBn.includes(q) ||
        d.nameEn.toLowerCase().includes(q) ||
        foodNames.includes(q)
      );
    });
  }, [districts, activeDiv, filterMode, foodTastedIds, search]);

  return (
    <section id="food-passport-section" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div>
          <div className="text-xs text-amber-300 font-medium flex items-center gap-1.5">
            <Utensils className="w-3.5 h-3.5" />
            <span>{tr('৬৪ জেলার ঐতিহ্যবাহী রসনা তালিকা', '64-District Culinary Passport')}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mt-1 text-[#ECF5F1]">
            {tr('ফুড পাসপোর্ট ও স্বাদ চেকলিস্ট', 'Traditional Food Tasting Checklist')}
          </h2>
          <p className="text-sm text-[#9CB3AA] mt-1">
            {tr(
              'বাংলাদেশের প্রতিটি জেলার বিখ্যাত স্থানীয় খাবার চেখে দেখুন ও আপনার ফুড পাসপোর্টে টিক দিন',
              'Check off iconic regional delicacies across all 64 districts as you taste them',
            )}
          </p>
        </div>

        <div className="well-3d rounded-xl px-4 py-2.5 text-right shrink-0">
          <div className="text-[11px] text-[#9CB3AA]">
            {tr('স্বাদ নেওয়া সম্পন্ন', 'Districts Tasted')}
          </div>
          <div className="text-lg font-bold font-mono-num text-amber-300">
            {num(tastedCount)} / {num(districts.length)}{' '}
            <span className="text-xs font-normal text-emerald-400">({num(pct)}%)</span>
          </div>
        </div>
      </div>

      {/* Progress Track & Filters */}
      <div className="surface-3d rounded-2xl p-4 md:p-5 space-y-4">
        <div className="w-full h-2.5 rounded-full well-3d overflow-hidden p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-yellow-300 to-emerald-400 transition-all duration-500"
            style={{ width: `${Math.max(2, pct)}%` }}
          />
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#9CB3AA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr(
                'খাবার বা জেলা খুঁজুন (যেমন: দই, চমচম, মেজবান)...',
                'Search dish or district...',
              )}
              className="w-full pl-9 pr-8 py-2 rounded-xl well-3d text-xs text-[#ECF5F1] placeholder:text-[#9CB3AA]/60 focus:outline-none focus:border-amber-400/60"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={tr('অনুসন্ধান মুছুন', 'Clear search')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CB3AA] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="well-3d rounded-xl p-1 inline-flex items-center gap-1">
              {(
                [
                  { id: 'all', bn: 'সব', en: 'All' },
                  { id: 'tasted', bn: 'খাওয়া হয়েছে', en: 'Tasted' },
                  { id: 'untasted', bn: 'বাকি আছে', en: 'Remaining' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFilterMode(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    filterMode === m.id
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                      : 'text-[#9CB3AA] hover:text-[#ECF5F1]'
                  }`}
                >
                  {lang === 'bn' ? m.bn : m.en}
                </button>
              ))}
            </div>

            <select
              aria-label={tr('বিভাগ নির্বাচন', 'Filter by division')}
              value={activeDiv}
              onChange={(e) => setActiveDiv(e.target.value as DivisionId | 'all')}
              className="px-3 py-1.5 rounded-xl well-3d text-xs text-[#ECF5F1] bg-[#06110D] cursor-pointer focus:outline-none focus:border-amber-400/60"
            >
              <option value="all" className="bg-[#06110D]">
                {tr('সব বিভাগ (৬৪)', 'All Divisions (64)')}
              </option>
              {DIVISIONS.map((div) => (
                <option key={div.id} value={div.id} className="bg-[#06110D]">
                  {lang === 'bn' ? div.nameBn : div.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 max-h-[460px] overflow-y-auto pr-1">
          {visible.map((d) => {
            const primaryFood = d.foods[0];
            const isTasted = foodTastedIds.has(d.id);
            return (
              <div
                key={d.id}
                className={`rounded-xl border p-3.5 transition-all flex flex-col justify-between gap-2.5 ${
                  isTasted
                    ? 'bg-amber-950/35 border-amber-400/50 shadow-[0_4px_16px_-6px_rgba(251,191,36,0.28)]'
                    : 'well-3d hover:border-amber-400/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectDistrict(d)}
                    className="text-left min-w-0 cursor-pointer group"
                  >
                    <div className="text-sm font-bold text-[#ECF5F1] group-hover:text-amber-300 transition-colors line-clamp-1">
                      {primaryFood?.nameBn || d.nameBn}
                    </div>
                    <div className="text-[11px] text-[#9CB3AA] mt-0.5 truncate">
                      {lang === 'bn' ? `${d.nameBn} · ${d.divisionBn}` : `${d.nameEn} · ${d.division}`}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFoodTasted(d.id)}
                    aria-label={
                      isTasted
                        ? `${primaryFood?.nameBn || d.nameBn} আনমার্ক করুন`
                        : `${primaryFood?.nameBn || d.nameBn} স্বাদ নিয়েছি`
                    }
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      isTasted
                        ? 'bg-amber-400 text-[#1A1204]'
                        : 'border border-amber-400/35 bg-[#040B09] hover:border-amber-300'
                    }`}
                  >
                    {isTasted && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </button>
                </div>

                {primaryFood?.whereToTryBn && (
                  <p className="text-[11px] text-[#9CB3AA]/90 line-clamp-1">
                    {tr('কোথায় পাবেন:', 'Where:')} {primaryFood.whereToTryBn}
                  </p>
                )}

                {d.foods.length > 1 && (
                  <div className="text-[10px] text-emerald-300/80 line-clamp-1">
                    {tr('আরও:', 'Also:')} {d.foods.slice(1).map((f) => f.nameBn).join(', ')}
                    {' '}({toBengaliDigits(d.foods.length)})
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
