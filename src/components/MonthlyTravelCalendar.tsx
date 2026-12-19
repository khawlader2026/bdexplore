import React, { useMemo, useState } from 'react';
import { CalendarDays, MapPin } from 'lucide-react';
import type { District } from '../data/types';
import { useLanguage } from '../lib/i18n';

interface MonthlyTravelCalendarProps {
  districts: District[];
  onSelectDistrict: (district: District) => void;
}

interface MonthGuide {
  index: number;
  labelBn: string;
  labelEn: string;
  seasonBn: string;
  vibeBn: string;
  vibeEn: string;
  districtIds: string[];
}

const MONTHS_GUIDE: MonthGuide[] = [
  {
    index: 0,
    labelBn: 'জানুয়ারি',
    labelEn: 'January',
    seasonBn: 'শীতকাল',
    vibeBn: 'সেন্টমার্টিন, সুন্দরবন, কক্সবাজার ও ঐতিহাসিক নিদর্শন ভ্রমণের সেরা মাস।',
    vibeEn: 'Peak calm seas, Sundarbans safaris, and crisp heritage explorations.',
    districtIds: ['coxs-bazar', 'khulna', 'bagerhat', 'patuakhali', 'bogura', 'naogaon'],
  },
  {
    index: 1,
    labelBn: 'ফেব্রুয়ারি',
    labelEn: 'February',
    seasonBn: 'শীত-বসন্ত',
    vibeBn: 'ফুলের মেলা, চা-বাগান, বইমেলা ও আরামদায়ক ভ্রমণের জন্য আদর্শ।',
    vibeEn: 'Spring blooms, Dhaka book fair, tea gardens, and mild pleasant days.',
    districtIds: ['dhaka', 'moulvibazar', 'sylhet', 'panchagarh', 'dinajpur', 'rajshahi'],
  },
  {
    index: 2,
    labelBn: 'মার্চ',
    labelEn: 'March',
    seasonBn: 'বসন্তকাল',
    vibeBn: 'শালবন ও পাহাড়ি উপত্যকায় পলাশ-শিমুলের রঙিন সৌন্দর্য।',
    vibeEn: 'Crimson palash & shimul blossoms across hills, rivers, and forests.',
    districtIds: ['tangail', 'rangamati', 'gazipur', 'narayanganj', 'kushtia', 'magura'],
  },
  {
    index: 3,
    labelBn: 'এপ্রিল',
    labelEn: 'April',
    seasonBn: 'বৈশাখ',
    vibeBn: 'পহেলা বৈশাখ ও পাহাড়ি বৈসাবি উৎসবের প্রাণবন্ত সময়।',
    vibeEn: 'Pohela Boishakh celebrations and vibrant Boishabi hill festivals.',
    districtIds: ['dhaka', 'rangamati', 'bandarban', 'khagrachhari', 'cumilla', 'brahmanbaria'],
  },
  {
    index: 4,
    labelBn: 'মে',
    labelEn: 'May',
    seasonBn: 'গ্রীষ্মকাল',
    vibeBn: 'রাজশাহী-চাঁপাইনবাবগঞ্জের আম উৎসব ও সবুজ চা-বাগান দেখার সময়।',
    vibeEn: 'Legendary mango season in Rajshahi and misty mornings in tea country.',
    districtIds: ['rajshahi', 'chapainawabganj', 'naogaon', 'habiganj', 'moulvibazar', 'chattogram'],
  },
  {
    index: 5,
    labelBn: 'জুন',
    labelEn: 'June',
    seasonBn: 'বর্ষাকাল',
    vibeBn: 'নতুন বর্ষায় ঝরনা জেগে ওঠে ও হাওরে জলরাশি ভরপুর হতে শুরু করে।',
    vibeEn: 'Early monsoon awakens waterfalls and fills the vast northern haors.',
    districtIds: ['sylhet', 'sunamganj', 'bandarban', 'chattogram', 'netrokona', 'kishoreganj'],
  },
  {
    index: 6,
    labelBn: 'জুলাই',
    labelEn: 'July',
    seasonBn: 'বর্ষাকাল',
    vibeBn: 'টাঙ্গুয়ার হাওরে হাউসবোট, রাতারগুল জলাবন ও ভাসমান পেয়ারা বাজারের সেরা সময়।',
    vibeEn: 'Prime season for Tanguar Haor houseboats, Ratargul swamp, and floating markets.',
    districtIds: ['sunamganj', 'sylhet', 'pirojpur', 'jhalokathi', 'barishal', 'netrokona'],
  },
  {
    index: 7,
    labelBn: 'আগস্ট',
    labelEn: 'August',
    seasonBn: 'বর্ষাকাল',
    vibeBn: 'মেঘের রাজ্য সাজেক, বিছানাকান্দি ও পান্থুমাইয়ের সবচেয়ে সজীব রূপ।',
    vibeEn: 'Lush emerald peaks in Sajek and roaring mountain streams in Sylhet.',
    districtIds: ['khagrachhari', 'rangamati', 'sylhet', 'sunamganj', 'kishoreganj', 'bhola'],
  },
  {
    index: 8,
    labelBn: 'সেপ্টেম্বর',
    labelEn: 'September',
    seasonBn: 'শরৎকাল',
    vibeBn: 'নদীতীরে কাশফুল, নীল আকাশ ও শান্ত পাহাড়ি মেঘের খেলা।',
    vibeEn: 'White kashful reeds along riverbanks under crisp azure autumn skies.',
    districtIds: ['dhaka', 'manikganj', 'chandpur', 'mymensingh', 'sirajganj', 'pabna'],
  },
  {
    index: 9,
    labelBn: 'অক্টোবর',
    labelEn: 'October',
    seasonBn: 'শরৎ-হেমন্ত',
    vibeBn: 'কাঞ্চনজঙ্ঘা দর্শনের সূচনা ও পাহাড়-সৈকতে আরামদায়ক ভ্রমণ।',
    vibeEn: 'Early Kanchenjunga visibility in Panchagarh and calm highland weather.',
    districtIds: ['panchagarh', 'thakurgaon', 'bandarban', 'rangamati', 'coxs-bazar', 'nilphamari'],
  },
  {
    index: 10,
    labelBn: 'নভেম্বর',
    labelEn: 'November',
    seasonBn: 'হেমন্তকাল',
    vibeBn: 'পঞ্চগড়ের তেঁতুলিয়া থেকে স্পষ্ট কাঞ্চনজঙ্ঘা ও সোনালি ধানক্ষেত।',
    vibeEn: 'Clear Himalayan vistas from Tetulia and golden harvest landscapes.',
    districtIds: ['panchagarh', 'bandarban', 'khagrachhari', 'satkhira', 'coxs-bazar', 'sylhet'],
  },
  {
    index: 11,
    labelBn: 'ডিসেম্বর',
    labelEn: 'December',
    seasonBn: 'শীতকাল',
    vibeBn: 'বছরের সেরা ভ্রমণ মৌসুম — সমুদ্র, সুন্দরবন, পাহাড় ও ঐতিহ্য ভ্রমণের মহোৎসব।',
    vibeEn: 'Peak nationwide travel season across coasts, mangroves, hills, and heritage.',
    districtIds: ['coxs-bazar', 'bandarban', 'khulna', 'bagerhat', 'patuakhali', 'moulvibazar'],
  },
];

export const MonthlyTravelCalendar: React.FC<MonthlyTravelCalendarProps> = ({
  districts,
  onSelectDistrict,
}) => {
  const { lang, tr } = useLanguage();
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(() => new Date().getMonth());

  const activeMonth = MONTHS_GUIDE[selectedMonthIdx] ?? MONTHS_GUIDE[0];

  const featuredDistricts = useMemo(() => {
    const map = new Map(districts.map((d) => [d.id, d]));
    return activeMonth.districtIds
      .map((id) => map.get(id))
      .filter((d): d is District => Boolean(d));
  }, [districts, activeMonth]);

  return (
    <section id="calendar-section" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div>
          <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>{tr('মাসভিত্তিক সেরা গন্তব্য', 'Monthly Travel Guide')}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mt-1 text-[#ECF5F1]">
            {tr('কোন মাসে কোন জেলায় ঘুরবেন?', 'Best Districts by Month')}
          </h2>
          <p className="text-sm text-[#9CB3AA] mt-1">
            {tr(
              'ষড়ঋতুর আবহাওয়া অনুযায়ী জানুয়ারি থেকে ডিসেম্বর — প্রতি মাসের সেরা ভ্রমণ গন্তব্য',
              'Pick a month to discover where Bangladesh shines brightest across all six seasons',
            )}
          </p>
        </div>
      </div>

      <div className="surface-3d rounded-2xl p-4 md:p-6 space-y-5">
        {/* 12-Month Selector Rail */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-1.5">
          {MONTHS_GUIDE.map((m) => {
            const isActive = m.index === selectedMonthIdx;
            const isCurrent = m.index === new Date().getMonth();
            return (
              <button
                key={m.index}
                type="button"
                onClick={() => setSelectedMonthIdx(m.index)}
                className={`px-2 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer text-center ${
                  isActive
                    ? 'btn-3d-emerald text-white'
                    : isCurrent
                      ? 'bg-amber-500/15 border border-amber-400/45 text-amber-200'
                      : 'well-3d text-[#9CB3AA] hover:text-[#ECF5F1]'
                }`}
              >
                {lang === 'bn' ? m.labelBn : m.labelEn.slice(0, 3)}
              </button>
            );
          })}
        </div>

        {/* Active Month Highlights */}
        <div className="well-3d rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-xs text-amber-300 font-medium">
              {lang === 'bn' ? `${activeMonth.labelBn} · ${activeMonth.seasonBn}` : activeMonth.labelEn}
            </div>
            <p className="text-sm md:text-base text-[#ECF5F1] mt-1">
              {lang === 'bn' ? activeMonth.vibeBn : activeMonth.vibeEn}
            </p>
          </div>
          {selectedMonthIdx === new Date().getMonth() && (
            <span className="text-xs text-emerald-300 font-semibold whitespace-nowrap shrink-0">
              {tr('চলতি মাসের সুপারিশ', 'This Month')}
            </span>
          )}
        </div>

        {/* Recommended Districts Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {featuredDistricts.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDistrict(d)}
              className="text-left rounded-xl well-3d hover:border-emerald-400/45 p-4 transition-all cursor-pointer group flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-base font-bold text-[#ECF5F1] group-hover:text-emerald-300 transition-colors">
                    {lang === 'bn' ? d.nameBn : d.nameEn}
                  </div>
                  <div className="text-xs text-[#9CB3AA]">
                    {lang === 'bn' ? d.divisionBn : d.division}
                  </div>
                </div>
                <MapPin className="w-4 h-4 text-emerald-400/80 shrink-0 mt-0.5" />
              </div>
              <p className="text-xs text-[#9CB3AA] line-clamp-2 leading-relaxed">
                {d.taglineBn}
              </p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
