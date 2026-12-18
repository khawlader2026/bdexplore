import React, { useState } from 'react';
import { Compass, MapPin } from 'lucide-react';
import type { District } from '../data/types';
import { toBengaliDigits } from '../data/districts';
import { DISTRICT_PHOTOS, getDistrictVisualMeta } from '../data/districtVisuals';

interface DistrictVisualProps {
  district: District;
  heightClass?: string;
  className?: string;
  showCaption?: boolean;
  compact?: boolean;
}

export const DistrictVisual: React.FC<DistrictVisualProps> = ({
  district,
  heightClass = 'h-36',
  className = '',
  showCaption = true,
  compact = false,
}) => {
  const [imgSrc, setImgSrc] = useState<string>(() => getDistrictVisualMeta(district).photo);
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const meta = getDistrictVisualMeta(district);
  const primaryRiver = district.riversBn[0] ?? 'বাংলা নদী';

  React.useEffect(() => {
    setImgFailed(false);
    setImgSrc(getDistrictVisualMeta(district).photo);
  }, [district]);

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#05100C] select-none ${heightClass} ${className}`}
    >
      {imgFailed ? (
        <div className="w-full h-full bg-gradient-to-br from-[#0A231B] via-[#06130E] to-[#040A08] flex flex-col items-center justify-center text-emerald-300/60 gap-1.5">
          <Compass className="w-7 h-7" />
          <span className="text-xs font-medium">{district.nameBn}</span>
        </div>
      ) : (
        <img
          src={imgSrc}
          alt={`${district.nameBn} — ${meta.landmarkCaptionBn}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => {
            if (imgSrc !== DISTRICT_PHOTOS.aerialDelta) {
              setImgSrc(DISTRICT_PHOTOS.aerialDelta);
            } else {
              setImgFailed(true);
            }
          }}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      )}

      {/* Inner Architectural Rim & Measured Contrast Scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#040B09]/95 via-[#040B09]/25 to-black/25 pointer-events-none" />
      <div className="absolute inset-0 ring-1 ring-inset ring-white/10 pointer-events-none" />

      {showCaption && (
        <div
          className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 text-white pointer-events-none ${
            compact ? 'p-3' : 'p-4'
          }`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] font-medium text-emerald-300 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{meta.landmarkCaptionBn}</span>
            </div>
            {!compact && (
              <div className="text-[11px] text-emerald-100/75 mt-0.5 font-mono-num">
                {primaryRiver} নদী · {toBengaliDigits(district.lat.toFixed(1))}° উ,{' '}
                {toBengaliDigits(district.lng.toFixed(1))}° পূ
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
