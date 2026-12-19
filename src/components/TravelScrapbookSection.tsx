import React, { useEffect, useMemo, useState } from 'react';
import { BookHeart, Download, Printer } from 'lucide-react';
import type { District } from '../data/types';
import type { TravelDiaryEntry } from './TravelDiaryModal';
import {
  downloadVintagePostcard,
  renderVintagePostcardCanvas,
} from '../lib/postcardCanvas';
import { useLanguage } from '../lib/i18n';

interface TravelScrapbookSectionProps {
  districts: District[];
  visitedIds: Set<string>;
  holderName?: string;
}

const DIARY_STORAGE_KEY = 'bd64_travel_diary';

function readLocalDiary(): Record<string, TravelDiaryEntry> {
  try {
    const raw = localStorage.getItem(DIARY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TravelDiaryEntry>) : {};
  } catch {
    return {};
  }
}

export const TravelScrapbookSection: React.FC<TravelScrapbookSectionProps> = ({
  districts,
  visitedIds,
  holderName,
}) => {
  const { lang, tr } = useLanguage();
  const [diaryMap, setDiaryMap] = useState<Record<string, TravelDiaryEntry>>(() => readLocalDiary());

  // Refresh diary entries whenever visitedIds changes or window refocuses
  useEffect(() => {
    setDiaryMap(readLocalDiary());
    const onFocus = () => setDiaryMap(readLocalDiary());
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [visitedIds]);

  const visitedDistricts = useMemo(
    () => districts.filter((d) => visitedIds.has(d.id)),
    [districts, visitedIds],
  );

  const [selectedId, setSelectedId] = useState<string>(
    () => visitedDistricts[0]?.id || districts[0]?.id || 'dhaka',
  );
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(false);

  const activeDistrict = useMemo(
    () =>
      districts.find((d) => d.id === selectedId) ||
      visitedDistricts[0] ||
      districts[0],
    [districts, visitedDistricts, selectedId],
  );

  const activeEntry = diaryMap[activeDistrict.id];

  useEffect(() => {
    let cancelled = false;
    setRendering(true);
    const timer = window.setTimeout(() => {
      renderVintagePostcardCanvas({
        district: activeDistrict,
        note: activeEntry?.note || '',
        date: activeEntry?.date || '',
        photoDataUrl: activeEntry?.photoDataUrl,
        holderName: holderName || undefined,
      })
        .then((canvas) => {
          if (!cancelled) setPreviewUrl(canvas.toDataURL('image/png'));
        })
        .finally(() => {
          if (!cancelled) setRendering(false);
        });
    }, 150);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [activeDistrict, activeEntry, holderName]);

  const handleDownload = async () => {
    setRendering(true);
    try {
      await downloadVintagePostcard({
        district: activeDistrict,
        note: activeEntry?.note || '',
        date: activeEntry?.date || '',
        photoDataUrl: activeEntry?.photoDataUrl,
        holderName: holderName || undefined,
      });
    } finally {
      setRendering(false);
    }
  };

  return (
    <section id="scrapbook-section" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div>
          <div className="text-xs text-amber-300 font-medium flex items-center gap-1.5">
            <BookHeart className="w-3.5 h-3.5" />
            <span>{tr('স্মৃতি সংকলন ও ভিন্টেজ পোস্টকার্ড', 'Scrapbook & Vintage Postcards')}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mt-1 text-[#ECF5F1]">
            {tr('ডিজিটাল ভ্রমণ স্ক্র্যাপবুক ও পোস্টকার্ড', 'Digital Travel Scrapbook & Postcard')}
          </h2>
          <p className="text-sm text-[#9CB3AA] mt-1">
            {tr(
              'ভ্রমণকৃত যেকোনো জেলার ছবি ও ডায়েরি স্মৃতি দিয়ে ভিন্টেজ বাংলা পোস্টকার্ড ডাউনলোড বা প্রিন্ট করুন',
              'Create downloadable vintage Bengali postcards from your visited districts and diary notes',
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl well-3d text-xs font-medium text-[#ECF5F1] hover:text-amber-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{tr('প্রিন্ট পেজ', 'Print')}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={rendering}
            className="px-4 py-2 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{rendering ? tr('তৈরি হচ্ছে...', 'Rendering...') : tr('পোস্টকার্ড (PNG)', 'Download PNG')}</span>
          </button>
        </div>
      </div>

      <div className="surface-3d rounded-2xl p-5 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-3">
          <label className="text-xs font-semibold text-[#ECF5F1] block">
            {tr('পোস্টকার্ডের জন্য জেলা বেছে নিন', 'Choose District for Postcard')}
          </label>
          <select
            value={activeDistrict.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl well-3d text-sm text-[#ECF5F1] bg-[#06110D] cursor-pointer focus:outline-none focus:border-amber-400/60"
          >
            {visitedDistricts.length > 0 && (
              <optgroup label={tr('ভ্রমণকৃত জেলাসমূহ', 'Visited Districts')} className="bg-[#06110D]">
                {visitedDistricts.map((d) => (
                  <option key={d.id} value={d.id} className="bg-[#06110D]">
                    {lang === 'bn' ? `${d.nameBn} (${d.divisionBn})` : `${d.nameEn} (${d.division})`}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label={tr('সকল ৬৪ জেলা', 'All 64 Districts')} className="bg-[#06110D]">
              {districts.map((d) => (
                <option key={`all_${d.id}`} value={d.id} className="bg-[#06110D]">
                  {lang === 'bn' ? `${d.nameBn} (${d.divisionBn})` : `${d.nameEn} (${d.division})`}
                </option>
              ))}
            </optgroup>
          </select>

          <div className="well-3d rounded-xl p-4 space-y-2 text-xs text-[#9CB3AA]">
            <div className="font-semibold text-amber-300">
              {activeEntry ? tr('সংরক্ষিত ডায়েরি যুক্ত হয়েছে ✓', 'Linked Diary Memory ✓') : tr('ডিফল্ট নোট ব্যবহার হচ্ছে', 'Using Default Caption')}
            </div>
            <p className="leading-relaxed">
              {activeEntry?.note
                ? activeEntry.note
                : tr(
                    'পাসপোর্টের স্ট্যাম্প কার্ডে "স্মৃতি" বাটনে ক্লিক করে নিজের ছবি ও গল্প লিখলে সেটি সরাসরি এই পোস্টকার্ডে চলে আসবে।',
                    'Add a photo and note in the Passport "Memory" diary to personalize this postcard automatically.',
                  )}
            </p>
          </div>
        </div>

        <div className="lg:col-span-8 well-3d rounded-2xl p-3 flex items-center justify-center min-h-[260px]">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={`${activeDistrict.nameBn} ভিন্টেজ পোস্টকার্ড`}
              className="w-full h-auto rounded-lg shadow-2xl border border-amber-400/20"
            />
          ) : (
            <span className="text-xs text-amber-200/80">
              {tr('পোস্টকার্ড প্রিভিউ তৈরি হচ্ছে...', 'Generating postcard preview...')}
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
