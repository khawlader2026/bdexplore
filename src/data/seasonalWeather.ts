import type { District } from './types';
import { toBengaliDigits } from './districts';

export type SeasonId = 'winter' | 'summer' | 'monsoon' | 'autumn';
export type MonthSuitability = 'সেরা' | 'উপযোগী' | 'সতর্কতা';

export interface MonthlyClimateStat {
  monthIndex: number;
  monthBn: string;
  shortBn: string;
  minTempC: number;
  maxTempC: number;
  rainfallMm: number;
  humidityPct: number;
  windKmh: number;
  suitability: MonthSuitability;
}

export interface SeasonTravelInfo {
  id: SeasonId;
  nameBn: string;
  monthsBn: string;
  banglaSeasonsBn: string;
  avgTempRangeBn: string;
  rainfallLevelBn: string;
  humidityBn: string;
  skyConditionBn: string;
  suitability: 'সর্বোত্তম সময়' | 'ভালো সময়' | 'মিশ্র আবহাওয়া' | 'সতর্ক ভ্রমণ';
  recommendationBn: string;
  highlightsBn: string[];
  packingTipsBn: string[];
}

export interface DistrictWeatherGuide {
  bestSeasonId: SeasonId;
  bestMonthsBn: string;
  climateZoneBn: string;
  currentMonthIndex: number;
  currentSeasonId: SeasonId;
  monthly: MonthlyClimateStat[];
  seasons: Record<SeasonId, SeasonTravelInfo>;
}

const MONTHS_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const MONTHS_SHORT_BN = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রি',
  'মে',
  'জুন',
  'জুলা',
  'আগ',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
];

export function getSeasonIdForMonth(monthIndex: number): SeasonId {
  if (monthIndex === 10 || monthIndex === 11 || monthIndex === 0 || monthIndex === 1) {
    return 'winter';
  }
  if (monthIndex >= 2 && monthIndex <= 4) {
    return 'summer';
  }
  if (monthIndex >= 5 && monthIndex <= 8) {
    return 'monsoon';
  }
  return 'autumn';
}

const COASTAL_IDS = new Set([
  'coxs-bazar',
  'chattogram',
  'patuakhali',
  'bhola',
  'barguna',
  'noakhali',
  'feni',
  'lakshmipur',
]);

const HILL_IDS = new Set(['rangamati', 'bandarban', 'khagrachhari']);

const HAOR_WETLAND_IDS = new Set([
  'sylhet',
  'sunamganj',
  'moulvibazar',
  'habiganj',
  'kishoreganj',
  'netrokona',
]);

const SUNDARBANS_IDS = new Set(['khulna', 'bagerhat', 'satkhira']);

const GUAVA_WATERWAY_IDS = new Set(['barishal', 'jhalokathi', 'pirojpur']);

const ORCHARD_NORTHWEST_IDS = new Set([
  'rajshahi',
  'chapainawabganj',
  'naogaon',
  'dinajpur',
  'natore',
]);

const HIMALAYAN_NORTH_IDS = new Set([
  'panchagarh',
  'thakurgaon',
  'nilphamari',
  'lalmonirhat',
  'kurigram',
  'rangpur',
]);

export function getDistrictWeatherGuide(district: District): DistrictWeatherGuide {
  const id = district.id;
  const isCoastal = COASTAL_IDS.has(id);
  const isHill = HILL_IDS.has(id);
  const isHaor = HAOR_WETLAND_IDS.has(id);
  const isSundarbans = SUNDARBANS_IDS.has(id);
  const isGuavaBelt = GUAVA_WATERWAY_IDS.has(id);
  const isOrchardWest = ORCHARD_NORTHWEST_IDS.has(id);
  const isNorth = HIMALAYAN_NORTH_IDS.has(id);

  // Base monthly profile for central Bangladesh (Jan -> Dec)
  const baseMin = [12, 15, 20, 24, 25, 26, 26, 26, 26, 24, 19, 14];
  const baseMax = [25, 28, 32, 34, 34, 32, 31, 31, 32, 31, 29, 26];
  const baseRain = [8, 22, 55, 130, 260, 360, 390, 340, 280, 155, 28, 10];
  const baseHumid = [68, 63, 61, 68, 76, 84, 86, 85, 84, 78, 72, 70];
  const baseWind = [7, 8, 11, 14, 15, 16, 16, 14, 12, 9, 7, 6];

  // Regional adjustments based on latitude, elevation, and maritime proximity
  const latFactor = district.lat - 23.7;
  const seedShift = (Math.round(district.lat * 10 + district.lng * 10) % 3) - 1;

  const monthly: MonthlyClimateStat[] = MONTHS_BN.map((monthBn, m) => {
    let minT = baseMin[m];
    let maxT = baseMax[m];
    let rain = baseRain[m];
    let hum = baseHumid[m];
    let wind = baseWind[m];

    // Northern winter chill & dry summer heat
    if (latFactor > 1.0) {
      if (m <= 1 || m === 11) minT -= 2 + Math.round(latFactor * 0.5);
      if (m >= 2 && m <= 4) maxT += 2;
      hum -= 4;
    }

    // Coastal moderation & sea breeze
    if (isCoastal || isSundarbans) {
      if (m <= 1 || m === 11) minT += 2;
      if (m >= 2 && m <= 4) maxT -= 1;
      wind += 5;
      hum += 4;
      if (m >= 5 && m <= 8) rain = Math.round(rain * 1.32);
    }

    // Hill tracts cooler nights & heavier monsoon
    if (isHill) {
      minT -= 2;
      maxT -= 2;
      if (m >= 5 && m <= 9) rain = Math.round(rain * 1.38);
      wind += 2;
    }

    // Sylhet / Haor heavy rainfall basin
    if (isHaor) {
      if (m >= 4 && m <= 8) rain = Math.round(rain * 1.55);
      if (m <= 1 || m === 11) minT -= 1;
      hum += 3;
    }

    // Northwest dry Barind zone
    if (isOrchardWest) {
      if (m >= 3 && m <= 5) maxT += 3;
      rain = Math.round(rain * 0.78);
      hum -= 6;
    }

    minT = Math.max(8, Math.round(minT + seedShift * 0.4));
    maxT = Math.max(minT + 7, Math.round(maxT));
    rain = Math.max(4, Math.round(rain));
    hum = Math.max(52, Math.min(93, Math.round(hum)));
    wind = Math.max(5, Math.round(wind));

    let suitability: MonthSuitability = 'উপযোগী';
    if (isHaor || isGuavaBelt) {
      // Haors & floating guava markets shine in Monsoon (Jun-Sep) AND Winter (Nov-Feb)
      if ((m >= 5 && m <= 8) || m === 10 || m === 11 || m <= 1) suitability = 'সেরা';
      else if (m === 3 || m === 4) suitability = 'সতর্কতা';
    } else if (isHill) {
      // Hills shine in Autumn-Winter (Oct-Feb); steep roads need care in peak Jul-Aug rain
      if (m >= 9 || m <= 1) suitability = 'সেরা';
      else if (m === 6 || m === 7) suitability = 'সতর্কতা';
    } else if (isCoastal || isSundarbans) {
      // Beaches & Sundarbans are best Nov-Mar; May & Oct-mid can have Bay depressions
      if (m === 10 || m === 11 || m <= 2) suitability = 'সেরা';
      else if (m === 4 || m === 6 || m === 7) suitability = 'সতর্কতা';
    } else {
      // Heritage, north & plain districts shine Oct-Feb
      if (m >= 9 || m <= 1) suitability = 'সেরা';
      else if (m === 6 || m === 7) suitability = 'সতর্কতা';
    }

    return {
      monthIndex: m,
      monthBn,
      shortBn: MONTHS_SHORT_BN[m],
      minTempC: minT,
      maxTempC: maxT,
      rainfallMm: rain,
      humidityPct: hum,
      windKmh: wind,
      suitability,
    };
  });

  // Determine district-specific best season & rich Bengali recommendations
  let bestSeasonId: SeasonId = 'winter';
  let bestMonthsBn = 'নভেম্বর – ফেব্রুয়ারি';
  let climateZoneBn = 'নদীমাতৃক উর্বর সমভূমি জলবায়ু';

  if (isCoastal) {
    bestSeasonId = 'winter';
    bestMonthsBn = 'নভেম্বর – মার্চ';
    climateZoneBn = 'বঙ্গোপসাগরীয় উপকূলীয় জলবায়ু';
  } else if (isHill) {
    bestSeasonId = 'autumn';
    bestMonthsBn = 'অক্টোবর – জানুয়ারি';
    climateZoneBn = 'পাহাড়ি ও ক্রান্তীয় বনাঞ্চল জলবায়ু';
  } else if (isHaor) {
    bestSeasonId = 'monsoon';
    bestMonthsBn = 'জুন – সেপ্টেম্বর ও ডিসেম্বর';
    climateZoneBn = 'হাওর ও উচ্চ-বৃষ্টিপাত উপত্যকা';
  } else if (isSundarbans) {
    bestSeasonId = 'winter';
    bestMonthsBn = 'নভেম্বর – ফেব্রুয়ারি';
    climateZoneBn = 'ম্যানগ্রোভ ও জোয়ার-ভাটা উপকূল';
  } else if (isGuavaBelt) {
    bestSeasonId = 'monsoon';
    bestMonthsBn = 'জুলাই – সেপ্টেম্বর ও শীতকাল';
    climateZoneBn = 'নদীবিধৌত জলপথ ও দ্বীপাঞ্চল';
  } else if (isNorth) {
    bestSeasonId = 'autumn';
    bestMonthsBn = 'অক্টোবর – ফেব্রুয়ারি';
    climateZoneBn = 'হিমালয় পাদদেশীয় শীতল জলবায়ু';
  } else if (isOrchardWest) {
    bestSeasonId = 'winter';
    bestMonthsBn = 'নভেম্বর – ফেব্রুয়ারি ও মে–জুন (আম)';
    climateZoneBn = 'বরেন্দ্র ও শুষ্ক উষ্ণ-নাতিশীতোষ্ণ অঞ্চল';
  }

  const firstAttraction = district.attractions[0]?.nameBn ?? `${district.nameBn} সদর`;
  const mainRiver = district.riversBn[0] ?? 'স্থানীয় নদী';

  const winterStats = [monthly[11], monthly[0], monthly[1]];
  const summerStats = [monthly[2], monthly[3], monthly[4]];
  const monsoonStats = [monthly[5], monthly[6], monthly[7], monthly[8]];
  const autumnStats = [monthly[9], monthly[10]];

  const rangeLabel = (stats: MonthlyClimateStat[]) => {
    const lo = Math.min(...stats.map((s) => s.minTempC));
    const hi = Math.max(...stats.map((s) => s.maxTempC));
    return `${toBengaliDigits(lo)}° – ${toBengaliDigits(hi)}° সে.`;
  };

  const avgVal = (stats: MonthlyClimateStat[], key: 'rainfallMm' | 'humidityPct') =>
    Math.round(stats.reduce((acc, s) => acc + s[key], 0) / stats.length);

  const seasons: Record<SeasonId, SeasonTravelInfo> = {
    winter: {
      id: 'winter',
      nameBn: 'শীতকাল',
      monthsBn: 'নভেম্বর – ফেব্রুয়ারি',
      banglaSeasonsBn: 'হেমন্তের শেষ ও শীত',
      avgTempRangeBn: rangeLabel(winterStats),
      rainfallLevelBn: `স্বল্প (${toBengaliDigits(avgVal(winterStats, 'rainfallMm'))} মিমি/মাস)`,
      humidityBn: `${toBengaliDigits(avgVal(winterStats, 'humidityPct'))}%`,
      skyConditionBn: 'হালকা কুয়াশাচ্ছন্ন ভোর ও রৌদ্রোজ্জ্বল দিন',
      suitability: isHill || isCoastal || isSundarbans || !isHaor ? 'সর্বোত্তম সময়' : 'ভালো সময়',
      recommendationBn: isCoastal
        ? `${district.nameBn} উপকূলে শান্ত সমুদ্র, নীল আকাশ ও আরামদায়ক বাতাসের জন্য শীতকাল সেরা। সৈকত ও দ্বীপ ভ্রমণের উপযুক্ত সময়।`
        : isSundarbans
          ? `${firstAttraction} ও সুন্দরবনের খালগুলোতে শান্ত জোয়ার এবং সূর্যস্নাত কুয়াশায় বন্যপ্রাণী দেখার সেরা মৌসুম শীতকাল।`
          : isHill
            ? `সকালের ঘন মেঘ ও কুয়াশা ভেদ করে পাহাড়চূড়া থেকে দিগন্ত দেখার জন্য ${district.nameBn} এ সময়ে অনন্য সুন্দর হয়ে ওঠে।`
            : isNorth
              ? `উত্তরাঞ্চলের হিমেল হাওয়ায় পরিষ্কার দিনে ${firstAttraction} ঘুরে দেখা এবং সকালের খেজুরের রস ও পিঠা উপভোগের আদর্শ সময়।`
              : `ঝকঝকে রোদ ও সহনীয় তাপমাত্রায় ${firstAttraction} সহ ${district.nameBn} জেলার ঐতিহাসিক স্থানগুলোতে সারা দিন ভ্রমণের সবচেয়ে আরামদায়ক সময়।`,
      highlightsBn: [
        `${firstAttraction} ও ${mainRiver} তীরে সকাল-বিকালের ভ্রমণ`,
        isCoastal ? 'শান্ত সাগরে নৌযাত্রা ও সূর্যাস্ত দর্শন' : 'শীতের ঐতিহ্যবাহী পিঠা-পুলি ও স্থানীয় মেলা',
      ],
      packingTipsBn: isHill || isNorth
        ? ['উষ্ণ জ্যাকেট বা শাল', 'ভোরের কুয়াশার জন্য মাফলার', 'ভালো গ্রিপের হাঁটার জুতা']
        : ['হালকা সোয়েটার বা শাল', 'সানগ্লাস ও ময়েশ্চারাইজার', 'আরামদায়ক জুতা'],
    },
    summer: {
      id: 'summer',
      nameBn: 'গ্রীষ্ম ও বসন্ত',
      monthsBn: 'মার্চ – মে',
      banglaSeasonsBn: 'বসন্ত ও গ্রীষ্ম',
      avgTempRangeBn: rangeLabel(summerStats),
      rainfallLevelBn: `মাঝারি (${toBengaliDigits(avgVal(summerStats, 'rainfallMm'))} মিমি/মাস)`,
      humidityBn: `${toBengaliDigits(avgVal(summerStats, 'humidityPct'))}%`,
      skyConditionBn: 'উষ্ণ রৌদ্রোজ্জ্বল দিন, বিকালে কালবৈশাখী সম্ভাবনা',
      suitability: isOrchardWest ? 'ভালো সময়' : 'মিশ্র আবহাওয়া',
      recommendationBn: isOrchardWest
        ? `গ্রীষ্মের শেষ দিকে (মে-জুন) ${district.nameBn} জেলার আম ও লিচুর বাগান পাকা ফলে ভরে ওঠে। সকাল ও বিকালে ভ্রমণ করুন।`
        : `দুপুরে রোদের তাপ বেশি থাকে, তাই ${firstAttraction} ভ্রমণের জন্য ভোর ৬টা–১০টা অথবা বিকাল ৪টার পর সময় বেছে নেওয়া ভালো।`,
      highlightsBn: [
        isOrchardWest ? 'বাগান থেকে তাজা আম-লিচু ও গ্রামীণ উৎসব' : 'বসন্তের কৃষ্ণচূড়া-পলাশ ও পহেলা বৈশাখের আমেজ',
        'সকাল ও গোধূলি বেলায় কম ভিড়ে দর্শনীয় স্থান ভ্রমণ',
      ],
      packingTipsBn: ['হালকা সুতির পোশাক', 'সানস্ক্রিন ও টুপি', 'পর্যাপ্ত খাবার পানি ও স্যালাইন'],
    },
    monsoon: {
      id: 'monsoon',
      nameBn: 'বর্ষাকাল',
      monthsBn: 'জুন – সেপ্টেম্বর',
      banglaSeasonsBn: 'বর্ষা ও শরতের শুরু',
      avgTempRangeBn: rangeLabel(monsoonStats),
      rainfallLevelBn: `প্রচুর (${toBengaliDigits(avgVal(monsoonStats, 'rainfallMm'))} মিমি/মাস)`,
      humidityBn: `${toBengaliDigits(avgVal(monsoonStats, 'humidityPct'))}%`,
      skyConditionBn: 'মেঘলা আকাশ ও থেমে থেমে বৃষ্টি',
      suitability: isHaor || isGuavaBelt ? 'সর্বোত্তম সময়' : isHill || isCoastal ? 'সতর্ক ভ্রমণ' : 'মিশ্র আবহাওয়া',
      recommendationBn: isHaor
        ? `বর্ষায় ${district.nameBn}-এর হাওর, জলাবন ও ঝরনা পূর্ণ যৌবন ফিরে পায়। হাউসবোট ও নৌভ্রমণের এটিই বছরের সেরা সময়।`
        : isGuavaBelt
          ? `${district.nameBn}-এর খালগুলোতে এ সময় জমে ওঠে বিখ্যাত ভাসমান পেয়ারা বাজার ও সবুজ নৌপথ ভ্রমণ।`
          : isHill
            ? `সবুজ পাহাড় ও ঝরনার জন্য অপূর্ব হলেও ভারী বৃষ্টিতে পাহাড়ি পথে সতর্কতা অবলম্বন ও আবহাওয়া বার্তা দেখে ভ্রমণ জরুরি।`
            : `${mainRiver} নদীতে পালতোলা নৌকা ও ভরা বর্ষার সবুজ বাংলা উপভোগের চমৎকার সময়, তবে ছাতা ও রেইনকোট সাথে রাখুন।`,
      highlightsBn: [
        isHaor || isGuavaBelt ? 'ভরা জলরাশিতে নৌ-ভ্রমণ ও ঝরনার প্রবাহ' : `${mainRiver} নদীর ভরা জোয়ার ও সবুজ প্রকৃতি`,
        'ইলিশ মৌসুম ও বর্ষার গ্রামীণ উৎসব',
      ],
      packingTipsBn: ['ছাতা বা ওয়াটারপ্রুফ রেইনকোট', 'পিছল-নিরোধক স্যান্ডেল', 'মোবাইল ও ক্যামেরার জন্য শুকনো ব্যাগ'],
    },
    autumn: {
      id: 'autumn',
      nameBn: 'শরৎ ও হেমন্ত',
      monthsBn: 'অক্টোবর – নভেম্বর',
      banglaSeasonsBn: 'শরৎ ও নবান্নের হেমন্ত',
      avgTempRangeBn: rangeLabel(autumnStats),
      rainfallLevelBn: `কম-মাঝারি (${toBengaliDigits(avgVal(autumnStats, 'rainfallMm'))} মিমি/মাস)`,
      humidityBn: `${toBengaliDigits(avgVal(autumnStats, 'humidityPct'))}%`,
      skyConditionBn: 'নীল আকাশে সাদা মেঘের ভেলা ও স্বচ্ছ দৃশ্যমানতা',
      suitability: 'সর্বোত্তম সময়',
      recommendationBn: isNorth
        ? `শরতের পরিষ্কার আকাশে উত্তরবঙ্গের ${district.nameBn} থেকে হিমালয় ও কাঞ্চনজঙ্ঘার দৃশ্য (অক্টোবর–নভেম্বর) সবচেয়ে স্পষ্ট দেখা যায়।`
        : isHill
          ? `বর্ষা পরবর্তী স্বচ্ছ আকাশ ও ভোরের মেঘের সমুদ্র দেখার জন্য অক্টোবর–নভেম্বর ${district.nameBn}-এ ভ্রমণের শ্রেষ্ঠ সময়।`
          : `${mainRiver} নদীর চরে কাশফুল ও নবান্নের সোনালি ধানের মাঠে ${district.nameBn} এ সময়ে উৎসবমুখর ও মনোরম থাকে।`,
      highlightsBn: [
        isNorth ? 'পরিষ্কার ভোরে দূরের হিমালয় শিখর ও চা-বাগান' : `${mainRiver} নদীর পাড়ে কাশফুল ও নবান্ন উৎসব`,
        'ঝরঝরে পরিষ্কার আকাশে ফটোগ্রাফি ও নৌভ্রমণ',
      ],
      packingTipsBn: ['হালকা সুতির জামা ও রাতের জন্য হালকা চাদর', 'ফটোগ্রাফির জন্য পরিষ্কার লেন্স কাপড়', 'হাঁটার আরামদায়ক জুতা'],
    },
  };

  const currentMonthIndex = new Date().getMonth();
  const currentSeasonId = getSeasonIdForMonth(currentMonthIndex);

  return {
    bestSeasonId,
    bestMonthsBn,
    climateZoneBn,
    currentMonthIndex,
    currentSeasonId,
    monthly,
    seasons,
  };
}
