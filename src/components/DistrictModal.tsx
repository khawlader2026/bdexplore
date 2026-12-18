import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  X,
  Bookmark,
  MapPin,
  Bus,
  Train,
  Plane,
  Utensils,
  BedDouble,
  HelpCircle,
  Clock,
  Navigation,
  Star,
  Landmark,
  Check,
  Route,
  Share2,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { District, HotelOption } from '../data/types';
import { DIVISION_MAP } from '../data/divisions';
import { DistrictDetailMap } from './DistrictDetailMap';
import { DistrictVisual } from './DistrictVisual';
import { QuizCenter } from './QuizCenter';
import { SeasonalWeatherWidget } from './SeasonalWeatherWidget';
import { DistrictReviewsSection } from './DistrictReviewsSection';
import { EmergencyHelplinePanel } from './EmergencyHelplinePanel';
import { computeRouteEstimate, type OriginPoint } from '../lib/geoDistance';
import { useLanguage } from '../lib/i18n';

type ModalTab = 'overview' | 'attractions' | 'foods' | 'hotels' | 'reviews' | 'safety' | 'quiz';

interface DistrictModalProps {
  district: District;
  origin: OriginPoint;
  user: User | null;
  isBookmarked: boolean;
  isVisited: boolean;
  isInTrip: boolean;
  onToggleBookmark: (district: District) => void;
  onToggleVisited: (district: District) => void;
  onToggleTripDistrict: (districtId: string) => void;
  onSignIn: () => void;
  onClose: () => void;
  onBookHotel: (district: District, hotel: HotelOption) => void;
  onSaveQuizAttempt: (result: {
    districtId: string;
    districtNameBn: string;
    score: number;
    totalQuestions: number;
    percentage: number;
  }) => Promise<void>;
}

export const DistrictModal: React.FC<DistrictModalProps> = ({
  district,
  origin,
  user,
  isBookmarked,
  isVisited,
  isInTrip,
  onToggleBookmark,
  onToggleVisited,
  onToggleTripDistrict,
  onSignIn,
  onClose,
  onBookHotel,
  onSaveQuizAttempt,
}) => {
  const { lang, tr, num, formatCurrency } = useLanguage();
  const [activeTab, setActiveTab] = useState<ModalTab>('overview');
  const [sharedFeedback, setSharedFeedback] = useState<boolean>(false);
  const divMeta = DIVISION_MAP[district.division];

  const routeEst = useMemo(
    () => computeRouteEstimate(origin, district),
    [origin, district],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleShareDistrict = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set('district', district.id);
    if (lang === 'en') url.searchParams.set('lang', 'en');
    else url.searchParams.delete('lang');
    const shareUrl = url.toString();

    const shareText =
      lang === 'bn'
        ? `${district.nameBn} জেলা (${district.divisionBn} বিভাগ) — ${district.taglineBn}\nদর্শনীয় স্থান: ${district.attractions
            .map((a) => a.nameBn)
            .join(', ')}\nসরাসরি লিংক: ${shareUrl}`
        : `${district.nameEn} District (${divMeta.nameEn} Division) — Explore attractions, hotels, weather & 3D map: ${shareUrl}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: `${lang === 'bn' ? district.nameBn : district.nameEn} — Bangladesh 64`,
          text: shareText,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
      }
      setSharedFeedback(true);
      setTimeout(() => setSharedFeedback(false), 2400);
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setSharedFeedback(true);
        setTimeout(() => setSharedFeedback(false), 2400);
      } catch {
        // Ignore
      }
    }
  };

  const tabs: Array<{ id: ModalTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: tr('ইতিহাস ও মানচিত্র', 'History & Map'), icon: <Landmark className="w-4 h-4" /> },
    { id: 'attractions', label: tr('দর্শনীয় স্থান ও যাতায়াত', 'Attractions & Transit'), icon: <Navigation className="w-4 h-4" /> },
    { id: 'foods', label: tr('স্থানীয় খাবার', 'Local Cuisine'), icon: <Utensils className="w-4 h-4" /> },
    { id: 'hotels', label: tr('হোটেল ও রিসোর্ট', 'Hotels & Resorts'), icon: <BedDouble className="w-4 h-4" /> },
    { id: 'reviews', label: tr('রিভিউ ও ছবি', 'Reviews'), icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'safety', label: tr('জরুরি সহায়তা', 'Helpline'), icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'quiz', label: tr('জেলা কুইজ', 'Quiz'), icon: <HelpCircle className="w-4 h-4" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-40 bg-[#030907]/85 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${district.nameBn} জেলার বিস্তারিত`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.98 }}
        transition={{ duration: 0.2 }}
        className="surface-3d text-[#ECF5F1] rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Top Banner / Header */}
        <div className="bg-[#081511] border-b border-emerald-400/15 px-5 md:px-7 py-4 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div>
            <div className="text-xs text-[#9CB3AA] flex flex-wrap items-center gap-2">
              <span style={{ color: divMeta.color }} className="font-semibold brightness-125">
                {lang === 'bn' ? `${district.divisionBn} বিভাগ` : `${divMeta.nameEn} Division`}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {tr(`প্রতিষ্ঠা: ${district.establishedYear}`, `Est. ${district.establishedYear}`)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                {tr(`আয়তন ${num(district.areaSqKm)} বর্গ কিমি`, `${district.areaSqKm} sq km`)}
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold mt-0.5 text-[#ECF5F1]">
              {lang === 'bn' ? district.nameBn : district.nameEn}{' '}
              <span className="text-base font-normal text-[#9CB3AA]">
                ({lang === 'bn' ? district.nameEn : district.nameBn})
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleVisited(district)}
              className={`px-3 py-2 rounded-xl text-xs md:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                isVisited
                  ? 'btn-3d-emerald text-white'
                  : 'btn-3d-surface text-[#ECF5F1]'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>{isVisited ? tr('ভ্রমণ করেছি', 'Visited') : tr('ভ্রমণ স্ট্যাম্প', 'Mark Visited')}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleTripDistrict(district.id)}
              className={`px-3 py-2 rounded-xl border text-xs md:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isInTrip
                  ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-300'
                  : 'btn-3d-surface text-[#ECF5F1]'
              }`}
            >
              <Route className="w-4 h-4" />
              <span>{isInTrip ? tr('ট্রিপে যুক্ত', 'In Trip') : tr('+ ট্রিপ রুট', '+ Add Trip')}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleBookmark(district)}
              className={`px-3 py-2 rounded-xl border text-xs md:text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isBookmarked
                  ? 'bg-amber-950/60 border-amber-400/50 text-amber-300'
                  : 'btn-3d-surface text-[#ECF5F1]'
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${
                  isBookmarked ? 'fill-amber-400 text-amber-400' : 'text-[#9CB3AA]'
                }`}
              />
              <span>{isBookmarked ? tr('বুকমার্ক', 'Saved') : tr('প্রিয়', 'Save')}</span>
            </button>
            <button
              type="button"
              onClick={handleShareDistrict}
              className="px-3 py-2 rounded-xl btn-3d-surface text-xs md:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 text-[#ECF5F1]"
            >
              <Share2 className="w-4 h-4 text-emerald-400" />
              <span>{sharedFeedback ? tr('লিংক কপি!', 'Link Copied!') : tr('শেয়ার লিংক', 'Share Link')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="p-2 rounded-xl btn-3d-surface text-[#9CB3AA] hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-[#07120E] border-b border-emerald-400/15 px-5 md:px-7 py-2.5 flex items-center gap-2 overflow-x-auto shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs md:text-sm font-medium inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                activeTab === tab.id
                  ? 'btn-3d-emerald text-white'
                  : 'text-[#9CB3AA] hover:text-[#ECF5F1] hover:bg-white/5'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="p-5 md:p-7 overflow-y-auto custom-scrollbar space-y-6 flex-1 bg-[#050D0A]">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 space-y-5">
                  <DistrictVisual
                    district={district}
                    heightClass="h-56"
                    className="rounded-2xl border border-emerald-400/20 shadow-[0_18px_36px_-12px_rgba(0,0,0,0.85)] group"
                  />

                  <div className="surface-3d rounded-2xl p-5">
                    <h3 className="text-lg font-semibold mb-2 text-[#ECF5F1]">
                      {tr('জেলার ইতিহাস ও ঐতিহ্য', 'District History & Heritage')}
                    </h3>
                    <p className="text-sm text-[#9CB3AA] leading-relaxed">{district.historyBn}</p>
                    <div className="mt-4 pt-4 border-t border-emerald-400/15 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="text-[#9CB3AA]">{tr('বিখ্যাত যে কারণে', 'Famous For')}</div>
                        <div className="font-medium text-[#ECF5F1] mt-0.5">
                          {district.famousForBn}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#9CB3AA]">{tr('নদ-নদী', 'Major Rivers')}</div>
                        <div className="font-medium text-[#ECF5F1] mt-0.5">
                          {district.riversBn.join(', ')}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <DistrictDetailMap
                    district={district}
                    onSelectAttraction={() => setActiveTab('attractions')}
                    onSelectHotel={(hotel) => onBookHotel(district, hotel)}
                  />
                </div>
              </div>

              <SeasonalWeatherWidget district={district} />
            </div>
          )}

          {activeTab === 'attractions' && (
            <div className="space-y-6">
              <div className="surface-3d rounded-2xl p-5 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h3 className="text-lg font-semibold text-[#ECF5F1]">
                    {lang === 'bn'
                      ? `${origin.labelBn} থেকে ${district.nameBn} যাতায়াত ব্যবস্থা`
                      : `Travel from ${origin.labelEn} to ${district.nameEn}`}
                  </h3>
                  <div className="text-xs text-emerald-400 font-medium font-mono-num">
                    {tr('দূরত্ব:', 'Distance:')} {num(routeEst.distanceKm)} {tr('কিমি', 'km')} ·{' '}
                    {tr('সময়:', 'Time:')}{' '}
                    {lang === 'bn' ? routeEst.durationBn : routeEst.durationEn} ·{' '}
                    {tr('আনুমানিক ভাড়া:', 'Est. Fare:')}{' '}
                    {lang === 'bn' ? routeEst.fareRangeBn : routeEst.fareRangeEn}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="p-4 rounded-xl well-3d">
                    <div className="font-semibold flex items-center gap-2 text-emerald-400 mb-1">
                      <Bus className="w-4 h-4" />
                      <span>{tr('সড়ক ও বাস পথ', 'Road & Bus Route')}</span>
                    </div>
                    <p className="text-[#9CB3AA] text-xs leading-relaxed">
                      {district.transport.byBusBn}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl well-3d">
                    <div className="font-semibold flex items-center gap-2 text-emerald-400 mb-1">
                      <Train className="w-4 h-4" />
                      <span>{tr('রেলপথ', 'Railway Connection')}</span>
                    </div>
                    <p className="text-[#9CB3AA] text-xs leading-relaxed">
                      {district.transport.byTrainBn}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl well-3d">
                    <div className="font-semibold flex items-center gap-2 text-emerald-400 mb-1">
                      <Plane className="w-4 h-4" />
                      <span>{tr('আকাশ ও নৌপথ', 'Air & River Waterways')}</span>
                    </div>
                    <p className="text-[#9CB3AA] text-xs leading-relaxed">
                      {district.transport.byAirOrRiverBn}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl well-3d">
                    <div className="font-semibold flex items-center gap-2 text-emerald-400 mb-1">
                      <Navigation className="w-4 h-4" />
                      <span>{tr('স্থানীয় যাতায়াত', 'Local Transit')}</span>
                    </div>
                    <p className="text-[#9CB3AA] text-xs leading-relaxed">
                      {district.transport.localTransportBn}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3 text-[#ECF5F1]">
                  {tr('দর্শনীয় স্থান ও যাওয়ার বিস্তারিত নির্দেশিকা', 'Key Attractions & Visiting Guide')}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 perspective-stage">
                  {district.attractions.map((attr) => (
                    <div
                      key={attr.id}
                      className="card-3d rounded-2xl p-5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="text-xs text-emerald-400 font-medium">
                          {attr.categoryBn}
                        </div>
                        <h4 className="text-lg font-semibold mt-1 text-[#ECF5F1]">{attr.nameBn}</h4>
                        <p className="text-sm text-[#9CB3AA] mt-2 leading-relaxed">
                          {attr.summaryBn}
                        </p>
                        <div className="mt-4 p-3.5 rounded-xl well-3d">
                          <div className="text-xs font-semibold text-[#ECF5F1] flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{tr('কীভাবে যাবেন:', 'How to reach:')}</span>
                          </div>
                          <p className="text-xs text-[#9CB3AA] mt-1 leading-relaxed">
                            {attr.howToGoBn}
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-emerald-400/15 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9CB3AA]">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-emerald-400" />
                          {attr.bestTimeBn}
                        </span>
                        <span>{attr.entryInfoBn}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'foods' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-[#ECF5F1]">
                  {lang === 'bn'
                    ? `${district.nameBn} জেলার ঐতিহ্যবাহী স্থানীয় খাবার`
                    : `Traditional Cuisine of ${district.nameEn}`}
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 perspective-stage">
                {district.foods.map((food) => (
                  <div
                    key={food.nameBn}
                    className="card-3d rounded-2xl p-5"
                  >
                    <div className="text-xs text-amber-400 font-medium">{food.typeBn}</div>
                    <h4 className="text-lg font-semibold mt-1 text-[#ECF5F1]">{food.nameBn}</h4>
                    <p className="text-sm text-[#9CB3AA] mt-2 leading-relaxed">
                      {food.descriptionBn}
                    </p>
                    <div className="mt-4 pt-3 border-t border-emerald-400/15 text-xs text-[#ECF5F1]">
                      <span className="text-[#9CB3AA]">{tr('কোথায় পাবেন:', 'Where to try:')} </span>
                      <span className="font-medium">{food.whereToTryBn}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'hotels' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-[#ECF5F1]">
                  {lang === 'bn'
                    ? `${district.nameBn} জেলার হোটেল ও রিসোর্ট বুকিং`
                    : `Hotels & Resorts in ${district.nameEn}`}
                </h3>
                <p className="text-xs text-[#9CB3AA] mt-0.5">
                  {tr('তাৎক্ষণিক রুম নির্বাচন করে সরাসরি বুকিং নিশ্চিত করুন', 'Reserve verified local hotels & cottages directly')}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 perspective-stage">
                {district.hotels.map((hotel) => (
                  <div
                    key={hotel.id}
                    className="card-3d rounded-2xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#9CB3AA]">
                        <span>{hotel.typeBn}</span>
                        <span className="inline-flex items-center gap-1 text-amber-400 font-medium font-mono-num">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {num(hotel.rating)}
                        </span>
                      </div>
                      <h4 className="text-lg font-semibold mt-1 text-[#ECF5F1]">{hotel.nameBn}</h4>
                      <div className="text-xs text-[#9CB3AA] mt-0.5">{hotel.areaBn}</div>
                      <p className="text-sm text-[#9CB3AA] mt-2 leading-relaxed">
                        {hotel.descriptionBn}
                      </p>
                      <div className="mt-3 text-xs text-[#ECF5F1]">
                        <span className="text-[#9CB3AA]">{tr('সুবিধাসমূহ:', 'Amenities:')} </span>
                        {hotel.amenitiesBn.join(' · ')}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-emerald-400/15 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs text-[#9CB3AA]">{tr('প্রতি রাত', 'Per night')}</div>
                        <div className="text-xl font-bold text-emerald-400 font-mono-num">
                          {formatCurrency(hotel.pricePerNightBdt)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onBookHotel(district, hotel)}
                        className="px-5 py-2.5 rounded-xl btn-3d-emerald text-white text-sm font-medium cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {tr('এখনই বুক করুন', 'Book Now')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <DistrictReviewsSection
              district={district}
              user={user}
              onSignIn={onSignIn}
            />
          )}

          {activeTab === 'safety' && (
            <EmergencyHelplinePanel district={district} />
          )}

          {activeTab === 'quiz' && (
            <QuizCenter
              districts={[district]}
              initialDistrictId={district.id}
              onSaveAttempt={onSaveQuizAttempt}
              compact
            />
          )}
        </div>
      </motion.div>
    </div>
  );
};
