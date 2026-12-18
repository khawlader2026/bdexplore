import type { District } from '../data/types';
import { toBengaliDigits } from '../data/districts';

export interface OriginPoint {
  type: 'district' | 'gps';
  districtId?: string;
  labelBn: string;
  labelEn: string;
  lat: number;
  lng: number;
}

export const DEFAULT_ORIGIN_DHAKA: OriginPoint = {
  type: 'district',
  districtId: 'dhaka',
  labelBn: 'ঢাকা',
  labelEn: 'Dhaka',
  lat: 23.8103,
  lng: 90.4125,
};

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export interface RouteDistanceEstimate {
  distanceKm: number;
  durationBn: string;
  durationEn: string;
  fareRangeBn: string;
  fareRangeEn: string;
  isDhakaDefault: boolean;
}

export function computeRouteEstimate(
  origin: OriginPoint,
  target: District,
): RouteDistanceEstimate {
  if (origin.type === 'district' && origin.districtId === 'dhaka') {
    const minsEstimate = Math.max(45, Math.round((target.transport.fromDhakaDistanceKm / 46) * 60));
    const hrs = Math.floor(minsEstimate / 60);
    const remMins = minsEstimate % 60;
    const durationEn =
      target.id === 'dhaka'
        ? 'Local transit'
        : hrs > 0
          ? `${hrs}–${hrs + 1} hrs${remMins >= 30 ? ' 30m' : ''}`
          : `${minsEstimate} mins`;
    return {
      distanceKm: target.transport.fromDhakaDistanceKm,
      durationBn: target.transport.travelTimeBn,
      durationEn,
      fareRangeBn: target.transport.estimatedFareBn,
      fareRangeEn: `BDT ${Math.max(150, Math.round(target.transport.fromDhakaDistanceKm * 2.4))} – ${Math.max(300, Math.round(target.transport.fromDhakaDistanceKm * 4.8))}`,
      isDhakaDefault: true,
    };
  }

  if (origin.type === 'district' && origin.districtId === target.id) {
    return {
      distanceKm: 0,
      durationBn: 'আপনার নিজ জেলা (শহর কেন্দ্র)',
      durationEn: 'Your current district center',
      fareRangeBn: 'লোকাল ভাড়া ৳৩০ – ৳১২০',
      fareRangeEn: 'Local transit BDT 30 – 120',
      isDhakaDefault: false,
    };
  }

  const straightKm = haversineKm(origin.lat, origin.lng, target.lat, target.lng);
  // Bangladesh highway/ferry tortuosity multiplier (~1.28)
  const roadKm = Math.max(8, Math.round(straightKm * 1.28));
  const avgSpeedKmh = target.elevationLevel === 3 ? 38 : 48;
  const totalMins = Math.max(25, Math.round((roadKm / avgSpeedKmh) * 60));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;

  const durationBn =
    hrs === 0
      ? `প্রায় ${toBengaliDigits(mins)} মিনিট`
      : mins >= 15
        ? `প্রায় ${toBengaliDigits(hrs)} ঘণ্টা ${toBengaliDigits(mins)} মি.`
        : `প্রায় ${toBengaliDigits(hrs)}–${toBengaliDigits(hrs + 1)} ঘণ্টা`;

  const durationEn =
    hrs === 0
      ? `~${mins} mins`
      : mins >= 15
        ? `~${hrs}h ${mins}m`
        : `~${hrs}–${hrs + 1} hrs`;

  const minFare = Math.max(120, Math.round((roadKm * 2.4) / 10) * 10);
  const maxFare = Math.max(250, Math.round((roadKm * 4.9) / 10) * 10);

  return {
    distanceKm: roadKm,
    durationBn,
    durationEn,
    fareRangeBn: `বাস: ৳${toBengaliDigits(minFare)} – ৳${toBengaliDigits(maxFare)}`,
    fareRangeEn: `Bus: BDT ${minFare} – ${maxFare}`,
    isDhakaDefault: false,
  };
}

export function findNearestDistrict(
  lat: number,
  lng: number,
  districts: District[],
): District | null {
  let best: District | null = null;
  let bestDist = Infinity;
  for (const d of districts) {
    const dist = haversineKm(lat, lng, d.lat, d.lng);
    if (dist < bestDist) {
      bestDist = dist;
      best = d;
    }
  }
  return best;
}
