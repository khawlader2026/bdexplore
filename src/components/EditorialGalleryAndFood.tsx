import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Utensils, ArrowUpRight, Compass, MapPin } from 'lucide-react';
import type { District } from '../data/types';
import { getDistrictById, toBengaliDigits } from '../data/districts';
import { DISTRICT_PHOTOS } from '../data/districtVisuals';
import { Tilt3DCard } from './Tilt3DCard';

interface EditorialGalleryAndFoodProps {
  onSelectDistrict: (district: District) => void;
}

const LEAD_STORIES = [
  {
    districtId: 'sylhet',
    kickerBn: 'সিলেট জেলা · পিয়াইন নদী ও মেঘালয় সীমান্ত',
    titleBn: 'জাফলংয়ের স্বচ্ছ নীল জল, পাথরের স্তূপ ও ঝরনা',
    subtitleBn: 'সবুজ পাহাড়ের পাদদেশে হিমশীতল জলস্রোত ও রঙিন পাথরের প্রাকৃতিক সংগ্রহশালা।',
    image: DISTRICT_PHOTOS.jaflongSylhet,
  },
  {
    districtId: 'kishoreganj',
    kickerBn: 'কিশোরগঞ্জ জেলা · মিঠামইন-অষ্টগ্রাম',
    titleBn: 'বিস্তীর্ণ হাওরের বুকে অল-ওয়েদার সড়ক',
    subtitleBn: 'বর্ষার রুপালি জলরাশির মাঝ দিয়ে বয়ে চলা বাংলাদেশের অন্যতম দৃষ্টিনন্দন জলপথ।',
    image: DISTRICT_PHOTOS.mithamoinHaorKishoreganj,
  },
];

const SECONDARY_STORIES = [
  {
    districtId: 'kushtia',
    titleBn: 'শিলাইদহ রবীন্দ্র কুঠিবাড়ি',
    subtitleBn: 'কুষ্টিয়া · লাল ইটের ঐতিহাসিক ত্রি-তল জমিদার ভবন',
    image: DISTRICT_PHOTOS.kuthibariKushtia,
  },
  {
    districtId: 'mymensingh',
    titleBn: 'ঐতিহ্যবাহী শশীলজ প্রাসাদ',
    subtitleBn: 'ময়মনসিংহ · শ্বেতপাথরের ফোয়ারা ও প্রাচীন রাজবাড়ি',
    image: DISTRICT_PHOTOS.shashiLodgeMymensingh,
  },
  {
    districtId: 'gazipur',
    titleBn: 'ভাওয়াল জাতীয় উদ্যান ও শালবন',
    subtitleBn: 'গাজীপুর · সূর্যরশ্মিতে ঘেরা সুউচ্চ শালবৃক্ষের অরণ্য',
    image: DISTRICT_PHOTOS.bhawalSalGazipur,
  },
  {
    districtId: 'bogura',
    titleBn: 'প্রাচীন মহাস্থানগড় দুর্গনগরী',
    subtitleBn: 'বগুড়া · করতোয়া নদীর তীরে পুণ্ড্রবর্ধনের ধ্বংসাবশেষ',
    image: DISTRICT_PHOTOS.mahasthangarhBogura,
  },
  {
    districtId: 'panchagarh',
    titleBn: 'তেঁতুলিয়া থেকে কাঞ্চনজঙ্ঘা',
    subtitleBn: 'পঞ্চগড় · সমতলের চা-বাগানের ওপরে হিমালয় চূড়া',
    image: DISTRICT_PHOTOS.panchagarhKanchenjunga,
  },
  {
    districtId: 'netrokona',
    titleBn: 'বিরিশিরির চীনামাটির নীল হ্রদ',
    subtitleBn: 'নেত্রকোণা · সাদা-গেরুয়া পাহাড় ও ফিরোজা জলরাশি',
    image: DISTRICT_PHOTOS.birishiriBlueLagoon,
  },
  {
    districtId: 'jhalokathi',
    titleBn: 'ভিমরুলি ভাসমান পেয়ারা বাজার',
    subtitleBn: 'ঝালকাঠি · শত শত নৌকায় দক্ষিণাঞ্চলের জলের বাজার',
    image: DISTRICT_PHOTOS.barishalFloatingGuava,
  },
  {
    districtId: 'narayanganj',
    titleBn: 'ঐতিহাসিক পানাম নগর',
    subtitleBn: 'নারায়ণগঞ্জ · সোনারগাঁওয়ের শতবর্ষী লাল ইটের প্রাসাদ',
    image: DISTRICT_PHOTOS.panamNagarHeritage,
  },
  {
    districtId: 'pabna',
    titleBn: 'শতবর্ষী হার্ডিঞ্জ ব্রিজ',
    subtitleBn: 'পাবনা · পদ্মা নদীর ওপর গোধূলির ইস্পাত-স্থাপত্য',
    image: DISTRICT_PHOTOS.padmaSteelBridge,
  },
  {
    districtId: 'jashore',
    titleBn: 'গদখালী ফুলের রাজধানী',
    subtitleBn: 'যশোর · সূর্যোদয়ে গাঁদা ও গোলাপের দিগন্তবিস্তৃত মাঠ',
    image: DISTRICT_PHOTOS.jashoreFlowerFields,
  },
];

const SIGNATURE_FOODS = [
  {
    districtId: 'bogura',
    dishBn: 'বগুড়ার মাটির হাঁড়ির দই',
    regionBn: 'বগুড়া জেলা · রাজশাহী বিভাগ',
    noteBn: 'শেরপুরের ঘন দুধের সোনালি সরযুক্ত ঐতিহ্যবাহী মিষ্টি দই',
  },
  {
    districtId: 'dhaka',
    dishBn: 'পুরান ঢাকার কাচ্চি ও বাকরখানি',
    regionBn: 'ঢাকা জেলা · কেন্দ্রীয় ঐতিহ্য',
    noteBn: 'নাজিরাবাজার ও চকবাজারের খাসির কাচ্চি ও মচমচে বাকরখানি',
  },
  {
    districtId: 'chandpur',
    dishBn: 'পদ্মা-মেঘনার তাজা ইলিশ',
    regionBn: 'চাঁদপুর জেলা · চট্টগ্রাম বিভাগ',
    noteBn: 'বড় স্টেশন ঘাটের রুপালি ইলিশ ভাজা ও সরষে ইলিশ',
  },
  {
    districtId: 'natore',
    dishBn: 'নাটোরের আসল কাঁচাগোল্লা',
    regionBn: 'নাটোর জেলা · রাজশাহী বিভাগ',
    noteBn: '২৫০ বছরের প্রাচীন খাঁটি ছানা ও চিনির ঐতিহ্যবাহী মিষ্টান্ন',
  },
  {
    districtId: 'sylhet',
    dishBn: 'সাতকড়া দিয়ে গরুর মাংস ও সাত রঙা চা',
    regionBn: 'সিলেট ও মৌলভীবাজার জেলা',
    noteBn: 'পাহাড়ি লেবুজাতীয় সুগন্ধি সাতকড়া ও শ্রীমঙ্গলের নীলকণ্ঠ চা',
  },
  {
    districtId: 'cumilla',
    dishBn: 'কুমিল্লার মাতৃভাণ্ডার রসমালাই',
    regionBn: 'কুমিল্লা জেলা · চট্টগ্রাম বিভাগ',
    noteBn: 'ঘন ক্ষীরসা ও ছোট রসমণ্ডের ভৌগোলিক নির্দেশক (GI) স্বাদ',
  },
];

export const EditorialGalleryAndFood: React.FC<EditorialGalleryAndFoodProps> = ({
  onSelectDistrict,
}) => {
  const openById = (id: string) => {
    const d = getDistrictById(id);
    if (d) onSelectDistrict(d);
  };

  const galleryRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: galleryRef,
    offset: ['start end', 'end start'],
  });
  const leadParallaxY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%']);

  return (
    <div className="space-y-16">
      {/* Curatorial Visual Monograph — Twelve Distinct Districts */}
      <section ref={galleryRef} id="gallery-section" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
          <div>
            <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>জেলাভিত্তিক অনন্য রিয়েল ফটোগ্রাফি গ্যালারি</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold mt-1 text-[#ECF5F1]">
              জেলার নিজস্ব ঐতিহ্য ও প্রকৃতির ৩ডি গ্যালারি
            </h2>
            <p className="text-sm text-[#9CB3AA] mt-1">
              প্রতিটি ছবি নির্দিষ্ট জেলার বাস্তব স্থাপত্য ও প্রকৃতি — ক্লিক করে সেই জেলার পূর্ণাঙ্গ গাইড দেখুন
            </p>
          </div>
          <div className="text-xs font-mono-num text-[#9CB3AA]">
            ১২টি বিশেষ ফটোগ্রাফিক অধ্যায়
          </div>
        </div>

        {/* Tier 1: Two Interactive 3D-Tilt Lead Monograph Cards with Scroll Parallax */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {LEAD_STORIES.map((story, idx) => (
            <Tilt3DCard key={story.districtId} maxTiltDeg={5} className="h-72 md:h-80">
              <button
                type="button"
                onClick={() => openById(story.districtId)}
                className="group relative w-full h-full rounded-2xl overflow-hidden card-3d text-left cursor-pointer"
              >
                <motion.img
                  src={story.image}
                  alt={story.titleBn}
                  referrerPolicy="no-referrer"
                  style={{ y: leadParallaxY }}
                  className="w-full h-[116%] -top-[8%] relative object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#040B08]/95 via-[#040B08]/40 to-[#040B08]/20 p-6 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-num text-amber-300 font-semibold">
                      ০{toBengaliDigits(idx + 1)}.
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-300 opacity-85 group-hover:opacity-100 transition-opacity">
                      <span>গাইড খুলুন</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <div>
                    <div className="text-xs text-emerald-300 font-medium">{story.kickerBn}</div>
                    <div className="text-xl md:text-2xl font-bold mt-1 leading-snug">
                      {story.titleBn}
                    </div>
                    <p className="text-xs md:text-sm text-emerald-100/80 mt-1.5 max-w-lg line-clamp-2">
                      {story.subtitleBn}
                    </p>
                  </div>
                </div>
              </button>
            </Tilt3DCard>
          ))}
        </div>

        {/* Tier 2: Curated 3D Photo Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 perspective-stage">
          {SECONDARY_STORIES.map((item) => (
            <button
              key={item.districtId}
              type="button"
              onClick={() => openById(item.districtId)}
              className="group relative rounded-2xl overflow-hidden card-3d h-56 text-left cursor-pointer"
            >
              <img
                src={item.image}
                alt={item.titleBn}
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#040B08]/95 via-[#040B08]/30 to-transparent p-4 flex flex-col justify-end text-white">
                <div className="text-sm font-bold leading-snug group-hover:text-emerald-300 transition-colors">
                  {item.titleBn}
                </div>
                <div className="text-[11px] text-emerald-100/75 mt-1 line-clamp-2">
                  {item.subtitleBn}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Dark 3D Regional Culinary Heritage Showcase with Warm Brass Accent */}
      <section className="surface-3d-brass rounded-2xl p-6 md:p-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-2.5">
            <div className="text-xs text-amber-400 font-medium flex items-center gap-1.5">
              <Utensils className="w-3.5 h-3.5" />
              <span>ভৌগোলিক ও আঞ্চলিক স্বাদ</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-[#ECF5F1]">
              বাংলার বিখ্যাত আঞ্চলিক খাবার
            </h2>
            <p className="text-sm text-[#9CB3AA] leading-relaxed max-w-2xl">
              কাচ্চি বিরিয়ানি, পদ্মার ইলিশ, বগুড়ার দই, নাটোরের কাঁচাগোল্লা ও কুমিল্লার রসমালাই — যেকোনো খাবারে ক্লিক করে সেই জেলার সেরা খাবার ও কোথায় পাবেন তা জানুন।
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="relative h-44 lg:h-full min-h-[176px] rounded-2xl overflow-hidden border border-amber-400/20">
              <img
                src={DISTRICT_PHOTOS.culinaryBogura}
                alt="বাংলার ঐতিহ্যবাহী খাবার — কাচ্চি, ইলিশ ও মিষ্টান্ন"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#040B08]/90 via-transparent to-transparent p-4 flex items-end">
                <span className="text-xs font-medium text-amber-300">
                  ঐতিহ্যবাহী বাঙালি ভোজন ও জিআই স্বাদ
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-5 border-t border-amber-400/15">
          {SIGNATURE_FOODS.map((food) => (
            <button
              key={food.dishBn}
              type="button"
              onClick={() => openById(food.districtId)}
              className="text-left rounded-xl well-3d hover:border-amber-400/45 p-4 flex flex-col justify-between gap-2 cursor-pointer group transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-amber-400 font-medium">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{food.regionBn}</span>
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#9CB3AA] group-hover:text-amber-300 transition-colors" />
              </div>
              <div className="text-base font-bold text-[#ECF5F1] group-hover:text-amber-200 transition-colors">
                {food.dishBn}
              </div>
              <p className="text-xs text-[#9CB3AA] leading-relaxed">{food.noteBn}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
