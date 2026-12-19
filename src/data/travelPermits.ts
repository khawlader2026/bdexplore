export interface TravelPermitGuide {
  id: string;
  districtId: string;
  regionBn: string;
  regionEn: string;
  authorityBn: string;
  docsBn: string[];
  rulesBn: string;
  bestAdviceBn: string;
}

export const TRAVEL_PERMIT_GUIDES: TravelPermitGuide[] = [
  {
    id: 'bandarban',
    districtId: 'bandarban',
    regionBn: 'বান্দরবান (রুমা, থানচি, বগালেক, নাফাখুম)',
    regionEn: 'Bandarban Hill Tracts',
    authorityBn: 'স্থানীয় উপজেলা প্রশাসন / সেনা চেকপোস্ট ও ট্যুরিস্ট পুলিশ',
    docsBn: [
      'মূল NID কার্ড ও ২–৩ কপি ফটোকপি',
      'নিবন্ধিত স্থানীয় গাইড সাথে নেওয়া বাধ্যতামূলক',
      'বিদেশি পর্যটকদের জন্য জেলা প্রশাসকের পূর্বানুমতি',
    ],
    rulesBn: 'বিকেল ৪টার পর দুর্গম রুটে প্রবেশ নিষিদ্ধ এবং প্রতিটি চেকপোস্টে নাম-ঠিকানা এন্ট্রি করতে হবে।',
    bestAdviceBn: 'ভ্রমণের আগে বর্তমান নিরাপত্তা নির্দেশনা ও গাইড তালিকা যাচাই করে নিন।',
  },
  {
    id: 'sajek-rangamati',
    districtId: 'rangamati',
    regionBn: 'সাজেক ভ্যালি ও রাঙ্গামাটি',
    regionEn: 'Sajek Valley & Rangamati',
    authorityBn: 'বাঘাইহাট আর্মি এসকর্ট চেকপোস্ট (খাগড়াছড়ি রুট)',
    docsBn: [
      'NID কার্ডের ফটোকপি (প্রতিটি সদস্যের)',
      'বিদেশি পর্যটকদের পাসপোর্ট ও ভিসা কপি সহ আগাম অনুমতি',
      'রিসোর্ট বুকিং কনফার্মেশন',
    ],
    rulesBn: 'সাজেক যাওয়া-আসা সাধারণত সকাল ও বিকেলের নির্ধারিত এসকর্ট সময়ে (কনভয়) সম্পন্ন করতে হয়।',
    bestAdviceBn: 'দীঘিনালা বা খাগড়াছড়ি থেকে সকালের এসকর্টের অন্তত ৩০ মিনিট আগে পৌঁছান।',
  },
  {
    id: 'sundarbans',
    districtId: 'khulna',
    regionBn: 'সুন্দরবন (করমজল, কটকা, হিরণ পয়েন্ট, দুবলার চর)',
    regionEn: 'Sundarbans Mangrove Reserve',
    authorityBn: 'বাংলাদেশ বন বিভাগ (খুলনা / মোংলা / সাতক্ষীরা রেঞ্জ)',
    docsBn: [
      'বন বিভাগের প্রবেশ পাস (ইকো-ট্যুর অপারেটরের মাধ্যমে)',
      'NID / পাসপোর্ট কপি',
      'সশস্ত্র বনরক্ষী (গার্ড) সাথে রাখা বাধ্যতামূলক',
    ],
    rulesBn: 'প্লাস্টিক বা অপচনশীল বর্জ্য ফেলা ও উচ্চশব্দে গান বাজানো সম্পূর্ণ নিষিদ্ধ।',
    bestAdviceBn: 'কেবল নিবন্ধিত ও ফিটনেস-সনদপ্রাপ্ত ট্যুরিস্ট লঞ্চ ব্যবহার করুন।',
  },
  {
    id: 'saint-martin',
    districtId: 'coxs-bazar',
    regionBn: 'সেন্টমার্টিন ও ছেঁড়া দ্বীপ',
    regionEn: "Saint Martin's Island",
    authorityBn: 'কক্সবাজার জেলা প্রশাসন ও বিআইডব্লিউটিএ / পরিবেশ অধিদপ্তর',
    docsBn: [
      'সরকার নির্ধারিত অনলাইন ট্রাভেল পাস (মৌসুমী সীমা অনুযায়ী)',
      'অনুমোদিত জাহাজের টিকেট ও NID কপি',
    ],
    rulesBn: 'ছেঁড়া দ্বীপে প্রবাল ও সামুদ্রিক কচ্ছপ সংরক্ষণে প্রবেশ ও রাত্রিযাপনে সরকারি বিধিনিষেধ কার্যকর থাকে।',
    bestAdviceBn: 'নভেম্বর–ফেব্রুয়ারি মৌসুমে যাত্রার আগে বর্তমান সরকারি ট্রাভেল পাস নির্দেশনা নিশ্চিত করুন।',
  },
];
