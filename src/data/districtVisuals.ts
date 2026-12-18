import type { District } from './types';

export interface DistrictVisualMeta {
  photo: string;
  landmarkCaptionBn: string;
}

export const DISTRICT_PHOTOS = {
  lalbaghDhaka: '/src/assets/images/landmark_lalbagh_heritage_1797096686413.jpg',
  bhawalSalGazipur: '/src/assets/images/bhawal_sal_gazipur_1797516778472.jpg',
  panamNagarHeritage: '/src/assets/images/panam_nagar_heritage_1797511062641.jpg',
  padmaSteelBridge: '/src/assets/images/padma_steel_bridge_1797511062888.jpg',
  mithamoinHaorKishoreganj: '/src/assets/images/mithamoin_haor_kishoreganj_1797516777753.jpg',
  padmaMunshiganj: '/src/assets/images/padma_boat_sunset_1797437484646.jpg',
  aerialDelta: '/src/assets/images/hero_bangladesh_aerial_1797096685499.jpg',
  coxsResortChattogram: '/src/assets/images/resort_coxs_luxury_1797096687759.jpg',
  saintMartinCoxs: '/src/assets/images/saint_martin_coral_1797437481883.jpg',
  sajekRangamati: '/src/assets/images/landmark_sajek_hills_1797096685199.jpg',
  nilgiriBandarban: '/src/assets/images/bandarban_nilgiri_hills_1797438944616.jpg',
  sundarbansKhulna: '/src/assets/images/landmark_sundarbans_mangrove_1797096685748.jpg',
  shatGombujBagerhat: '/src/assets/images/shat_gombuj_bagerhat_1797438943187.jpg',
  kuthibariKushtia: '/src/assets/images/kuthibari_shilaidaha_kushtia_1797516776911.jpg',
  jashoreFlowerFields: '/src/assets/images/jashore_flower_fields_1797511062860.jpg',
  barishalFloatingGuava: '/src/assets/images/barishal_floating_guava_1797511063801.jpg',
  kuakataPatuakhali: '/src/assets/images/kuakata_beach_patuakhali_1797438942868.jpg',
  jaflongSylhet: '/src/assets/images/jaflong_sylhet_stone_river_1797516776262.jpg',
  sylhetTea: '/src/assets/images/sylhet_tea_gardens_1797437482830.jpg',
  tanguarSunamganj: '/src/assets/images/tanguar_haor_sunamganj_1797438942256.jpg',
  mahasthangarhBogura: '/src/assets/images/mahasthangarh_citadel_bogura_1797516779891.jpg',
  paharpurNaogaon: '/src/assets/images/paharpur_terracotta_heritage_1797437483613.jpg',
  kantajewDinajpur: '/src/assets/images/kantajew_temple_dinajpur_1797438945096.jpg',
  tajhatRangpur: '/src/assets/images/rangpur_tajhat_palace_1797438945470.jpg',
  panchagarhKanchenjunga: '/src/assets/images/panchagarh_kanchenjunga_tea_1797511064806.jpg',
  shashiLodgeMymensingh: '/src/assets/images/shashi_lodge_mymensingh_1797516776650.jpg',
  birishiriBlueLagoon: '/src/assets/images/birishiri_blue_lagoon_1797511062107.jpg',
  culinaryBogura: '/src/assets/images/culinary_bangladesh_feast_1797096688200.jpg',
} as const;

export const DISTRICT_VISUAL_MAP: Record<string, DistrictVisualMeta> = {
  // ঢাকা বিভাগ (১৩ — প্রতিটি জেলার ছবি বিভাগে অনন্য)
  dhaka: {
    photo: DISTRICT_PHOTOS.lalbaghDhaka,
    landmarkCaptionBn: 'লালবাগ কেল্লা ও বুড়িগঙ্গা ঐতিহ্য',
  },
  gazipur: {
    photo: DISTRICT_PHOTOS.bhawalSalGazipur,
    landmarkCaptionBn: 'ভাওয়াল জাতীয় উদ্যান ও শালবন',
  },
  narayanganj: {
    photo: DISTRICT_PHOTOS.panamNagarHeritage,
    landmarkCaptionBn: 'পানাম নগর ও সোনারগাঁও লোকশিল্প',
  },
  manikganj: {
    photo: DISTRICT_PHOTOS.shashiLodgeMymensingh,
    landmarkCaptionBn: 'বালিয়াটি জমিদার বাড়ি ও প্রাসাদ স্থাপত্য',
  },
  munshiganj: {
    photo: DISTRICT_PHOTOS.padmaSteelBridge,
    landmarkCaptionBn: 'মাওয়া পদ্মা সেতু ও নদী বন্দর',
  },
  narsingdi: {
    photo: DISTRICT_PHOTOS.mahasthangarhBogura,
    landmarkCaptionBn: 'উয়ারী-বটেশ্বর প্রাচীন দুর্গনগরী',
  },
  faridpur: {
    photo: DISTRICT_PHOTOS.padmaMunshiganj,
    landmarkCaptionBn: 'পদ্মা নদীর পাড় ও পল্লীকবি জসীমউদ্দীন স্মৃতি',
  },
  gopalganj: {
    photo: DISTRICT_PHOTOS.aerialDelta,
    landmarkCaptionBn: 'মধুমতি নদ-নদী ও টুঙ্গিপাড়া সবুজ ব-দ্বীপ',
  },
  madaripur: {
    photo: DISTRICT_PHOTOS.barishalFloatingGuava,
    landmarkCaptionBn: 'শকুনি লেক ও আড়িয়াল খাঁ নৌ-জীবন',
  },
  rajbari: {
    photo: DISTRICT_PHOTOS.kuakataPatuakhali,
    landmarkCaptionBn: 'গোয়ালন্দ পদ্মার চরাঞ্চল ও বিস্তীর্ণ পাড়',
  },
  shariatpur: {
    photo: DISTRICT_PHOTOS.kuthibariKushtia,
    landmarkCaptionBn: 'কার্তিকপুর জমিদারবাড়ি ও ঐতিহাসিক স্থাপত্য',
  },
  kishoreganj: {
    photo: DISTRICT_PHOTOS.mithamoinHaorKishoreganj,
    landmarkCaptionBn: 'মিঠামইন অল-ওয়েদার হাওর সড়ক ও নিকলী',
  },
  tangail: {
    photo: DISTRICT_PHOTOS.shatGombujBagerhat,
    landmarkCaptionBn: 'আতিয়া জামে মসজিদ ও প্রাচীন টেরাকোটা স্থাপত্য',
  },

  // চট্টগ্রাম বিভাগ (১১ — প্রতিটি জেলার ছবি বিভাগে অনন্য)
  chattogram: {
    photo: DISTRICT_PHOTOS.coxsResortChattogram,
    landmarkCaptionBn: 'পতেঙ্গা সমুদ্রসৈকত ও পাহাড়ি উপকূল',
  },
  'coxs-bazar': {
    photo: DISTRICT_PHOTOS.saintMartinCoxs,
    landmarkCaptionBn: 'সেন্টমার্টিন প্রবাল দ্বীপ ও কক্সবাজার সৈকত',
  },
  rangamati: {
    photo: DISTRICT_PHOTOS.sajekRangamati,
    landmarkCaptionBn: 'সাজেক ভ্যালি ও কাপ্তাই পাহাড়ি উপত্যকা',
  },
  bandarban: {
    photo: DISTRICT_PHOTOS.nilgiriBandarban,
    landmarkCaptionBn: 'নীলগিরি ও কেওক্রাডং পর্বতশ্রেণি',
  },
  khagrachhari: {
    photo: DISTRICT_PHOTOS.jaflongSylhet,
    landmarkCaptionBn: 'আলুটিলা পাহাড়, রিছাং ঝরনা ও পাহাড়ি ছড়া',
  },
  cumilla: {
    photo: DISTRICT_PHOTOS.paharpurNaogaon,
    landmarkCaptionBn: 'ময়নামতি শালবন বৌদ্ধ বিহার (প্রত্নতত্ত্ব)',
  },
  brahmanbaria: {
    photo: DISTRICT_PHOTOS.mithamoinHaorKishoreganj,
    landmarkCaptionBn: 'তিতাস নদী ও পূর্বাঞ্চলীয় হাওর-সড়ক',
  },
  chandpur: {
    photo: DISTRICT_PHOTOS.padmaMunshiganj,
    landmarkCaptionBn: 'পদ্মা-মেঘনার ত্রিমোহনা ও বড় স্টেশন ঘাট',
  },
  feni: {
    photo: DISTRICT_PHOTOS.jashoreFlowerFields,
    landmarkCaptionBn: 'মুহুরী প্রজেক্ট ও সবুজ প্রান্তর',
  },
  lakshmipur: {
    photo: DISTRICT_PHOTOS.panamNagarHeritage,
    landmarkCaptionBn: 'দালালবাজার জমিদারবাড়ি ও ঐতিহাসিক ভবন',
  },
  noakhali: {
    photo: DISTRICT_PHOTOS.sundarbansKhulna,
    landmarkCaptionBn: 'নিঝুম দ্বীপ জাতীয় উদ্যান ও কেওড়া বন',
  },

  // রাজশাহী বিভাগ (৮ — প্রতিটি জেলার ছবি বিভাগে অনন্য)
  rajshahi: {
    photo: DISTRICT_PHOTOS.kuthibariKushtia,
    landmarkCaptionBn: 'পুঠিয়া ও বাঘা লাল ইটের ঐতিহ্যবাহী স্থাপত্য',
  },
  bogura: {
    photo: DISTRICT_PHOTOS.mahasthangarhBogura,
    landmarkCaptionBn: 'মহাস্থানগড় প্রাচীন দুর্গনগরী ও করতোয়া',
  },
  pabna: {
    photo: DISTRICT_PHOTOS.padmaSteelBridge,
    landmarkCaptionBn: 'শতবর্ষী হার্ডিঞ্জ ব্রিজ ও পদ্মা তীর',
  },
  natore: {
    photo: DISTRICT_PHOTOS.tajhatRangpur,
    landmarkCaptionBn: 'উত্তরা গণভবন (দীঘাপতিয়া রাজবাড়ি)',
  },
  naogaon: {
    photo: DISTRICT_PHOTOS.paharpurNaogaon,
    landmarkCaptionBn: 'পাহাড়পুর সোমপুর মহাবিহার (ইউনেস্কো)',
  },
  chapainawabganj: {
    photo: DISTRICT_PHOTOS.shatGombujBagerhat,
    landmarkCaptionBn: 'ছোট সোনা মসজিদ ও গৌড় সুলতানি স্থাপত্য',
  },
  joypurhat: {
    photo: DISTRICT_PHOTOS.kantajewDinajpur,
    landmarkCaptionBn: 'হিন্দা-কসবা মসজিদ ও প্রাচীন বরেন্দ্র শিল্প',
  },
  sirajganj: {
    photo: DISTRICT_PHOTOS.padmaMunshiganj,
    landmarkCaptionBn: 'যমুনা নদী পাড় ও শাহজাদপুর রবীন্দ্র কাছারি',
  },

  // খুলনা বিভাগ (১০ — প্রতিটি জেলার ছবি বিভাগে অনন্য)
  khulna: {
    photo: DISTRICT_PHOTOS.sundarbansKhulna,
    landmarkCaptionBn: 'সুন্দরবন ম্যানগ্রোভ ও করমজল',
  },
  bagerhat: {
    photo: DISTRICT_PHOTOS.shatGombujBagerhat,
    landmarkCaptionBn: 'ষাট গম্বুজ মসজিদ (ইউনেস্কো বিশ্ব ঐতিহ্য)',
  },
  satkhira: {
    photo: DISTRICT_PHOTOS.aerialDelta,
    landmarkCaptionBn: 'সাতক্ষীরা নদী-বদ্বীপ ও মুন্সীগঞ্জ ম্যানগ্রোভ',
  },
  jashore: {
    photo: DISTRICT_PHOTOS.jashoreFlowerFields,
    landmarkCaptionBn: 'গদখালী ফুলের রাজধানী ও সূর্যোদয়',
  },
  jhenaidah: {
    photo: DISTRICT_PHOTOS.mahasthangarhBogura,
    landmarkCaptionBn: 'বারোবাজার প্রাচীন সুলতানি প্রত্নতত্ত্ব',
  },
  magura: {
    photo: DISTRICT_PHOTOS.kantajewDinajpur,
    landmarkCaptionBn: 'রাজা সীতারাম রায়ের প্রাচীন স্থাপত্য',
  },
  narail: {
    photo: DISTRICT_PHOTOS.padmaMunshiganj,
    landmarkCaptionBn: 'চিত্রা নদী ও এস এম সুলতান কমপ্লেক্স',
  },
  kushtia: {
    photo: DISTRICT_PHOTOS.kuthibariKushtia,
    landmarkCaptionBn: 'শিলাইদহ রবীন্দ্র কুঠিবাড়ি ও লালন আখড়া',
  },
  chuadanga: {
    photo: DISTRICT_PHOTOS.bhawalSalGazipur,
    landmarkCaptionBn: 'দর্শনা সবুজ প্রান্তর ও কেরু উদ্যান',
  },
  meherpur: {
    photo: DISTRICT_PHOTOS.lalbaghDhaka,
    landmarkCaptionBn: 'মুজিবনগর স্মৃতিসৌধ ও ঐতিহাসিক আম্রকানন',
  },

  // বরিশাল বিভাগ (৬ — প্রতিটি জেলার ছবি বিভাগে অনন্য)
  barishal: {
    photo: DISTRICT_PHOTOS.padmaMunshiganj,
    landmarkCaptionBn: 'কীর্তনখোলা নদী ও দক্ষিণাঞ্চলের নৌ-ঐতিহ্য',
  },
  patuakhali: {
    photo: DISTRICT_PHOTOS.kuakataPatuakhali,
    landmarkCaptionBn: 'কুয়াকাটা সমুদ্রসৈকত — সূর্যোদয় ও সূর্যাস্ত',
  },
  bhola: {
    photo: DISTRICT_PHOTOS.saintMartinCoxs,
    landmarkCaptionBn: 'চর কুকরি-মুকরি ও মনপুরা দ্বীপ সৈকত',
  },
  barguna: {
    photo: DISTRICT_PHOTOS.sundarbansKhulna,
    landmarkCaptionBn: 'টেংরাগিরি বনাঞ্চল ও শুভসন্ধ্যা সৈকত',
  },
  jhalokathi: {
    photo: DISTRICT_PHOTOS.barishalFloatingGuava,
    landmarkCaptionBn: 'ভিমরুলি ভাসমান পেয়ারা বাজার ও সুগন্ধা',
  },
  pirojpur: {
    photo: DISTRICT_PHOTOS.aerialDelta,
    landmarkCaptionBn: 'আটঘর-কুড়িয়ানা খাল ও সবুজ ব-দ্বীপ',
  },

  // সিলেট বিভাগ (৪ — প্রতিটি জেলার ছবি বিভাগে অনন্য)
  sylhet: {
    photo: DISTRICT_PHOTOS.jaflongSylhet,
    landmarkCaptionBn: 'জাফলং পাথরের নদী, ডাউকি ও ঝরনা',
  },
  moulvibazar: {
    photo: DISTRICT_PHOTOS.sylhetTea,
    landmarkCaptionBn: 'শ্রীমঙ্গল সবুজ চা-বাগান ও লাউয়াছড়া',
  },
  habiganj: {
    photo: DISTRICT_PHOTOS.bhawalSalGazipur,
    landmarkCaptionBn: 'সাতছড়ি জাতীয় উদ্যান ও সবুজ অরণ্য',
  },
  sunamganj: {
    photo: DISTRICT_PHOTOS.tanguarSunamganj,
    landmarkCaptionBn: 'টাঙ্গুয়ার হাওর, নীলাদ্রি লেক ও জাদুকাটা',
  },

  // রংপুর বিভাগ (৮ — প্রতিটি জেলার ছবি বিভাগে অনন্য)
  rangpur: {
    photo: DISTRICT_PHOTOS.tajhatRangpur,
    landmarkCaptionBn: 'তাজহাট জমিদার বাড়ি ও জাদুঘর',
  },
  dinajpur: {
    photo: DISTRICT_PHOTOS.kantajewDinajpur,
    landmarkCaptionBn: 'কান্তজিউ নবরত্ন মন্দির ও রামসাগর',
  },
  gaibandha: {
    photo: DISTRICT_PHOTOS.padmaMunshiganj,
    landmarkCaptionBn: 'বালাসী ঘাট ও ব্রহ্মপুত্র নদীবন্দর',
  },
  kurigram: {
    photo: DISTRICT_PHOTOS.padmaSteelBridge,
    landmarkCaptionBn: 'ধরলা সেতু ও চিলমারী নদীবন্দর',
  },
  lalmonirhat: {
    photo: DISTRICT_PHOTOS.mithamoinHaorKishoreganj,
    landmarkCaptionBn: 'তিস্তা ব্যারেজ ও জলরাশি প্রান্তর',
  },
  nilphamari: {
    photo: DISTRICT_PHOTOS.tanguarSunamganj,
    landmarkCaptionBn: 'নীলসাগর দিঘি ও শান্ত জলরাশি',
  },
  panchagarh: {
    photo: DISTRICT_PHOTOS.panchagarhKanchenjunga,
    landmarkCaptionBn: 'তেঁতুলিয়া চা-বাগান থেকে হিমালয় কাঞ্চনজঙ্ঘা',
  },
  thakurgaon: {
    photo: DISTRICT_PHOTOS.shatGombujBagerhat,
    landmarkCaptionBn: 'ছোট বালিয়া জামে মসজিদ ও ঐতিহ্যবাহী স্থাপত্য',
  },

  // ময়মনসিংহ বিভাগ (৪ — প্রতিটি জেলার ছবি বিভাগে অনন্য)
  mymensingh: {
    photo: DISTRICT_PHOTOS.shashiLodgeMymensingh,
    landmarkCaptionBn: 'শশীলজ (ময়মনসিংহ রাজবাড়ি) ও জয়নুল সংগ্রহশালা',
  },
  jamalpur: {
    photo: DISTRICT_PHOTOS.padmaMunshiganj,
    landmarkCaptionBn: 'বাহাদুরাবাদ যমুনা ঘাট ও সবুজ চরাঞ্চল',
  },
  netrokona: {
    photo: DISTRICT_PHOTOS.birishiriBlueLagoon,
    landmarkCaptionBn: 'বিরিশিরি চীনামাটির নীল পাহাড় ও সোমেশ্বরী',
  },
  sherpur: {
    photo: DISTRICT_PHOTOS.bhawalSalGazipur,
    landmarkCaptionBn: 'গজনী অবকাশ ও মধুটিলা শালবন ইকোপার্ক',
  },
};

export function getDistrictVisualMeta(district: District): DistrictVisualMeta {
  return (
    DISTRICT_VISUAL_MAP[district.id] ?? {
      photo: DISTRICT_PHOTOS.aerialDelta,
      landmarkCaptionBn: district.attractions[0]?.nameBn ?? district.nameBn,
    }
  );
}
