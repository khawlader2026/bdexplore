import type { District, DivisionId } from './types';

export interface EmergencyContactItem {
  id: string;
  titleBn: string;
  titleEn: string;
  numberDisplayBn: string;
  telHref: string;
  subtitleBn: string;
  subtitleEn: string;
  category: 'police' | 'tourist' | 'medical' | 'coast' | 'parjatan';
}

export const NATIONAL_HELPLINES: EmergencyContactItem[] = [
  {
    id: 'nat-999',
    titleBn: 'জাতীয় জরুরি সেবা',
    titleEn: 'National Emergency (Police / Fire / Ambulance)',
    numberDisplayBn: '৯৯৯',
    telHref: 'tel:999',
    subtitleBn: 'পুলিশ, ফায়ার সার্ভিস ও অ্যাম্বুলেন্স (২৪/৭ টোল-ফ্রি)',
    subtitleEn: '24/7 Toll-free Police, Fire & Ambulance',
    category: 'police',
  },
  {
    id: 'tourist-police',
    titleBn: 'ট্যুরিস্ট পুলিশ বাংলাদেশ হেল্পলাইন',
    titleEn: 'Tourist Police Bangladesh Helpline',
    numberDisplayBn: '০১৩২০-২২২২২২',
    telHref: 'tel:+8801320222222',
    subtitleBn: 'ভ্রমণকারীদের নিরাপত্তা ও জরুরি সহায়তা (২৪ ঘণ্টা)',
    subtitleEn: '24/7 Traveler Safety & Emergency Desk',
    category: 'tourist',
  },
  {
    id: 'bpc-16420',
    titleBn: 'বাংলাদেশ পর্যটন কর্পোরেশন (BPC)',
    titleEn: 'Bangladesh Parjatan Corporation Helpline',
    numberDisplayBn: '১৬৪২০',
    telHref: 'tel:16420',
    subtitleBn: 'সরকারি পর্যটন মোটেল ও ভ্রমণ তথ্য সহায়তা',
    subtitleEn: 'Official Tourism & Parjatan Motel Support',
    category: 'parjatan',
  },
  {
    id: 'health-16263',
    titleBn: 'স্বাস্থ্য বাতায়ন (মেডিকেল হেল্প)',
    titleEn: 'Shastho Batayon (Health Helpline)',
    numberDisplayBn: '১৬২৬৩',
    telHref: 'tel:16263',
    subtitleBn: '২৪ ঘণ্টা চিকিৎসকের পরামর্শ ও জরুরি মেডিকেল তথ্য',
    subtitleEn: '24/7 Medical Advisory & Hospital Info',
    category: 'medical',
  },
];

const DIVISION_TOURIST_POLICE_ZONE: Record<
  DivisionId,
  { zoneBn: string; zoneEn: string; phoneDisplayBn: string; telHref: string }
> = {
  dhaka: {
    zoneBn: 'ট্যুরিস্ট পুলিশ ঢাকা রিজিয়ন (সদর দপ্তর)',
    zoneEn: 'Tourist Police Dhaka Region HQ',
    phoneDisplayBn: '০১৩২০-১৫৭৫০০',
    telHref: 'tel:+8801320157500',
  },
  chattogram: {
    zoneBn: 'ট্যুরিস্ট পুলিশ চট্টগ্রাম ও কক্সবাজার রিজিয়ন',
    zoneEn: "Tourist Police Chattogram & Cox's Bazar Region",
    phoneDisplayBn: '০১৩২০-১৫৮৫০০',
    telHref: 'tel:+8801320158500',
  },
  sylhet: {
    zoneBn: 'ট্যুরিস্ট পুলিশ সিলেট রিজিয়ন',
    zoneEn: 'Tourist Police Sylhet Region',
    phoneDisplayBn: '০১৩২০-১৬৫৫০০',
    telHref: 'tel:+8801320165500',
  },
  khulna: {
    zoneBn: 'ট্যুরিস্ট পুলিশ খুলনা ও সুন্দরবন জোন',
    zoneEn: 'Tourist Police Khulna & Sundarbans Zone',
    phoneDisplayBn: '০১৩২০-১৬৩৫০০',
    telHref: 'tel:+8801320163500',
  },
  barishal: {
    zoneBn: 'ট্যুরিস্ট পুলিশ কুয়াকাটা ও বরিশাল জোন',
    zoneEn: 'Tourist Police Kuakata & Barishal Zone',
    phoneDisplayBn: '০১৩২০-১৬৬৫০০',
    telHref: 'tel:+8801320166500',
  },
  rajshahi: {
    zoneBn: 'ট্যুরিস্ট পুলিশ রাজশাহী রিজিয়ন',
    zoneEn: 'Tourist Police Rajshahi Region',
    phoneDisplayBn: '০১৩২০-১৬১৫০০',
    telHref: 'tel:+8801320161500',
  },
  rangpur: {
    zoneBn: 'ট্যুরিস্ট পুলিশ রংপুর রিজিয়ন',
    zoneEn: 'Tourist Police Rangpur Region',
    phoneDisplayBn: '০১৩২০-১৬৪৫০০',
    telHref: 'tel:+8801320164500',
  },
  mymensingh: {
    zoneBn: 'ট্যুরিস্ট পুলিশ ময়মনসিংহ রিজিয়ন',
    zoneEn: 'Tourist Police Mymensingh Region',
    phoneDisplayBn: '০১৩২০-১৬৭৫০০',
    telHref: 'tel:+8801320167500',
  },
};

export interface DistrictEmergencyGuide {
  contacts: EmergencyContactItem[];
  districtHospitalBn: string;
  districtHospitalEn: string;
  safetyTipsBn: string[];
  safetyTipsEn: string[];
}

export function getDistrictEmergencyGuide(district: District): DistrictEmergencyGuide {
  const zone = DIVISION_TOURIST_POLICE_ZONE[district.division];
  const isCoastal =
    district.elevationLevel === 1 ||
    ['coxs-bazar', 'chattogram', 'bhola', 'patuakhali', 'barguna', 'khulna', 'bagerhat', 'satkhira'].includes(
      district.id,
    );

  const contacts: EmergencyContactItem[] = [
    ...NATIONAL_HELPLINES,
    {
      id: `zone-${district.division}`,
      titleBn: zone.zoneBn,
      titleEn: zone.zoneEn,
      numberDisplayBn: zone.phoneDisplayBn,
      telHref: zone.telHref,
      subtitleBn: `${district.nameBn} ও ${district.divisionBn} বিভাগের আঞ্চলিক পর্যটন পুলিশ`,
      subtitleEn: `Regional Tourist Police for ${district.nameEn}`,
      category: 'tourist',
    },
  ];

  if (isCoastal) {
    contacts.push({
      id: 'coast-16111',
      titleBn: 'বাংলাদেশ কোস্ট গার্ড জরুরি সেবা',
      titleEn: 'Bangladesh Coast Guard Emergency',
      numberDisplayBn: '১৬১১১',
      telHref: 'tel:16111',
      subtitleBn: 'সমুদ্রসৈকত, দ্বীপ ও নৌপথে জরুরি উদ্ধার সহায়তা',
      subtitleEn: 'Coastal, Island & Maritime Rescue Helpline',
      category: 'coast',
    });
  }

  const safetyTipsBn: string[] = [
    `যে কোনো জরুরি পরিস্থিতিতে ৯৯৯ অথবা ট্যুরিস্ট পুলিশ হেল্পলাইন (০১৩২০-২২২২২২)-এ কল করুন।`,
  ];
  const safetyTipsEn: string[] = [
    'Call 999 for immediate Police/Medical/Fire response or 01320-222222 for Tourist Police assistance.',
  ];

  if (district.elevationLevel === 3) {
    safetyTipsBn.push(
      'পাহাড়ি সড়ক ও ট্রেইল ভ্রমণে অনুমোদিত স্থানীয় গাইড নিন এবং বিকেল ৫টার আগেই মূল ক্যাম্প/রিসোর্টে ফিরুন।',
      'পাহাড়ি জেলায় জাতীয় পরিচয়পত্র (NID) বা পাসপোর্টের কপি সাথে রাখা বাধ্যতামূলক।',
    );
    safetyTipsEn.push(
      'Hire registered local guides for hill trails and return before dusk.',
      'Always carry your NID or Passport copy at hill tract checkpoints.',
    );
  } else if (isCoastal) {
    safetyTipsBn.push(
      'সমুদ্রসৈকত বা নদীপথে নামার আগে ভাটার সময় ও লাল পতাকার সতর্কতা সংকেত যাচাই করুন।',
      'দূরপাল্লার ট্রলার বা স্পিডবোটে লাইফ জ্যাকেট ছাড়া উঠবেন না।',
    );
    safetyTipsEn.push(
      'Check tide tables and red-flag beach alerts before entering coastal waters.',
      'Always wear a certified life jacket on island ferries, trawlers, or speedboats.',
    );
  } else {
    safetyTipsBn.push(
      'নৌভ্রমণ বা হাওর ভ্রমণের সময় আবহাওয়ার পূর্বাভাস দেখে নিন ও লাইফ জ্যাকেট ব্যবহার করুন।',
      'অপরিচিত স্থানে রাতে একা চলাচল এড়িয়ে চলুন এবং হোটেলের ঠিকানা সংরক্ষণ করুন।',
    );
    safetyTipsEn.push(
      'Check live weather advisories before river or haor boat rides.',
      'Keep your hotel address saved offline and avoid unlit rural paths after dark.',
    );
  }

  return {
    contacts,
    districtHospitalBn: `${district.nameBn} সদর / জেলা জেনারেল হাসপাতাল ও সিভিল সার্জন কার্যালয় (জরুরি বিভাগ ২৪ ঘণ্টা খোলা)`,
    districtHospitalEn: `${district.nameEn} District Sadar / General Hospital (24/7 Emergency Wing)`,
    safetyTipsBn,
    safetyTipsEn,
  };
}
