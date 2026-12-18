import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Pause,
  Play,
  ArrowUpRight,
  Compass,
} from 'lucide-react';
import type { District } from '../data/types';
import { DISTRICT_PHOTOS, getDistrictVisualMeta } from '../data/districtVisuals';
import { useLanguage } from '../lib/i18n';

interface HeroDistrictSliderProps {
  districts: District[];
  onSelectDistrict: (district: District) => void;
  onOpenDistrictModal: (district: District) => void;
}

export const HeroDistrictSlider: React.FC<HeroDistrictSliderProps> = ({
  districts,
  onSelectDistrict,
  onOpenDistrictModal,
}) => {
  const { lang, tr, num } = useLanguage();
  const [index, setIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [imgSrc, setImgSrc] = useState<string>(() =>
    districts[0]
      ? getDistrictVisualMeta(districts[0]).photo
      : DISTRICT_PHOTOS.aerialDelta,
  );
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  const total = districts.length;
  const currentDistrict = districts[index] ?? districts[0];
  const meta = currentDistrict
    ? getDistrictVisualMeta(currentDistrict)
    : { photo: DISTRICT_PHOTOS.aerialDelta, landmarkCaptionBn: 'বাংলাদেশ ৬৪' };

  useEffect(() => {
    setImgFailed(false);
    setImgSrc(meta.photo);
  }, [meta.photo]);

  useEffect(() => {
    if (total <= 1 || isPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % total);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused, total]);

  if (!currentDistrict) return null;

  const goPrev = () => {
    setIndex((prev) => (prev - 1 + total) % total);
  };

  const goNext = () => {
    setIndex((prev) => (prev + 1) % total);
  };

  const progressPct = ((index + 1) / total) * 100;

  return (
    <div
      className="relative w-full h-full rounded-2xl overflow-hidden card-3d min-h-[280px] lg:min-h-[320px] select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label="বাংলাদেশের ৬৪ জেলার ছবির স্লাইডার"
    >
      {/* Crossfading District Landmark Photo */}
      {imgFailed ? (
        <div className="absolute inset-0 bg-gradient-to-br from-[#0B241C] via-[#06130E] to-[#040B08] flex flex-col items-center justify-center text-emerald-300/60 gap-2">
          <Compass className="w-10 h-10" />
          <span className="text-sm font-medium">{currentDistrict.nameBn}</span>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={currentDistrict.id}
            initial={{ opacity: 0.4, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.4 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            <img
              key={`${currentDistrict.id}-${index}`}
              src={imgSrc}
              alt={`${currentDistrict.nameBn} — ${meta.landmarkCaptionBn}`}
              referrerPolicy="no-referrer"
              onError={() => {
                if (imgSrc !== DISTRICT_PHOTOS.aerialDelta) {
                  setImgSrc(DISTRICT_PHOTOS.aerialDelta);
                } else {
                  setImgFailed(true);
                }
              }}
              className={`w-full h-full object-cover ${isPaused ? '' : 'animate-ken-burns'}`}
            />
          </motion.div>
        </AnimatePresence>
      )}

      {/* Measured Dark Scrim & Inner Architectural Glass Rim */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#030A07]/95 via-[#030A07]/35 to-[#030A07]/60 pointer-events-none" />
      <div className="absolute inset-0 ring-1 ring-inset ring-emerald-200/15 rounded-2xl pointer-events-none" />

      {/* Top Controls & Unboxed Curatorial Counter */}
      <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2 z-10">
        <div className="text-xs font-medium text-[#ECF5F1] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] flex items-center gap-1.5">
          <span className="font-mono-num text-amber-300 font-semibold">
            {num(index + 1)}/{num(total)}
          </span>
          <span aria-hidden="true" className="text-white/50">·</span>
          <span className="text-emerald-200">
            {lang === 'bn'
              ? `${currentDistrict.divisionBn} বিভাগ`
              : `${currentDistrict.division.charAt(0).toUpperCase() + currentDistrict.division.slice(1)} Division`}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            aria-label={isPaused ? 'স্লাইডার চালু করুন' : 'স্লাইডার থামান'}
            className="w-8 h-8 rounded-lg bg-[#050E0B]/85 border border-white/15 text-white/90 hover:text-emerald-300 hover:border-emerald-400/50 transition-colors cursor-pointer flex items-center justify-center"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={goPrev}
            aria-label="আগের জেলা"
            className="w-8 h-8 rounded-lg bg-[#050E0B]/85 border border-white/15 text-white/90 hover:text-emerald-300 hover:border-emerald-400/50 transition-colors cursor-pointer flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="পরের জেলা"
            className="w-8 h-8 rounded-lg bg-[#050E0B]/85 border border-white/15 text-white/90 hover:text-emerald-300 hover:border-emerald-400/50 transition-colors cursor-pointer flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom District Showcase & Action */}
      <div className="absolute inset-x-0 bottom-0 p-5 text-white z-10 space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-emerald-300 font-medium flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{meta.landmarkCaptionBn}</span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold mt-0.5 text-white leading-snug">
              {lang === 'bn' ? currentDistrict.nameBn : currentDistrict.nameEn}{' '}
              <span className="text-xs font-normal text-emerald-100/75">
                ({lang === 'bn' ? currentDistrict.nameEn : currentDistrict.nameBn})
              </span>
            </h2>
            <p className="text-xs text-emerald-100/80 mt-0.5 line-clamp-1">
              {currentDistrict.taglineBn}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onSelectDistrict(currentDistrict);
              onOpenDistrictModal(currentDistrict);
            }}
            className="px-3.5 py-2 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{tr('বিস্তারিত', 'Explore')}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 64-District Slider Progress Track */}
        <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
