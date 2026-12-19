import React, { useMemo, useState } from 'react';
import {
  Route,
  Users,
  Calendar,
  Wallet,
  Copy,
  Check,
  BedDouble,
  Plus,
  X,
  Bus,
  Share2,
} from 'lucide-react';
import type { District, HotelOption } from '../data/types';
import { haversineKm, type OriginPoint } from '../lib/geoDistance';
import { useLanguage } from '../lib/i18n';

interface TripPlannerSectionProps {
  districts: District[];
  origin: OriginPoint;
  tripDistrictIds: string[];
  onToggleTripDistrict: (districtId: string) => void;
  onSetTripDistricts: (ids: string[]) => void;
  onBookHotel: (district: District, hotel: HotelOption) => void;
  onInspectDistrict: (district: District) => void;
}

type ComfortTier = 'budget' | 'standard' | 'premium';
type TransportPref = 'non_ac' | 'ac_coach' | 'train' | 'air';

const CURATED_ROUTES: Array<{
  id: string;
  titleBn: string;
  titleEn: string;
  days: number;
  ids: string[];
}> = [
  {
    id: 'sylhet-haor',
    titleBn: 'সিলেট ও সুনামগঞ্জ (চা-বাগান ও হাওর)',
    titleEn: 'Sylhet & Sunamganj (Tea & Haor)',
    days: 3,
    ids: ['sylhet', 'moulvibazar', 'sunamganj'],
  },
  {
    id: 'hill-tracts',
    titleBn: 'সাজেক, রাঙ্গামাটি ও বান্দরবান (মেঘ-পাহাড়)',
    titleEn: 'Sajek, Rangamati & Bandarban Hills',
    days: 4,
    ids: ['khagrachhari', 'rangamati', 'bandarban'],
  },
  {
    id: 'coastal-coral',
    titleBn: 'কক্সবাজার ও চট্টগ্রাম (সমুদ্র ও সৈকত)',
    titleEn: "Cox's Bazar & Chattogram Coast",
    days: 3,
    ids: ['chattogram', 'coxs-bazar'],
  },
  {
    id: 'sundarbans-heritage',
    titleBn: 'খুলনা ও বাগেরহাট (সুন্দরবন ও ষাটগম্বুজ)',
    titleEn: 'Khulna & Bagerhat (Sundarbans & Mosque City)',
    days: 3,
    ids: ['khulna', 'bagerhat'],
  },
  {
    id: 'north-heritage',
    titleBn: 'রাজশাহী, পাহাড়পুর ও বগুড়া (বরেন্দ্র ঐতিহ্য)',
    titleEn: 'Rajshahi, Paharpur & Bogura Heritage',
    days: 3,
    ids: ['rajshahi', 'naogaon', 'bogura'],
  },
];

export const TripPlannerSection: React.FC<TripPlannerSectionProps> = ({
  districts,
  origin,
  tripDistrictIds,
  onToggleTripDistrict,
  onSetTripDistricts,
  onBookHotel,
  onInspectDistrict,
}) => {
  const { lang, tr, num, formatCurrency } = useLanguage();
  const [travelers, setTravelers] = useState<number>(2);
  const [days, setDays] = useState<number>(3);
  const [tier, setTier] = useState<ComfortTier>('standard');
  const [transportMode, setTransportMode] = useState<TransportPref>('ac_coach');
  const [addDistrictId, setAddDistrictId] = useState<string>('coxs-bazar');
  const [copiedPlan, setCopiedPlan] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const selectedDistricts = useMemo(() => {
    const map = new Map(districts.map((d) => [d.id, d]));
    return tripDistrictIds
      .map((id) => map.get(id))
      .filter((d): d is District => Boolean(d));
  }, [districts, tripDistrictIds]);

  const budgetSummary = useMemo(() => {
    if (selectedDistricts.length === 0) {
      return {
        totalDistanceKm: 0,
        transportCost: 0,
        hotelCost: 0,
        foodAndEntryCost: 0,
        totalCost: 0,
        perPersonCost: 0,
        transportPct: 33,
        hotelPct: 34,
        foodPct: 33,
      };
    }

    const firstLegKm =
      origin.type === 'district' && origin.districtId === 'dhaka'
        ? selectedDistricts[0].transport.fromDhakaDistanceKm
        : Math.max(
            8,
            Math.round(
              haversineKm(
                origin.lat,
                origin.lng,
                selectedDistricts[0].lat,
                selectedDistricts[0].lng,
              ) * 1.28,
            ),
          );

    let intraHopKm = 0;
    for (let i = 1; i < selectedDistricts.length; i++) {
      intraHopKm += Math.max(
        18,
        Math.round(
          haversineKm(
            selectedDistricts[i - 1].lat,
            selectedDistricts[i - 1].lng,
            selectedDistricts[i].lat,
            selectedDistricts[i].lng,
          ) * 1.28,
        ),
      );
    }

    const totalDistanceKm = firstLegKm + intraHopKm;

    const transportPerKm =
      transportMode === 'non_ac'
        ? 2.8
        : transportMode === 'train'
          ? 3.2
          : transportMode === 'ac_coach'
            ? 5.2
            : 14.5;

    const localPerDay = tier === 'budget' ? 600 : tier === 'standard' ? 1200 : 2500;
    const transportPerPerson = Math.round(
      totalDistanceKm * 2 * transportPerKm + days * localPerDay,
    );
    const transportCost = Math.round(transportPerPerson * travelers);

    const avgNightlyBase =
      selectedDistricts.reduce(
        (acc, d) => acc + (d.hotels[0]?.pricePerNightBdt ?? 3500),
        0,
      ) / selectedDistricts.length;

    const tierMult = tier === 'budget' ? 0.6 : tier === 'standard' ? 1.0 : 1.7;
    const roomsNeeded = Math.max(1, Math.ceil(travelers / 2));
    const nights = Math.max(1, days - 1);
    const hotelCost = Math.round(avgNightlyBase * tierMult * roomsNeeded * nights);

    const foodPerPersonDay = tier === 'budget' ? 750 : tier === 'standard' ? 1350 : 2400;
    const foodAndEntryCost = Math.round(foodPerPersonDay * travelers * days);

    const totalCost = transportCost + hotelCost + foodAndEntryCost;
    const perPersonCost = Math.round(totalCost / Math.max(1, travelers));

    const safeTotal = Math.max(1, totalCost);
    const transportPct = Math.round((transportCost / safeTotal) * 100);
    const hotelPct = Math.round((hotelCost / safeTotal) * 100);
    const foodPct = Math.max(0, 100 - transportPct - hotelPct);

    return {
      totalDistanceKm,
      transportCost,
      hotelCost,
      foodAndEntryCost,
      totalCost,
      perPersonCost,
      transportPct,
      hotelPct,
      foodPct,
    };
  }, [selectedDistricts, origin, travelers, days, tier, transportMode]);

  const handleCopyItinerary = async () => {
    const names = selectedDistricts
      .map((d) => (lang === 'bn' ? d.nameBn : d.nameEn))
      .join(' → ');
    const text =
      lang === 'bn'
        ? `আমার বাংলাদেশ ভ্রমণ পরিকল্পনা: ${origin.labelBn} → ${names}\nসময়কাল: ${num(
            days,
          )} দিন · ভ্রমণকারী: ${num(travelers)} জন\nআনুমানিক মোট বাজেট: ${formatCurrency(
            budgetSummary.totalCost,
          )} (জনপ্রতি ${formatCurrency(budgetSummary.perPersonCost)})`
        : `Bangladesh Trip Plan: ${origin.labelEn} → ${names}\nDuration: ${days} days · Travelers: ${travelers}\nEstimated Total: ${formatCurrency(
            budgetSummary.totalCost,
          )} (${formatCurrency(budgetSummary.perPersonCost)} per person)`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedPlan(true);
      setTimeout(() => setCopiedPlan(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCopyShareLink = async () => {
    if (tripDistrictIds.length === 0) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('district');
    url.searchParams.set('trip', tripDistrictIds.join(','));
    if (origin.districtId && origin.districtId !== 'dhaka') {
      url.searchParams.set('origin', origin.districtId);
    }
    if (lang === 'en') url.searchParams.set('lang', 'en');
    const shareUrl = url.toString();

    try {
      if (navigator.share) {
        await navigator.share({
          title: tr('আমার বাংলাদেশ ট্রিপ রুট', 'My Bangladesh Trip Route'),
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2400);
      } catch {
        // Ignore
      }
    }
  };

  return (
    <section id="planner-section" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div>
          <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
            <Route className="w-3.5 h-3.5" />
            <span>{tr('স্মার্ট ট্রিপ ও বাজেট ক্যালকুলেটর', 'Smart Multi-District Trip & Budget Planner')}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mt-1 text-[#ECF5F1]">
            {tr('নিজের ভ্রমণ রুট ও বাজেট পরিকল্পনা করুন', 'Plan Your Route & Travel Budget')}
          </h2>
          <p className="text-sm text-[#9CB3AA] mt-1">
            {tr(
              `${origin.labelBn} থেকে যাত্রা শুরু করে জনপ্রিয় বা নিজস্ব রুট তৈরি করুন ও খরচ হিসাব করুন`,
              `Starting from ${origin.labelEn} — pick curated routes or build a custom multi-district itinerary`,
            )}
          </p>
        </div>
      </div>

      {/* Curated Popular Routes Rail */}
      <div className="well-3d rounded-2xl p-1.5 flex items-center gap-1.5 overflow-x-auto">
        {CURATED_ROUTES.map((route) => {
          const isMatch =
            route.ids.length === tripDistrictIds.length &&
            route.ids.every((id, idx) => tripDistrictIds[idx] === id);
          return (
            <button
              key={route.id}
              type="button"
              onClick={() => {
                onSetTripDistricts(route.ids);
                setDays(route.days);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                isMatch
                  ? 'btn-3d-emerald text-white'
                  : 'text-[#9CB3AA] hover:text-[#ECF5F1] hover:bg-white/5'
              }`}
            >
              {lang === 'bn' ? route.titleBn : route.titleEn}
            </button>
          );
        })}
      </div>

      {/* Main Split 3D Planner Panel */}
      <div className="surface-3d rounded-2xl p-5 md:p-7 grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Route Builder & Controls */}
        <div className="lg:col-span-7 space-y-5">
          <div>
            <div className="text-xs font-semibold text-[#ECF5F1] mb-2.5">
              {tr(
                `আপনার ভ্রমণ রুট (${num(selectedDistricts.length)}টি জেলা)`,
                `Your Route (${selectedDistricts.length} districts)`,
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl well-3d text-xs font-medium text-emerald-300">
                {lang === 'bn' ? `${origin.labelBn} (শুরু)` : `${origin.labelEn} (Start)`}
              </span>
              {selectedDistricts.map((d) => (
                <React.Fragment key={d.id}>
                  <span className="text-emerald-400/70 text-xs">→</span>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/65 border border-emerald-400/40 text-xs font-semibold text-emerald-300">
                    <button
                      type="button"
                      onClick={() => onInspectDistrict(d)}
                      className="hover:underline cursor-pointer"
                    >
                      {lang === 'bn' ? d.nameBn : d.nameEn}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleTripDistrict(d.id)}
                      aria-label={`${d.nameBn} রুট থেকে সরান`}
                      className="hover:text-rose-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </React.Fragment>
              ))}
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <select
                value={addDistrictId}
                onChange={(e) => setAddDistrictId(e.target.value)}
                aria-label="ভ্রমণ রুটে জেলা যুক্ত করুন"
                className="flex-1 max-w-xs px-3 py-2.5 rounded-xl well-3d text-xs text-[#ECF5F1] focus:outline-none focus:border-emerald-400"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id} className="bg-[#0B1713] text-[#ECF5F1]">
                    {lang === 'bn' ? `${d.nameBn} (${d.divisionBn})` : `${d.nameEn} (${d.division})`}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!tripDistrictIds.includes(addDistrictId)) {
                    onToggleTripDistrict(addDistrictId);
                  }
                }}
                className="px-3.5 py-2.5 rounded-xl btn-3d-surface text-xs font-medium text-emerald-300 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr('জেলা যোগ', 'Add Stop')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-emerald-400/15 text-xs">
            <div>
              <label className="font-semibold text-[#ECF5F1] flex items-center justify-between gap-1.5 mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{tr('ভ্রমণকারী', 'Travelers')}</span>
                </span>
                <span className="font-mono-num text-emerald-300">
                  {num(travelers)} {tr('জন', 'pax')}
                </span>
              </label>
              <input
                type="range"
                min={1}
                max={10}
                value={travelers}
                onChange={(e) => setTravelers(Number(e.target.value))}
                className="w-full slider-3d cursor-pointer"
              />
            </div>

            <div>
              <label className="font-semibold text-[#ECF5F1] flex items-center justify-between gap-1.5 mb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{tr('সময়কাল', 'Duration')}</span>
                </span>
                <span className="font-mono-num text-emerald-300">
                  {num(days)} {tr('দিন', 'days')} ({num(Math.max(1, days - 1))} {tr('রাত', 'nights')})
                </span>
              </label>
              <input
                type="range"
                min={1}
                max={7}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full slider-3d cursor-pointer"
              />
            </div>

            <div>
              <div className="font-semibold text-[#ECF5F1] flex items-center gap-1.5 mb-2">
                <Bus className="w-3.5 h-3.5 text-emerald-400" />
                <span>{tr('যাতায়াত মাধ্যম', 'Transport Mode')}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'non_ac', bn: 'নন-এসি বাস', en: 'Non-AC Bus' },
                    { id: 'ac_coach', bn: 'এসি কোচ', en: 'AC Coach' },
                    { id: 'train', bn: 'ট্রেন', en: 'Train' },
                    { id: 'air', bn: 'বিমান + গাড়ি', en: 'Flight + Car' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTransportMode(opt.id)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                      transportMode === opt.id
                        ? 'btn-3d-emerald text-white'
                        : 'well-3d text-[#9CB3AA] hover:text-[#ECF5F1]'
                    }`}
                  >
                    {lang === 'bn' ? opt.bn : opt.en}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#ECF5F1] flex items-center gap-1.5 mb-2">
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                <span>{tr('ভ্রমণ ধরন', 'Comfort Tier')}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'budget', bn: 'বাজেট', en: 'Budget' },
                    { id: 'standard', bn: 'ফ্যামিলি', en: 'Family' },
                    { id: 'premium', bn: 'রিসোর্ট', en: 'Resort' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTier(opt.id)}
                    className={`px-2 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                      tier === opt.id
                        ? 'btn-3d-emerald text-white'
                        : 'well-3d text-[#9CB3AA] hover:text-[#ECF5F1]'
                    }`}
                  >
                    {lang === 'bn' ? opt.bn : opt.en}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {selectedDistricts.length > 0 && (
            <div className="pt-5 border-t border-emerald-400/15 space-y-2.5">
              <div className="text-xs font-semibold text-[#ECF5F1]">
                {tr('প্রস্তাবিত ভ্রমণসূচি ও দর্শনীয় স্থান:', 'Suggested Stops & Highlights:')}
              </div>
              <div className="space-y-2">
                {selectedDistricts.map((d, idx) => (
                  <div
                    key={d.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs well-3d rounded-xl px-3.5 py-2.5"
                  >
                    <div>
                      <span className="font-semibold text-emerald-400">
                        {tr(`ধাপ ${num(idx + 1)} · ${d.nameBn}:`, `Stop ${idx + 1} · ${d.nameEn}:`)}
                      </span>{' '}
                      <span className="text-[#ECF5F1]">
                        {d.attractions.map((a) => a.nameBn).join(', ')}
                      </span>
                      <span className="text-[#9CB3AA]">
                        {' '}
                        — {tr('স্বাদ:', 'Taste:')} {d.foods[0]?.nameBn}
                      </span>
                    </div>
                    {d.hotels[0] && (
                      <button
                        type="button"
                        onClick={() => onBookHotel(d, d.hotels[0])}
                        className="text-emerald-400 font-semibold hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <BedDouble className="w-3.5 h-3.5" />
                        <span>{tr('হোটেল বুক', 'Book Stay')}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Elevated Budget Ledger Summary */}
        <div className="lg:col-span-5 well-3d rounded-2xl p-6 space-y-5 border-emerald-400/20">
          <div className="flex items-center justify-between gap-2 text-xs text-emerald-400 font-medium">
            <span>{tr('আনুমানিক ভ্রমণ বাজেট সারসংক্ষেপ', 'Estimated Trip Budget')}</span>
            <span className="font-mono-num">
              {tr(`দূরত্ব ~${num(budgetSummary.totalDistanceKm)} কিমি`, `Distance ~${budgetSummary.totalDistanceKm} km`)}
            </span>
          </div>

          <div>
            <div className="text-3xl md:text-4xl font-bold font-mono-num text-[#ECF5F1]">
              {formatCurrency(budgetSummary.totalCost)}
            </div>
            <div className="text-xs text-emerald-300/90 mt-1.5 font-mono-num">
              {tr('জনপ্রতি খরচ:', 'Per person:')} {formatCurrency(budgetSummary.perPersonCost)} ({num(travelers)}{' '}
              {tr('জন', 'pax')}, {num(days)} {tr('দিন', 'days')})
            </div>
          </div>

          {budgetSummary.totalCost > 0 && (
            <div className="space-y-2">
              <div className="w-full h-2.5 rounded-full bg-black/50 overflow-hidden flex gap-0.5">
                <div
                  className="bg-emerald-400 transition-all duration-300"
                  style={{ width: `${budgetSummary.transportPct}%` }}
                />
                <div
                  className="bg-amber-400 transition-all duration-300"
                  style={{ width: `${budgetSummary.hotelPct}%` }}
                />
                <div
                  className="bg-sky-400 transition-all duration-300"
                  style={{ width: `${budgetSummary.foodPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#9CB3AA]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-emerald-400" /> {tr('যাতায়াত', 'Transit')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-amber-400" /> {tr('আবাসন', 'Stay')}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-xs bg-sky-400" /> {tr('খাবার ও টিকেট', 'Food & Entry')}
                </span>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-emerald-400/15 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#9CB3AA]">{tr('আসা-যাওয়া ও লোকাল যাতায়াত', 'Intercity & Local Transit')}</span>
              <span className="font-mono-num font-semibold text-[#ECF5F1]">
                {formatCurrency(budgetSummary.transportCost)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#9CB3AA]">
                {tr(`আবাসন (${num(Math.max(1, days - 1))} রাত)`, `Accommodation (${Math.max(1, days - 1)} nights)`)}
              </span>
              <span className="font-mono-num font-semibold text-[#ECF5F1]">
                {formatCurrency(budgetSummary.hotelCost)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#9CB3AA]">{tr('স্থানীয় খাবার ও টিকেট', 'Local Cuisine & Tickets')}</span>
              <span className="font-mono-num font-semibold text-[#ECF5F1]">
                {formatCurrency(budgetSummary.foodAndEntryCost)}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-emerald-400/15 flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={selectedDistricts.length === 0}
              onClick={handleCopyItinerary}
              className="flex-1 py-2.5 px-3.5 rounded-xl btn-3d-emerald disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copiedPlan ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedPlan ? tr('প্ল্যান কপি!', 'Copied!') : tr('বাজেট কপি', 'Copy Plan')}</span>
            </button>
            <button
              type="button"
              disabled={selectedDistricts.length === 0}
              onClick={handleCopyShareLink}
              className="py-2.5 px-3.5 rounded-xl btn-3d-surface disabled:opacity-40 text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? tr('লিংক কপি!', 'Link Copied!') : tr('রুট লিংক', 'Share Link')}</span>
            </button>
            {selectedDistricts[0]?.hotels[0] && (
              <button
                type="button"
                onClick={() => onBookHotel(selectedDistricts[0], selectedDistricts[0].hotels[0])}
                className="py-2.5 px-3.5 rounded-xl btn-3d-surface text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <BedDouble className="w-4 h-4" />
                <span>{tr('রুম বুক', 'Book Hotel')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Group Trip Budget Splitter */}
      <GroupBudgetSplitter
        defaultTravelers={travelers}
        defaultTransport={budgetSummary.transportCost}
        defaultStay={budgetSummary.hotelCost}
        defaultFood={budgetSummary.foodAndEntryCost}
      />
    </section>
  );
};

interface GroupBudgetSplitterProps {
  defaultTravelers: number;
  defaultTransport: number;
  defaultStay: number;
  defaultFood: number;
}

const GroupBudgetSplitter: React.FC<GroupBudgetSplitterProps> = ({
  defaultTravelers,
  defaultTransport,
  defaultStay,
  defaultFood,
}) => {
  const { lang, tr, num, formatCurrency } = useLanguage();
  const [groupSize, setGroupSize] = useState<number>(Math.max(2, defaultTravelers));
  const [transport, setTransport] = useState<number>(defaultTransport);
  const [stay, setStay] = useState<number>(defaultStay);
  const [food, setFood] = useState<number>(defaultFood);
  const [misc, setMisc] = useState<number>(1500);
  const [copiedSplit, setCopiedSplit] = useState(false);

  const safeGroup = Math.max(1, Math.min(50, groupSize || 1));
  const total = Math.max(0, transport) + Math.max(0, stay) + Math.max(0, food) + Math.max(0, misc);
  const perPerson = Math.round(total / safeGroup);

  const handleLoadFromEstimate = () => {
    setGroupSize(Math.max(1, defaultTravelers));
    setTransport(defaultTransport);
    setStay(defaultStay);
    setFood(defaultFood);
    setMisc(Math.round((defaultTransport + defaultStay + defaultFood) * 0.08));
  };

  const handleCopySplit = async () => {
    const text =
      lang === 'bn'
        ? `গ্রুপ ট্রিপ খরচ হিসাব (${num(safeGroup)} জন)\nযাতায়াত: ${formatCurrency(transport)}\nআবাসন: ${formatCurrency(stay)}\nখাবার: ${formatCurrency(food)}\nঅন্যান্য: ${formatCurrency(misc)}\nমোট খরচ: ${formatCurrency(total)}\nজনপ্রতি ভাগে পড়ে: ${formatCurrency(perPerson)}`
        : `Group Trip Expense Split (${safeGroup} travelers)\nTransport: ${formatCurrency(transport)}\nStay: ${formatCurrency(stay)}\nFood: ${formatCurrency(food)}\nMisc: ${formatCurrency(misc)}\nTotal: ${formatCurrency(total)}\nPer person: ${formatCurrency(perPerson)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSplit(true);
      setTimeout(() => setCopiedSplit(false), 2400);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="surface-3d rounded-2xl p-5 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-emerald-400/15">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border border-amber-400/40 bg-amber-500/12 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h3 className="text-base md:text-lg font-bold text-[#ECF5F1]">
              {tr('গ্রুপ খরচ বিভাজক (Bill Splitter)', 'Group Trip Budget Splitter')}
            </h3>
            <p className="text-xs text-[#9CB3AA]">
              {tr(
                'বন্ধু বা পরিবারের সাথে আসল খরচ ভাগ করে নিন — কে কত টাকা দেবে তা এক মুহূর্তে জানুন',
                'Split real group expenses across transport, stay, food, and misc costs',
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLoadFromEstimate}
          className="px-3 py-1.5 rounded-xl well-3d text-xs font-medium text-emerald-300 hover:text-emerald-200 cursor-pointer whitespace-nowrap"
        >
          {tr('উপরের বাজেট বসান', 'Sync from Estimate')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <label className="space-y-1.5">
            <span className="text-[#9CB3AA] block">{tr('সদস্য সংখ্যা', 'Travelers')}</span>
            <input
              type="number"
              min={1}
              max={50}
              value={groupSize}
              onChange={(e) => setGroupSize(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3 py-2 rounded-xl well-3d font-mono-num text-[#ECF5F1] focus:outline-none focus:border-amber-400/60"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-[#9CB3AA] block">{tr('যাতায়াত (৳)', 'Transit')}</span>
            <input
              type="number"
              min={0}
              step={100}
              value={transport}
              onChange={(e) => setTransport(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl well-3d font-mono-num text-[#ECF5F1] focus:outline-none focus:border-emerald-400/60"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-[#9CB3AA] block">{tr('আবাসন (৳)', 'Stay')}</span>
            <input
              type="number"
              min={0}
              step={100}
              value={stay}
              onChange={(e) => setStay(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl well-3d font-mono-num text-[#ECF5F1] focus:outline-none focus:border-emerald-400/60"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-[#9CB3AA] block">{tr('খাবার (৳)', 'Food')}</span>
            <input
              type="number"
              min={0}
              step={100}
              value={food}
              onChange={(e) => setFood(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl well-3d font-mono-num text-[#ECF5F1] focus:outline-none focus:border-emerald-400/60"
            />
          </label>
          <label className="space-y-1.5 col-span-2 sm:col-span-1">
            <span className="text-[#9CB3AA] block">{tr('অন্যান্য (৳)', 'Misc')}</span>
            <input
              type="number"
              min={0}
              step={100}
              value={misc}
              onChange={(e) => setMisc(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl well-3d font-mono-num text-[#ECF5F1] focus:outline-none focus:border-emerald-400/60"
            />
          </label>
        </div>

        <div className="lg:col-span-4 well-3d rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-[#9CB3AA]">
              {tr(`জনপ্রতি (${num(safeGroup)} জন)`, `Per person (${safeGroup})`)}
            </div>
            <div className="text-2xl font-bold font-mono-num text-amber-300">
              {formatCurrency(perPerson)}
            </div>
            <div className="text-[11px] text-emerald-300/80 font-mono-num mt-0.5">
              {tr('মোট:', 'Total:')} {formatCurrency(total)}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopySplit}
            className="px-3.5 py-2.5 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedSplit ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSplit ? tr('কপি!', 'Copied!') : tr('হিসাব কপি', 'Copy')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
