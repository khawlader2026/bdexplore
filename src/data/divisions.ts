import type { DivisionId, DivisionMeta } from './types';

export const DIVISIONS: DivisionMeta[] = [
  {
    id: 'dhaka',
    nameBn: 'ঢাকা',
    nameEn: 'Dhaka',
    color: '#006A4E',
    accentHex: 0x006a4e,
    summaryBn: 'নদীবিধৌত রাজধানী অঞ্চল, মুঘল ও সুলতানি স্থাপত্য এবং তাঁত-জামদানির কেন্দ্র।',
    centerLat: 23.75,
    centerLng: 90.2,
  },
  {
    id: 'chattogram',
    nameBn: 'চট্টগ্রাম',
    nameEn: 'Chattogram',
    color: '#0E7490',
    accentHex: 0x0e7490,
    summaryBn: 'বিশ্বের দীর্ঘতম সমুদ্রসৈকত, সবুজ পার্বত্য চূড়া, ঝরনা ও বন্দরনগরীর সমাহার।',
    centerLat: 22.45,
    centerLng: 91.95,
  },
  {
    id: 'rajshahi',
    nameBn: 'রাজশাহী',
    nameEn: 'Rajshahi',
    color: '#B45309',
    accentHex: 0xb45309,
    summaryBn: 'বরেন্দ্র ভূমি, প্রাচীন বৌদ্ধ বিহার, টেরাকোটা মন্দির এবং আম-রেশম ও মিষ্টি দইয়ের দেশ।',
    centerLat: 24.5,
    centerLng: 88.95,
  },
  {
    id: 'khulna',
    nameBn: 'খুলনা',
    nameEn: 'Khulna',
    color: '#047857',
    accentHex: 0x047857,
    summaryBn: 'সুন্দরবন ম্যানগ্রোভ, ষাট গম্বুজ মসজিদ, লালন সাঁইয়ের আখড়া ও চুইঝালের ঐতিহ্য।',
    centerLat: 23.15,
    centerLng: 89.25,
  },
  {
    id: 'barishal',
    nameBn: 'বরিশাল',
    nameEn: 'Barishal',
    color: '#0369A1',
    accentHex: 0x0369a1,
    summaryBn: 'ধান-নদী-খাল ঘেরা ভাসমান পেয়ারা বাজার, কুয়াকাটা সূর্যোদয়-সূর্যাস্ত ও ইলিশের ভুবন।',
    centerLat: 22.5,
    centerLng: 90.35,
  },
  {
    id: 'sylhet',
    nameBn: 'সিলেট',
    nameEn: 'Sylhet',
    color: '#15803D',
    accentHex: 0x15803d,
    summaryBn: 'সবুজ চা-বাগান, হাওর, জলাবন রাতারগুল, পাথুরে নদী জাফলং ও সাতরঙা চায়ের অঞ্চল।',
    centerLat: 24.65,
    centerLng: 91.75,
  },
  {
    id: 'rangpur',
    nameBn: 'রংপুর',
    nameEn: 'Rangpur',
    color: '#9333EA',
    accentHex: 0x9333ea,
    summaryBn: 'কান্তজিউ মন্দির, তাজহাট জমিদারবাড়ি, তিস্তা নদী এবং সমতল ভূমির চা ও কাঞ্চনজঙ্ঘা দৃশ্য।',
    centerLat: 25.85,
    centerLng: 89.05,
  },
  {
    id: 'mymensingh',
    nameBn: 'ময়মনসিংহ',
    nameEn: 'Mymensingh',
    color: '#BE123C',
    accentHex: 0xbe123c,
    summaryBn: 'ব্রহ্মপুত্র নদ, গারো পাহাড়, চীনামাটির নীল পাহাড়, মৈমনসিংহ গীতিকা ও মুক্তাগাছার মণ্ডা।',
    centerLat: 24.85,
    centerLng: 90.35,
  },
];

export const DIVISION_MAP: Record<DivisionId, DivisionMeta> = DIVISIONS.reduce(
  (acc, div) => {
    acc[div.id] = div;
    return acc;
  },
  {} as Record<DivisionId, DivisionMeta>,
);
