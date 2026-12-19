import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, MapPin, Sparkles } from 'lucide-react';
import type { District } from '../data/types';
import { BANGLADESH_FESTIVALS, type FestivalCategory } from '../data/festivals';
import { useLanguage } from '../lib/i18n';

interface FestivalGuideSectionProps {
  districts: District[];
  onSelectDistrict: (district: District) => void;
}

export const FestivalGuideSection: React.FC<FestivalGuideSectionProps> = ({
  districts,
  onSelectDistrict,
}) => {
  const { lang, tr } = useLanguage();
  const [category, setCategory] = useState<FestivalCategory | 'all'>('all');

  const districtMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d])),
    [districts],
  );

  const visible = useMemo(
    () =>
      category === 'all'
        ? BANGLADESH_FESTIVALS
        : BANGLADESH_FESTIVALS.filter((f) => f.category === category),
    [category],
  );

  return (
    <section id="festivals-section" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div>
          <div className="text-xs text-amber-300 font-medium flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{tr('সংস্কৃতি ও লোকজ ঐতিহ্য', 'Culture & Heritage Calendar')}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mt-1 text-[#ECF5F1]">
            {tr('বাংলাদেশের উৎসব ও মেলা নির্দেশিকা', 'Festivals & Fairs of Bangladesh')}
          </h2>
          <p className="text-sm text-[#9CB3AA] mt-1">
            {tr(
              'সারা বছর কোন মাসে ও কোন জেলায় ঐতিহ্যবাহী উৎসব ও মেলা বসে তার সংক্ষিপ্ত নির্দেশিকা',
              'Discover iconic national, hill, heritage, and folk festivals throughout the year',
            )}
          </p>
        </div>

        <div className="well-3d rounded-xl p-1 inline-flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'all', bn: 'সব', en: 'All' },
              { id: 'national', bn: 'জাতীয়', en: 'National' },
              { id: 'hill', bn: 'পাহাড়ি', en: 'Hill Tracts' },
              { id: 'heritage', bn: 'ঐতিহ্য', en: 'Heritage' },
              { id: 'folk', bn: 'লোকজ', en: 'Folk' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                category === tab.id
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                  : 'text-[#9CB3AA] hover:text-[#ECF5F1]'
              }`}
            >
              {lang === 'bn' ? tab.bn : tab.en}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visible.map((fest) => {
          const target = districtMap.get(fest.districtId);
          return (
            <div
              key={fest.id}
              className="surface-3d rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-amber-300 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? fest.monthLabelBn : fest.monthLabelEn}</span>
                  </span>
                </div>
                <h3 className="text-base md:text-lg font-bold text-[#ECF5F1]">
                  {lang === 'bn' ? fest.titleBn : fest.titleEn}
                </h3>
                <p className="text-xs text-[#9CB3AA] leading-relaxed">
                  {lang === 'bn' ? fest.summaryBn : fest.summaryEn}
                </p>
              </div>

              <div className="pt-3 border-t border-emerald-400/12 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-[#9CB3AA] truncate">
                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">{fest.locationBn}</span>
                </span>
                {target && (
                  <button
                    type="button"
                    onClick={() => onSelectDistrict(target)}
                    className="text-emerald-300 hover:text-emerald-200 font-semibold inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{target.nameBn}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
