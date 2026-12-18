import React, { useState } from 'react';
import { Compass, MapPin, BedDouble, Navigation } from 'lucide-react';
import type { Attraction, District, HotelOption } from '../data/types';
import { DIVISION_MAP } from '../data/divisions';
import { formatBdt, toBengaliDigits } from '../data/districts';

interface DistrictDetailMapProps {
  district: District;
  onSelectAttraction?: (attr: Attraction) => void;
  onSelectHotel?: (hotel: HotelOption) => void;
}

export const DistrictDetailMap: React.FC<DistrictDetailMapProps> = ({
  district,
  onSelectAttraction,
  onSelectHotel,
}) => {
  const [activePinId, setActivePinId] = useState<string>(
    district.attractions[0]?.id ?? '',
  );
  const [tilt3D, setTilt3D] = useState<boolean>(true);
  const divColor = DIVISION_MAP[district.division].color;

  const activeAttr = district.attractions.find((a) => a.id === activePinId);
  const activeHotel = district.hotels.find((h) => h.id === activePinId);

  // Deterministic organic district boundary polygon seeded from district coordinates
  const seed = Math.round((district.lat * 100 + district.lng * 100) % 97);
  const boundaryPoints = Array.from({ length: 12 }, (_, idx) => {
    const angle = (idx / 12) * Math.PI * 2;
    const wobble = 0.72 + Math.sin(angle * 3 + seed) * 0.14 + Math.cos(angle * 2 - seed) * 0.1;
    const x = 200 + Math.cos(angle) * 120 * wobble;
    const y = 160 + Math.sin(angle) * 98 * wobble;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  return (
    <div className="bg-[#0D1E19] text-white rounded-2xl border border-emerald-900/50 p-4 md:p-5 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="text-xs text-emerald-300/90 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>{district.nameBn} জেলার ডিজিটাল মানচিত্র ও রুট নেটওয়ার্ক</span>
          </div>
          <div className="text-xs text-slate-300 mt-0.5 font-mono-num">
            অক্ষাংশ {toBengaliDigits(district.lat.toFixed(4))}° উ. · দ্রাঘিমাংশ{' '}
            {toBengaliDigits(district.lng.toFixed(4))}° পূ. · আয়তন{' '}
            {toBengaliDigits(district.areaSqKm)} বর্গ কিমি
          </div>
        </div>
        <button
          type="button"
          onClick={() => setTilt3D((v) => !v)}
          className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {tilt3D ? '২ডি টপ ভিউ দেখুন' : '৩ডি আইসোমেট্রিক ভিউ'}
        </button>
      </div>

      {/* Cartographic Map Stage */}
      <div
        className="relative w-full h-[290px] rounded-xl bg-[#071410] border border-white/10 overflow-hidden flex items-center justify-center"
        style={{ perspective: '900px' }}
      >
        <div
          className="w-full h-full transition-transform duration-500 ease-out flex items-center justify-center"
          style={{
            transform: tilt3D ? 'rotateX(28deg) scale(0.95)' : 'rotateX(0deg) scale(1)',
            transformStyle: 'preserve-3d',
          }}
        >
          <svg
            viewBox="0 0 400 320"
            className="w-full h-full max-w-[460px]"
            aria-label={`${district.nameBn} জেলার মানচিত্র`}
          >
            <defs>
              <radialGradient id={`grad-${district.id}`} cx="45%" cy="40%" r="60%">
                <stop offset="0%" stopColor={divColor} stopOpacity="0.72" />
                <stop offset="65%" stopColor="#0C3B2B" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#072219" stopOpacity="1" />
              </radialGradient>
              <linearGradient id={`river-${district.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="50%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
              <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="rgba(52, 211, 153, 0.08)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            {/* Coordinate grid */}
            <rect width="400" height="320" fill="url(#grid)" />

            {/* Neighbor district labels around perimeter */}
            {district.neighborsBn.slice(0, 4).map((neighbor, idx) => {
              const positions = [
                { x: 200, y: 20 },
                { x: 356, y: 162 },
                { x: 200, y: 304 },
                { x: 44, y: 162 },
              ];
              const p = positions[idx];
              return (
                <g key={neighbor}>
                  <text
                    x={p.x}
                    y={p.y}
                    textAnchor="middle"
                    fill="rgba(203, 213, 225, 0.58)"
                    fontSize="10"
                  >
                    {neighbor}
                  </text>
                </g>
              );
            })}

            {/* Multi-layered 3D Extruded Geological Base & Ambient Shadow */}
            <polygon
              points={boundaryPoints}
              fill="#020B08"
              transform="translate(0, 16)"
              opacity="0.88"
            />
            <polygon
              points={boundaryPoints}
              fill="#1E3A30"
              transform="translate(0, 10)"
              stroke="#0F2920"
              strokeWidth="1"
            />
            <polygon
              points={boundaryPoints}
              fill="#285041"
              transform="translate(0, 5)"
            />

            {/* Main District Territory Polygon */}
            <polygon
              points={boundaryPoints}
              fill={`url(#grad-${district.id})`}
              stroke="#6EE7B7"
              strokeWidth="2"
            />

            {/* Subtle Topographic Elevation Contour Rings */}
            <ellipse
              cx="200"
              cy="160"
              rx={district.elevationLevel === 3 ? 78 : 66}
              ry={district.elevationLevel === 3 ? 58 : 48}
              fill="none"
              stroke="rgba(167, 243, 208, 0.14)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <ellipse
              cx="200"
              cy="158"
              rx={district.elevationLevel === 3 ? 46 : 38}
              ry={district.elevationLevel === 3 ? 34 : 26}
              fill="rgba(16, 185, 129, 0.08)"
              stroke="rgba(167, 243, 208, 0.2)"
              strokeWidth="1"
            />

            {/* Primary River Curve through district with sandy banks */}
            <path
              d={`M ${65 + (seed % 30)} 255 Q 200 ${125 + (seed % 40)} ${325 - (seed % 25)} 65`}
              fill="none"
              stroke="rgba(217, 194, 139, 0.35)"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d={`M ${65 + (seed % 30)} 255 Q 200 ${125 + (seed % 40)} ${325 - (seed % 25)} 65`}
              fill="none"
              stroke={`url(#river-${district.id})`}
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.88"
            />
            <text
              x="215"
              y="188"
              fill="#7DD3FC"
              fontSize="9"
              opacity="0.9"
            >
              {district.riversBn[0] ?? 'নদী'}
            </text>

            {/* Highway route from Dhaka / District HQ */}
            <path
              d="M 200 160 L 85 215"
              stroke="#FBBF24"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              opacity="0.75"
            />

            {/* District HQ Center Monument */}
            <ellipse cx="200" cy="164" rx="8" ry="4" fill="rgba(0,0,0,0.45)" />
            <circle cx="200" cy="160" r="6.5" fill="#FFFFFF" stroke={divColor} strokeWidth="3" />
            <text x="200" y="146" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="600">
              {district.nameBn} সদর
            </text>

            {/* Route line to selected attraction */}
            {activeAttr && (
              <line
                x1="200"
                y1="160"
                x2={200 + activeAttr.relX * 110}
                y2={160 + activeAttr.relY * 88}
                stroke="#F59E0B"
                strokeWidth="2"
                strokeDasharray="5 3"
              />
            )}

            {/* Elevated 3D Attraction Pins */}
            {district.attractions.map((attr) => {
              const cx = 200 + attr.relX * 110;
              const cy = 160 + attr.relY * 88;
              const isSelected = activePinId === attr.id;
              return (
                <g
                  key={attr.id}
                  onClick={() => {
                    setActivePinId(attr.id);
                    onSelectAttraction?.(attr);
                  }}
                  className="cursor-pointer"
                >
                  <ellipse cx={cx} cy={cy + 5} rx={isSelected ? 9 : 6} ry="3.5" fill="rgba(0,0,0,0.5)" />
                  <line x1={cx} y1={cy + 3} x2={cx} y2={cy - 4} stroke="#E2E8F0" strokeWidth="2" />
                  <circle
                    cx={cx}
                    cy={cy - 5}
                    r={isSelected ? 10 : 7}
                    fill={isSelected ? '#F59E0B' : '#10B981'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={cy + 19}
                    textAnchor="middle"
                    fill="#FEF3C7"
                    fontSize="9.5"
                    fontWeight="600"
                  >
                    {attr.nameBn.split(' ')[0]}
                  </text>
                </g>
              );
            })}

            {/* Elevated 3D Hotel Pins */}
            {district.hotels.map((hotel, idx) => {
              const cx = 155 + idx * 75;
              const cy = 195 + (idx % 2 === 0 ? 18 : -14);
              const isSelected = activePinId === hotel.id;
              return (
                <g
                  key={hotel.id}
                  onClick={() => {
                    setActivePinId(hotel.id);
                    onSelectHotel?.(hotel);
                  }}
                  className="cursor-pointer"
                >
                  <ellipse cx={cx} cy={cy + 4} rx="7" ry="3" fill="rgba(0,0,0,0.45)" />
                  <rect
                    x={cx - 6}
                    y={cy - 8}
                    width="12"
                    height="12"
                    rx="3"
                    fill={isSelected ? '#EC4899' : '#38BDF8'}
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Map Legend (bottom-left static inline text) */}
        <div className="absolute bottom-2.5 left-3 flex items-center gap-3 text-[11px] text-slate-300 bg-[#0B1914]/90 px-2.5 py-1 rounded-lg border border-white/10">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3 text-emerald-400" /> দর্শনীয় স্থান
          </span>
          <span className="flex items-center gap-1">
            <BedDouble className="w-3 h-3 text-sky-400" /> হোটেল/রিসোর্ট
          </span>
          <span className="flex items-center gap-1">
            <Navigation className="w-3 h-3 text-amber-400" /> রুট
          </span>
        </div>
      </div>

      {/* Interactive Pin Selection Info Strip */}
      <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        {activeAttr ? (
          <div>
            <span className="text-amber-300 font-semibold">{activeAttr.nameBn}</span>
            <span className="text-slate-400 mx-1.5">·</span>
            <span className="text-slate-200">{activeAttr.howToGoBn}</span>
          </div>
        ) : activeHotel ? (
          <div>
            <span className="text-sky-300 font-semibold">{activeHotel.nameBn}</span>
            <span className="text-slate-400 mx-1.5">·</span>
            <span className="text-slate-200">
              {activeHotel.areaBn} ({formatBdt(activeHotel.pricePerNightBdt)}/রাত)
            </span>
          </div>
        ) : null}
        <div className="text-slate-400">
          সীমান্তবর্তী জেলা: {district.neighborsBn.join(', ')}
        </div>
      </div>
    </div>
  );
};
