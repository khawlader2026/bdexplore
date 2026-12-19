import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import type { District } from '../data/types';
import type { TravelDiaryEntry } from './TravelDiaryModal';
import { useLanguage } from '../lib/i18n';

interface TravelTimelineSectionProps {
  districts: District[];
  visitedIds: Set<string>;
  onSelectDistrict: (district: District) => void;
}

const DIARY_STORAGE_KEY = 'bd64_travel_diary';

function readDiaryEntries(): Record<string, TravelDiaryEntry> {
  try {
    const raw = localStorage.getItem(DIARY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TravelDiaryEntry>) : {};
  } catch {
    return {};
  }
}

export const TravelTimelineSection: React.FC<TravelTimelineSectionProps> = ({
  districts,
  visitedIds,
  onSelectDistrict,
}) => {
  const { lang, tr, num } = useLanguage();
  const [diaryMap, setDiaryMap] = useState<Record<string, TravelDiaryEntry>>(() => readDiaryEntries());

  useEffect(() => {
    setDiaryMap(readDiaryEntries());
    const onFocus = () => setDiaryMap(readDiaryEntries());
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [visitedIds]);

  const timelineItems = useMemo(() => {
    const visited = districts.filter((d) => visitedIds.has(d.id));
    return visited
      .map((d) => {
        const entry = diaryMap[d.id];
        return {
          district: d,
          date: entry?.date || '',
          note: entry?.note || '',
          photoDataUrl: entry?.photoDataUrl,
        };
      })
      .sort((a, b) => {
        if (a.date && b.date) return b.date.localeCompare(a.date);
        if (a.date) return -1;
        if (b.date) return 1;
        return a.district.nameBn.localeCompare(b.district.nameBn);
      });
  }, [districts, visitedIds, diaryMap]);

  return (
    <section id="timeline-section" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div>
          <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{tr('ক্রনোলজিক্যাল ভ্রমণ ইতিহাস', 'Chronological Journey')}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mt-1 text-[#ECF5F1]">
            {tr('আপনার ব্যক্তিগত ভ্রমণ টাইমলাইন', 'Personal Travel Timeline')}
          </h2>
          <p className="text-sm text-[#9CB3AA] mt-1">
            {tr(
              'ভ্রমণ ডায়েরির তারিখ অনুযায়ী আপনার পদচারণার ধারাবাহিক স্মৃতিরেখা',
              'A chronological view of every district stamped in your travel passport',
            )}
          </p>
        </div>
        <span className="text-xs font-mono-num text-amber-300 font-bold">
          {num(timelineItems.length)} {tr('টি ভ্রমণ স্মৃতি', 'Milestones')}
        </span>
      </div>

      {timelineItems.length === 0 ? (
        <div className="surface-3d rounded-2xl p-8 text-center text-sm text-[#9CB3AA]">
          {tr(
            'পাসপোর্ট সেকশনে ভ্রমণকৃত জেলায় স্ট্যাম্প দিলে এখানে আপনার টাইমলাইন তৈরি হবে।',
            'Stamp districts in your Travel Passport to build your personal timeline.',
          )}
        </div>
      ) : (
        <div className="surface-3d rounded-2xl p-5 md:p-7">
          <div className="relative pl-6 border-l border-amber-400/30 space-y-5">
            {timelineItems.map(({ district, date, note, photoDataUrl }) => (
              <div key={district.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[29px] top-2 w-2.5 h-2.5 rounded-full bg-amber-300 ring-4 ring-[#081913]"
                />
                <button
                  type="button"
                  onClick={() => onSelectDistrict(district)}
                  className="w-full text-left well-3d hover:border-amber-400/45 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors cursor-pointer"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] text-amber-300/90 flex items-center gap-2">
                      <Calendar className="w-3 h-3" />
                      <span>{date || tr('তারিখ যুক্ত করা হয়নি', 'Date not added yet')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-300">{district.divisionBn}</span>
                    </div>
                    <div className="text-base font-bold text-[#ECF5F1] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{lang === 'bn' ? district.nameBn : district.nameEn}</span>
                    </div>
                    <p className="text-xs text-[#9CB3AA] line-clamp-2 leading-relaxed">
                      {note || district.taglineBn}
                    </p>
                  </div>

                  {photoDataUrl && (
                    <img
                      src={photoDataUrl}
                      alt={district.nameBn}
                      className="w-24 h-16 rounded-lg object-cover border border-amber-400/30 shrink-0"
                    />
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
