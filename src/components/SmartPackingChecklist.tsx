import React, { useEffect, useMemo, useState } from 'react';
import { Backpack, Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { District } from '../data/types';
import type { WeatherVisualKind } from '../lib/liveWeather';
import { useSeasonTheme } from '../lib/seasonTheme';
import { useLanguage } from '../lib/i18n';

interface PackingItem {
  id: string;
  labelBn: string;
  labelEn: string;
  categoryBn: string;
  custom?: boolean;
}

interface SmartPackingChecklistProps {
  district: District;
  liveWeatherKind: WeatherVisualKind;
}

const CHECKED_STORAGE_KEY = 'bd64_packing_checked_v1';
const CUSTOM_STORAGE_KEY = 'bd64_packing_custom_v1';

const BASE_ITEMS: PackingItem[] = [
  { id: 'nid', labelBn: 'জাতীয় পরিচয়পত্র (NID) ও ফটোকপি', labelEn: 'NID Card & Photocopy', categoryBn: 'প্রয়োজনীয়' },
  { id: 'cash', labelBn: 'নগদ টাকা ও বিকাশ/নগদ ব্যালেন্স', labelEn: 'Cash & MFS Balance', categoryBn: 'প্রয়োজনীয়' },
  { id: 'powerbank', labelBn: 'পাওয়ার ব্যাংক ও চার্জার কেবল', labelEn: 'Power Bank & Cables', categoryBn: 'ইলেকট্রনিক্স' },
  { id: 'medkit', labelBn: 'প্রাথমিক ওষুধ, স্যালাইন ও ব্যান্ডেজ', labelEn: 'First-Aid, ORS & Bandages', categoryBn: 'স্বাস্থ্য' },
  { id: 'water', labelBn: 'পুনর্ব্যবহারযোগ্য পানির বোতল', labelEn: 'Reusable Water Bottle', categoryBn: 'প্রয়োজনীয়' },
  { id: 'toiletries', labelBn: 'ব্রাশ, স্যানিটাইজার ও টিস্যু প্যাক', labelEn: 'Toiletries, Sanitizer & Tissues', categoryBn: 'ব্যক্তিগত' },
];

export const SmartPackingChecklist: React.FC<SmartPackingChecklistProps> = ({
  district,
  liveWeatherKind,
}) => {
  const { lang, tr, num } = useLanguage();
  const { season } = useSeasonTheme();

  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CHECKED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [customItems, setCustomItems] = useState<PackingItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as PackingItem[]) : [];
    } catch {
      return [];
    }
  });

  const [newItemText, setNewItemText] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(CHECKED_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // ignore
    }
  }, [checkedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(customItems));
    } catch {
      // ignore
    }
  }, [customItems]);

  const terrainTag = useMemo(() => {
    if (district.elevationLevel === 3) {
      return { id: 'hills', bn: 'পাহাড়ি অঞ্চল', en: 'Hill Terrain' };
    }
    if (
      district.elevationLevel === 1 ||
      ['coxs-bazar', 'patuakhali', 'bhola', 'barguna', 'khulna', 'bagerhat', 'satkhira'].includes(
        district.id,
      )
    ) {
      return { id: 'coast', bn: 'উপকূল ও ব-দ্বীপ', en: 'Coastal / Sundarbans' };
    }
    if (['sunamganj', 'sylhet', 'kishoreganj', 'netrokona', 'barishal', 'pirojpur'].includes(district.id)) {
      return { id: 'haor', bn: 'হাওর ও নদীবেষ্টিত', en: 'Haor & River' };
    }
    return { id: 'plains', bn: 'সমভূমি ও ঐতিহ্য', en: 'Plains & Heritage' };
  }, [district.elevationLevel, district.id]);

  const recommendedItems = useMemo<PackingItem[]>(() => {
    const items: PackingItem[] = [...BASE_ITEMS];

    if (terrainTag.id === 'hills') {
      items.push(
        { id: 'trek_shoes', labelBn: 'গ্রিপযুক্ত ট্রেকিং জুতা ও মোজা', labelEn: 'Trekking Shoes & Socks', categoryBn: 'পাহাড়' },
        { id: 'mosquito', labelBn: 'মশা ও জোঁক নিরোধক ক্রিম/লবণ', labelEn: 'Insect & Leech Repellent', categoryBn: 'পাহাড়' },
        { id: 'torch', labelBn: 'হেডল্যাম্প বা ছোট টর্চলাইট', labelEn: 'Headlamp or Compact Torch', categoryBn: 'পাহাড়' },
      );
    } else if (terrainTag.id === 'coast') {
      items.push(
        { id: 'sunscreen', labelBn: 'সানস্ক্রিন (SPF 50+) ও সানগ্লাস', labelEn: 'Sunscreen SPF 50+ & Sunglasses', categoryBn: 'উপকূল' },
        { id: 'sandals', labelBn: 'ওয়াটারপ্রুফ স্যান্ডেল ও বাড়তি গামছা', labelEn: 'Waterproof Sandals & Towel', categoryBn: 'উপকূল' },
        { id: 'drybag', labelBn: 'ফোন ও মানিব্যাগের জন্য ওয়াটারপ্রুফ পাউচ', labelEn: 'Waterproof Phone Pouch', categoryBn: 'উপকূল' },
      );
    } else if (terrainTag.id === 'haor') {
      items.push(
        { id: 'drybag_haor', labelBn: 'পলিথিন/ড্রাই-ব্যাগ (নৌকায় সুরক্ষার জন্য)', labelEn: 'Dry-bag for Boat Rides', categoryBn: 'হাওর' },
        { id: 'sunglass_haor', labelBn: 'রোদচশমা, ক্যাপ ও সানস্ক্রিন', labelEn: 'Cap, Sunglasses & Sunscreen', categoryBn: 'হাওর' },
      );
    } else {
      items.push({
        id: 'comfort_shoes',
        labelBn: 'আরামদায়ক হাঁটার জুতা ও সুতির পোশাক',
        labelEn: 'Comfortable Walking Shoes & Cotton Wear',
        categoryBn: 'সমভূমি',
      });
    }

    if (
      liveWeatherKind === 'rain' ||
      liveWeatherKind === 'storm' ||
      season === 'barsha'
    ) {
      items.push(
        { id: 'raincoat', labelBn: 'ছাতা বা হালকা রেইনকোট', labelEn: 'Umbrella or Raincoat', categoryBn: 'আবহাওয়া' },
        { id: 'zipbag', labelBn: 'ভেজা কাপড়ের জন্য জিপলক ব্যাগ', labelEn: 'Ziplock Bag for Wet Clothes', categoryBn: 'আবহাওয়া' },
      );
    } else if (season === 'sheet' || season === 'hemanta' || liveWeatherKind === 'fog') {
      items.push(
        { id: 'jacket', labelBn: 'হালকা জ্যাকেট/শাল (রাতের ঠান্ডায়)', labelEn: 'Light Jacket or Shawl', categoryBn: 'শীতকালীন' },
        { id: 'lipbalm', labelBn: 'লোশন ও লিপবাম', labelEn: 'Moisturizer & Lip Balm', categoryBn: 'শীতকালীন' },
      );
    } else {
      items.push({
        id: 'cap',
        labelBn: 'ক্যাপ/হ্যাট ও হালকা সুতির টি-শার্ট',
        labelEn: 'Cap/Hat & Breathable Cotton Shirts',
        categoryBn: 'আবহাওয়া',
      });
    }

    return [...items, ...customItems];
  }, [terrainTag.id, liveWeatherKind, season, customItems]);

  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);
  const doneCount = recommendedItems.filter((it) => checkedSet.has(it.id)).length;
  const progressPct = Math.round((doneCount / Math.max(1, recommendedItems.length)) * 100);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newItemText.trim();
    if (!text) return;
    setCustomItems((prev) => [
      ...prev,
      {
        id: `custom_${Date.now()}`,
        labelBn: text,
        labelEn: text,
        categoryBn: 'ব্যক্তিগত',
        custom: true,
      },
    ]);
    setNewItemText('');
  };

  const handleDeleteCustom = (id: string) => {
    setCustomItems((prev) => prev.filter((item) => item.id !== id));
    setCheckedIds((prev) => prev.filter((x) => x !== id));
  };

  return (
    <div className="surface-3d rounded-2xl p-5 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-emerald-400/15">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border border-emerald-400/35 bg-emerald-500/12 flex items-center justify-center shrink-0">
            <Backpack className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <h3 className="text-base md:text-lg font-bold text-[#ECF5F1]">
              {tr(
                `${district.nameBn} ভ্রমণের স্মার্ট প্যাকিং লিস্ট`,
                `Smart Packing List for ${district.nameEn}`,
              )}
            </h3>
            <p className="text-xs text-[#9CB3AA]">
              {lang === 'bn' ? terrainTag.bn : terrainTag.en}{' '}
              <span aria-hidden="true">·</span>{' '}
              {liveWeatherKind === 'rain' || liveWeatherKind === 'storm'
                ? tr('বৃষ্টিস্নাত আবহাওয়া অনুযায়ী সাজানো', 'Adjusted for rain/storm')
                : season === 'sheet' || liveWeatherKind === 'fog'
                  ? tr('শীতল আবহাওয়া অনুযায়ী সাজানো', 'Adjusted for cool/misty weather')
                  : tr('সাধারণ ভ্রমণ আবহাওয়া অনুযায়ী সাজানো', 'Tailored for current weather')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-num text-xs font-bold text-amber-300">
            {num(doneCount)} / {num(recommendedItems.length)} ({num(progressPct)}%)
          </span>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={() => setCheckedIds([])}
              className="px-2.5 py-1.5 rounded-lg well-3d text-xs text-[#9CB3AA] hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{tr('রিসেট', 'Reset')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="w-full h-2 rounded-full well-3d overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-300"
          style={{ width: `${Math.max(2, progressPct)}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {recommendedItems.map((item) => {
          const checked = checkedSet.has(item.id);
          return (
            <div
              key={item.id}
              className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                checked
                  ? 'bg-emerald-950/55 border-emerald-400/50'
                  : 'well-3d hover:border-emerald-400/35'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
              >
                <span
                  className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 ${
                    checked
                      ? 'bg-emerald-500 text-black'
                      : 'border border-emerald-400/35 bg-[#040B09]'
                  }`}
                >
                  {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                </span>
                <span
                  className={`text-xs truncate ${
                    checked ? 'text-emerald-300 line-through opacity-80' : 'text-[#ECF5F1]'
                  }`}
                >
                  {lang === 'bn' ? item.labelBn : item.labelEn}
                </span>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] text-[#9CB3AA]/80">{item.categoryBn}</span>
                {item.custom && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustom(item.id)}
                    aria-label={tr('আইটেম মুছুন', 'Remove item')}
                    className="text-rose-300/75 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleAddCustom} className="flex items-center gap-2 pt-2">
        <input
          type="text"
          maxLength={60}
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder={tr(
            'নিজের প্রয়োজনীয় জিনিস যোগ করুন (যেমন: ক্যামেরা লেন্স, নেক-পিলো)...',
            'Add your own packing item...',
          )}
          className="flex-1 max-w-md px-3.5 py-2 rounded-xl well-3d text-xs text-[#ECF5F1] placeholder:text-[#9CB3AA]/55 focus:outline-none focus:border-emerald-400"
        />
        <button
          type="submit"
          className="px-3.5 py-2 rounded-xl btn-3d-surface text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{tr('যোগ করুন', 'Add Item')}</span>
        </button>
      </form>
    </div>
  );
};
