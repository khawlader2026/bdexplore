import { DISTRICTS_PART_1 } from './districtsPart1';
import { DISTRICTS_PART_2 } from './districtsPart2';
import { DISTRICTS_PART_3 } from './districtsPart3';
import { DISTRICT_REAL_SECOND_HOTELS } from './districtRealHotels';
import { DISTRICT_VISUAL_MAP } from './districtVisuals';
import { DIVISIONS } from './divisions';
import type { District, DivisionId, HotelOption, QuizQuestion } from './types';

export function toBengaliDigits(val: number | string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(val).replace(/\d/g, (d) => bn[Number(d)] ?? d);
}

export function formatBdt(amount: number): string {
  return `৳${toBengaliDigits(amount.toLocaleString('en-US'))}`;
}

function enrichDistrictQuiz(district: District, all: District[]): QuizQuestion[] {
  const existing = [...district.quiz];
  const otherDivisions = DIVISIONS.filter((d) => d.id !== district.division);
  const otherDistricts = all.filter((d) => d.id !== district.id);

  // Q-Division: Which division does this district belong to?
  if (existing.length < 4) {
    const divOpts = [
      district.divisionBn,
      otherDivisions[0].nameBn,
      otherDivisions[1].nameBn,
      otherDivisions[2].nameBn,
    ];
    const rotate = district.nameEn.length % 4;
    const rotated = [
      ...divOpts.slice(rotate),
      ...divOpts.slice(0, rotate),
    ] as [string, string, string, string];
    existing.push({
      id: `${district.id}-auto-div`,
      questionBn: `${district.nameBn} জেলা বাংলাদেশের কোন প্রশাসনিক বিভাগের অন্তর্গত?`,
      optionsBn: rotated,
      correctIndex: rotated.indexOf(district.divisionBn),
      explanationBn: `${district.nameBn} জেলা ${district.divisionBn} বিভাগের একটি অন্যতম জেলা।`,
    });
  }

  // Q-Attraction: Landmark identification
  if (existing.length < 4 && district.attractions.length > 0) {
    const targetAttraction = district.attractions[0];
    const distractors = otherDistricts
      .filter((d) => d.attractions.length > 0)
      .slice(0, 3)
      .map((d) => d.attractions[0].nameBn);
    if (distractors.length === 3) {
      const opts = [targetAttraction.nameBn, ...distractors];
      const shift = (district.areaSqKm % 3) + 1;
      const rotated = [...opts.slice(shift), ...opts.slice(0, shift)] as [
        string,
        string,
        string,
        string,
      ];
      existing.push({
        id: `${district.id}-auto-attr`,
        questionBn: `নিচের কোন দর্শনীয় স্থানটি ${district.nameBn} জেলায় অবস্থিত?`,
        optionsBn: rotated,
        correctIndex: rotated.indexOf(targetAttraction.nameBn),
        explanationBn: `${targetAttraction.nameBn} ${district.nameBn} জেলার অন্যতম প্রধান দর্শনীয় স্থান।`,
      });
    }
  }

  // Q-River: Major river check
  if (existing.length < 4 && district.riversBn.length > 0) {
    const mainRiver = district.riversBn[0];
    const riverPool = ['সুরমা', 'কর্ণফুলী', 'তিস্তা', 'রূপসা', 'গোমতী', 'পদ্মা', 'আত্রাই', 'কীর্তনখোলা']
      .filter((r) => !district.riversBn.includes(r))
      .slice(0, 3);
    if (riverPool.length === 3) {
      const opts = [mainRiver, ...riverPool];
      const shift = district.id.length % 4;
      const rotated = [...opts.slice(shift), ...opts.slice(0, shift)] as [
        string,
        string,
        string,
        string,
      ];
      existing.push({
        id: `${district.id}-auto-river`,
        questionBn: `${district.nameBn} জেলার ওপর দিয়ে প্রবাহিত অন্যতম প্রধান নদ/নদী কোনটি?`,
        optionsBn: rotated,
        correctIndex: rotated.indexOf(mainRiver),
        explanationBn: `${mainRiver} ${district.nameBn} জেলার অন্যতম প্রধান নদ/নদী (${district.riversBn.join(', ')})।`,
      });
    }
  }

  return existing.slice(0, 5);
}

function enrichDistrictHotels(district: District): HotelOption[] {
  if (district.hotels.length >= 2) return district.hotels;
  const realSecond = DISTRICT_REAL_SECOND_HOTELS[district.id];
  if (realSecond) {
    return [...district.hotels, realSecond];
  }
  return district.hotels;
}

function resolveDistrictHeroImage(district: District): string | undefined {
  if (district.heroImage) return district.heroImage;
  return DISTRICT_VISUAL_MAP[district.id]?.photo;
}

const RAW_DISTRICTS: District[] = [
  ...DISTRICTS_PART_1,
  ...DISTRICTS_PART_2,
  ...DISTRICTS_PART_3,
];

export const ALL_DISTRICTS: District[] = RAW_DISTRICTS.map((district) => ({
  ...district,
  heroImage: resolveDistrictHeroImage(district),
  hotels: enrichDistrictHotels(district),
  quiz: enrichDistrictQuiz(district, RAW_DISTRICTS),
}));

export function getDistrictById(id: string): District | undefined {
  return ALL_DISTRICTS.find((d) => d.id === id);
}

export function getDistrictsByDivision(division: DivisionId | 'all'): District[] {
  if (division === 'all') return ALL_DISTRICTS;
  return ALL_DISTRICTS.filter((d) => d.division === division);
}

export function getGlobalQuizPool(count = 10): Array<QuizQuestion & { districtId: string; districtNameBn: string }> {
  const pool = ALL_DISTRICTS.flatMap((d) =>
    d.quiz.slice(0, 2).map((q) => ({
      ...q,
      districtId: d.id,
      districtNameBn: d.nameBn,
    })),
  );
  // Deterministic shuffle by mixing indices
  const sorted = [...pool].sort((a, b) => a.id.localeCompare(b.id));
  const step = Math.max(1, Math.floor(sorted.length / count));
  const result: Array<QuizQuestion & { districtId: string; districtNameBn: string }> = [];
  for (let i = 0; i < sorted.length && result.length < count; i += step) {
    result.push(sorted[i]);
  }
  return result;
}
