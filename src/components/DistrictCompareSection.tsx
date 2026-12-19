import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BedDouble, Bus, GitCompare, MapPin, Plus, Route, Utensils, X } from 'lucide-react';
import type { District } from '../data/types';
import { computeRouteEstimate, type OriginPoint } from '../lib/geoDistance';
import { useLanguage } from '../lib/i18n';

interface DistrictCompareSectionProps {
  districts: District[];
  origin: OriginPoint;
  tripDistrictIds: string[];
  onInspectDistrict: (district: District) => void;
  onToggleTripDistrict: (districtId: string) => void;
}

export const DistrictCompareSection: React.FC<DistrictCompareSectionProps> = ({
  districts,
  origin,
  tripDistrictIds,
  onInspectDistrict,
  onToggleTripDistrict,
}) => {
  const { lang, tr, num, formatCurrency } = useLanguage();
  const [compareIds, setCompareIds] = useState<string[]>(['coxs-bazar', 'sylhet', 'bandarban']);
  const [pickerId, setPickerId] = useState<string>('sunamganj');

  const compared = useMemo(() => {
    const map = new Map(districts.map((d) => [d.id, d]));
    return compareIds.map((id) => map.get(id)).filter((d): d is District => Boolean(d));
  }, [districts, compareIds]);

  const handleReplace = (index: number, nextId: string) => {
    setCompareIds((prev) => {
      const copy = [...prev];
      copy[index] = nextId;
      return copy;
    });
  };

  const handleAdd = () => {
    if (compareIds.length >= 3 || compareIds.includes(pickerId)) return;
    setCompareIds((prev) => [...prev, pickerId]);
  };

  const handleRemove = (id: string) => {
    if (compareIds.length <= 2) return;
    setCompareIds((prev) => prev.filter((item) => item !== id));
  };

  const getTerrainLabel = (d: District) => {
    if (d.elevationLevel === 3) return tr('পাহাড়ি অঞ্চল', 'Highlands / Hills');
    if (d.elevationLevel === 1) return tr('উপকূলীয় ও ব-দ্বীপ', 'Coastal / Delta');
    return tr('সমভূমি ও নদীমাতৃক', 'Plains & Rivers');
  };

  return (
    <section id="compare-section" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div>
          <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
            <GitCompare className="w-3.5 h-3.5" />
            <span>{tr('স্মার্ট গন্তব্য তুলনা', 'Side-by-Side Comparison')}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mt-1 text-[#ECF5F1]">
            {tr('পাশাপাশি জেলা তুলনা করুন', 'Compare Districts Side by Side')}
          </h2>
          <p className="text-sm text-[#9CB3AA] mt-1">
            {tr(
              `${origin.labelBn} থেকে দূরত্ব, সময়, আবাসন খরচ, দর্শনীয় স্থান ও খাবারের তুলনা করে পরের গন্তব্য বেছে নিন`,
              `Compare distance from ${origin.labelEn}, stay cost, landmarks, and food for up to 3 districts`,
            )}
          </p>
        </div>

        {compareIds.length < 3 && (
          <div className="flex items-center gap-2">
            <select
              aria-label={tr('তুলনায় জেলা যোগ করুন', 'Add district to compare')}
              value={pickerId}
              onChange={(e) => setPickerId(e.target.value)}
              className="px-3 py-2 rounded-xl well-3d text-xs text-[#ECF5F1] bg-[#06110D] cursor-pointer focus:outline-none focus:border-emerald-400"
            >
              {districts.map((d) => (
                <option key={d.id} value={d.id} className="bg-[#06110D]">
                  {lang === 'bn' ? `${d.nameBn} (${d.divisionBn})` : `${d.nameEn} (${d.division})`}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAdd}
              className="px-3.5 py-2 rounded-xl btn-3d-surface text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('যুক্ত করুন', 'Add')}</span>
            </button>
          </div>
        )}
      </div>

      <div
        className={`grid grid-cols-1 gap-4 ${
          compared.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
        }`}
      >
        {compared.map((d, idx) => {
          const est = computeRouteEstimate(origin, d);
          const avgHotel =
            d.hotels.length > 0
              ? Math.round(
                  d.hotels.reduce((acc, h) => acc + h.pricePerNightBdt, 0) / d.hotels.length,
                )
              : 3200;
          const isInTrip = tripDistrictIds.includes(d.id);

          return (
            <div key={`${d.id}_${idx}`} className="surface-3d rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label={tr(`জেলা ${num(idx + 1)} নির্বাচন`, `Select district ${idx + 1}`)}
                    value={d.id}
                    onChange={(e) => handleReplace(idx, e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl well-3d text-sm font-bold text-[#ECF5F1] bg-[#06110D] cursor-pointer focus:outline-none focus:border-emerald-400"
                  >
                    {districts.map((opt) => (
                      <option key={opt.id} value={opt.id} className="bg-[#06110D]">
                        {lang === 'bn' ? `${opt.nameBn} (${opt.divisionBn})` : `${opt.nameEn} (${opt.division})`}
                      </option>
                    ))}
                  </select>
                  {compared.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemove(d.id)}
                      aria-label={tr('সরিয়ে ফেলুন', 'Remove column')}
                      className="w-8 h-8 rounded-lg well-3d flex items-center justify-center text-[#9CB3AA] hover:text-rose-300 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="text-xs text-[#9CB3AA] line-clamp-2 min-h-[34px]">
                  {d.taglineBn}
                </div>

                <div className="divide-y divide-emerald-400/12 text-xs">
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#9CB3AA]">{tr('বিভাগ ও ভূপ্রকৃতি', 'Division & Terrain')}</span>
                    <span className="font-semibold text-[#ECF5F1] text-right">
                      {lang === 'bn' ? d.divisionBn : d.division} · {getTerrainLabel(d)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#9CB3AA] inline-flex items-center gap-1">
                      <Bus className="w-3.5 h-3.5 text-sky-400" />
                      {tr('দূরত্ব ও সময়', 'Distance & Time')}
                    </span>
                    <span className="font-mono-num font-semibold text-emerald-300 text-right">
                      {num(est.distanceKm)} {tr('কিমি', 'km')} · {lang === 'bn' ? est.durationBn : est.durationEn}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#9CB3AA] inline-flex items-center gap-1">
                      <BedDouble className="w-3.5 h-3.5 text-amber-400" />
                      {tr('গড় হোটেল ভাড়া', 'Avg Stay / Night')}
                    </span>
                    <span className="font-mono-num font-semibold text-amber-300">
                      {formatCurrency(avgHotel)}
                    </span>
                  </div>
                  <div className="py-2.5 space-y-1">
                    <div className="text-[#9CB3AA] inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{tr('শীর্ষ দর্শনীয় স্থান', 'Top Attractions')}</span>
                    </div>
                    <div className="text-[#ECF5F1] line-clamp-2 leading-relaxed">
                      {d.attractions.map((a) => a.nameBn).join(' · ')}
                    </div>
                  </div>
                  <div className="py-2.5 space-y-1">
                    <div className="text-[#9CB3AA] inline-flex items-center gap-1">
                      <Utensils className="w-3.5 h-3.5 text-amber-300" />
                      <span>{tr('বিখ্যাত খাবার', 'Famous Foods')}</span>
                    </div>
                    <div className="text-[#ECF5F1] line-clamp-2 leading-relaxed">
                      {d.foods.map((f) => f.nameBn).join(' · ')}
                    </div>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#9CB3AA]">{tr('নদীসমূহ', 'Major Rivers')}</span>
                    <span className="text-[#ECF5F1] text-right truncate max-w-[180px]">
                      {d.riversBn.slice(0, 3).join(', ')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-emerald-400/12">
                <button
                  type="button"
                  onClick={() => onToggleTripDistrict(d.id)}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    isInTrip
                      ? 'bg-emerald-500/20 border border-emerald-400/45 text-emerald-300'
                      : 'well-3d text-[#9CB3AA] hover:text-emerald-300'
                  }`}
                >
                  <Route className="w-3.5 h-3.5" />
                  <span>{isInTrip ? tr('ট্রিপে আছে', 'In Trip') : tr('ট্রিপে যোগ', 'Add to Trip')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspectDistrict(d)}
                  className="py-2 px-3 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <span>{tr('বিস্তারিত', 'Details')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
