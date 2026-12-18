import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Download,
  Share2,
  Stamp,
} from 'lucide-react';
import type { District, DivisionId } from '../data/types';
import { DIVISIONS } from '../data/divisions';
import { toBengaliDigits } from '../data/districts';

interface TravelPassportSectionProps {
  districts: District[];
  visitedIds: Set<string>;
  onToggleVisited: (district: District) => void;
  onSelectDistrict: (district: District) => void;
}

function getExplorerRank(count: number): { titleBn: string; subtitleBn: string } {
  if (count >= 64) {
    return {
      titleBn: 'ষোলো আনা পরিব্রাজক (৬৪/৬৪)',
      subtitleBn: 'আপনি সমগ্র বাংলাদেশের প্রতিটি জেলা জয় করেছেন!',
    };
  }
  if (count >= 32) {
    return {
      titleBn: 'মহাদেশীয় অভিযাত্রী',
      subtitleBn: 'অর্ধেকেরও বেশি বাংলাদেশ আপনার পদচারণায় সমৃদ্ধ।',
    };
  }
  if (count >= 16) {
    return {
      titleBn: 'বাংলার রত্ন অন্বেষী',
      subtitleBn: 'পাহাড়, সমুদ্র ও ঐতিহ্যের পথে দারুণ অগ্রগতি।',
    };
  }
  if (count >= 5) {
    return {
      titleBn: 'নদীমাতৃক পথিক',
      subtitleBn: 'আরো কয়েকটি জেলা ঘুরে নতুন মাইলফলক স্পর্শ করুন।',
    };
  }
  return {
    titleBn: 'নবীন বাংলাদেশ ভ্রমণকারী',
    subtitleBn: 'যেসব জেলায় গিয়েছেন সেগুলোতে ক্লিক করে স্ট্যাম্প সংগ্রহ করুন।',
  };
}

export const TravelPassportSection: React.FC<TravelPassportSectionProps> = ({
  districts,
  visitedIds,
  onToggleVisited,
  onSelectDistrict,
}) => {
  const [activeDiv, setActiveDiv] = useState<DivisionId | 'all'>('all');
  const [copiedMsg, setCopiedMsg] = useState<string>('');

  const visitedCount = visitedIds.size;
  const completionPct = Math.round((visitedCount / Math.max(1, districts.length)) * 100);
  const rank = getExplorerRank(visitedCount);

  const divisionProgress = useMemo(() => {
    return DIVISIONS.map((div) => {
      const list = districts.filter((d) => d.division === div.id);
      const done = list.filter((d) => visitedIds.has(d.id)).length;
      return {
        div,
        total: list.length,
        done,
        pct: Math.round((done / Math.max(1, list.length)) * 100),
      };
    });
  }, [districts, visitedIds]);

  const visibleDistricts = useMemo(() => {
    if (activeDiv === 'all') return districts;
    return districts.filter((d) => d.division === activeDiv);
  }, [districts, activeDiv]);

  const handleCopySummary = async () => {
    const visitedNames = districts
      .filter((d) => visitedIds.has(d.id))
      .map((d) => d.nameBn)
      .slice(0, 12);
    const extra = visitedCount > 12 ? ` ও আরও ${toBengaliDigits(visitedCount - 12)}টি জেলা` : '';
    const text = `আমার বাংলাদেশ ভ্রমণ পাসপোর্ট (${rank.titleBn}): ${toBengaliDigits(
      visitedCount,
    )} / ৬৪ জেলা ভ্রমণ সম্পন্ন (${toBengaliDigits(completionPct)}%)!\nভ্রমণকৃত জেলা: ${
      visitedNames.length > 0 ? visitedNames.join(', ') + extra : 'এখনো শুরু করছি'
    }\nআপনি কয়টি জেলা ঘুরেছেন? দেখুন: ${window.location.href}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'আমার বাংলাদেশ ৬৪ জেলা ভ্রমণ পাসপোর্ট',
          text,
        });
        setCopiedMsg('শেয়ার সম্পন্ন!');
      } else {
        await navigator.clipboard.writeText(text);
        setCopiedMsg('পাসপোর্ট তথ্য কপি হয়েছে!');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedMsg('পাসপোর্ট তথ্য কপি হয়েছে!');
      } catch {
        setCopiedMsg('কপি করা সম্ভব হয়নি');
      }
    }
    setTimeout(() => setCopiedMsg(''), 2600);
  };

  const handleDownloadPoster = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 675);
    bgGrad.addColorStop(0, '#071F18');
    bgGrad.addColorStop(0.6, '#0B2F24');
    bgGrad.addColorStop(1, '#0F1E19');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 675);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, 1144, 619);
    ctx.strokeStyle = 'rgba(110, 231, 183, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(40, 40, 1120, 595);

    ctx.beginPath();
    ctx.arc(1030, 130, 52, 0, Math.PI * 2);
    ctx.fillStyle = '#F42A41';
    ctx.fill();

    ctx.fillStyle = '#6EE7B7';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('বাংলাদেশ ৬৪ জেলা — ভ্রমণ পাসপোর্ট', 72, 95);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 46px serif';
    ctx.fillText(rank.titleBn, 72, 155);

    ctx.fillStyle = '#FCD34D';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(
      `ভ্রমণ সম্পন্ন: ${toBengaliDigits(visitedCount)} / ৬৪ জেলা (${toBengaliDigits(completionPct)}%)`,
      72,
      205,
    );

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(72, 230, 820, 14);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(72, 230, Math.max(12, (820 * completionPct) / 100), 14);

    ctx.font = '600 20px sans-serif';
    divisionProgress.forEach((dp, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const bx = 72 + col * 268;
      const by = 295 + row * 95;

      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(bx, by, 248, 76);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '600 18px sans-serif';
      ctx.fillText(`${dp.div.nameBn} বিভাগ`, bx + 16, by + 30);

      ctx.fillStyle = '#6EE7B7';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(
        `${toBengaliDigits(dp.done)} / ${toBengaliDigits(dp.total)}`,
        bx + 16,
        by + 58,
      );
    });

    const visitedNames = districts
      .filter((d) => visitedIds.has(d.id))
      .map((d) => d.nameBn)
      .slice(0, 14);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '16px sans-serif';
    ctx.fillText(
      visitedNames.length > 0
        ? `ভ্রমণকৃত জেলা: ${visitedNames.join(' · ')}${visitedCount > 14 ? ' ...' : ''}`
        : 'ভ্রমণকৃত জেলা: ৩ডি মানচিত্র থেকে আপনার ভ্রমণকৃত জেলাগুলো যুক্ত করুন',
      72,
      540,
    );

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '15px sans-serif';
    ctx.fillText('বাংলাদেশ ৬৪ — ৩ডি ভ্রমণ, ঐতিহ্য ও রিসোর্ট বুকিং প্ল্যাটফর্ম', 72, 595);

    const link = document.createElement('a');
    link.download = 'bangladesh-64-travel-passport.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <section id="passport-section" className="scroll-mt-24 space-y-6">
      {/* Dark Emerald & Gold-Foil Travel Passport Book Header */}
      <div className="rounded-2xl surface-3d-brass text-white p-6 md:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl well-3d border-amber-400/35 flex items-center justify-center shrink-0">
              <Stamp className="w-6 h-6 text-amber-300" />
            </div>
            <div className="space-y-1">
              <div className="text-xs text-amber-300 font-medium">
                ডিজিটাল ৬৪ জেলা ভ্রমণ পাসপোর্ট ও অর্জন
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-[#ECF5F1]">{rank.titleBn}</h2>
              <p className="text-sm text-[#9CB3AA] max-w-2xl">{rank.subtitleBn}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPoster}
              className="px-4 py-2.5 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>পাসপোর্ট পোস্টার (PNG)</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-4 py-2.5 rounded-xl btn-3d-surface text-[#ECF5F1] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedMsg ? <Copy className="w-4 h-4 text-amber-300" /> : <Share2 className="w-4 h-4 text-emerald-400" />}
              <span>{copiedMsg || 'অর্জন শেয়ার করুন'}</span>
            </button>
          </div>
        </div>

        {/* Overall Progress Bar + 8 Division Mastery Tiles */}
        <div className="pt-5 border-t border-amber-400/15 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-emerald-300 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              <span>সমগ্র বাংলাদেশ অগ্রগতি</span>
            </span>
            <span className="font-mono-num font-bold text-amber-300">
              {toBengaliDigits(visitedCount)} / ৬৪ জেলা ({toBengaliDigits(completionPct)}%)
            </span>
          </div>
          <div className="w-full h-3 rounded-full well-3d overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 transition-all duration-500"
              style={{ width: `${Math.max(2, completionPct)}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-2">
            {divisionProgress.map(({ div, total, done, pct }) => (
              <button
                key={div.id}
                type="button"
                onClick={() => setActiveDiv((prev) => (prev === div.id ? 'all' : div.id))}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  activeDiv === div.id
                    ? 'bg-emerald-900/55 border-amber-400/60 shadow-[0_6px_18px_-6px_rgba(251,191,36,0.3)]'
                    : 'well-3d hover:border-emerald-400/35'
                }`}
              >
                <div className="text-xs font-semibold text-[#ECF5F1]">{div.nameBn}</div>
                <div className="text-[11px] font-mono-num text-emerald-400 mt-0.5">
                  {toBengaliDigits(done)}/{toBengaliDigits(total)}
                </div>
                <div className="w-full h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive 64-District Stamp Checklist Grid */}
      <div className="surface-3d rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base md:text-lg font-bold text-[#ECF5F1]">
              ভ্রমণকৃত জেলা স্ট্যাম্প টগল করুন
            </h3>
            <p className="text-xs text-[#9CB3AA]">
              যেসব জেলায় আপনি ভ্রমণ করেছেন সেগুলোতে ক্লিক করে পাসপোর্টে যুক্ত করুন
            </p>
          </div>
          {activeDiv !== 'all' && (
            <button
              type="button"
              onClick={() => setActiveDiv('all')}
              className="px-3.5 py-1.5 rounded-xl btn-3d-surface text-xs font-medium text-emerald-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              সব ৬৪ জেলা দেখান
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
          {visibleDistricts.map((d) => {
            const isVisited = visitedIds.has(d.id);
            return (
              <div
                key={d.id}
                className={`rounded-xl border p-2.5 transition-all flex flex-col justify-between gap-1.5 ${
                  isVisited
                    ? 'bg-emerald-950/65 border-emerald-400/55 shadow-[0_4px_14px_-4px_rgba(16,185,129,0.3)]'
                    : 'well-3d hover:border-emerald-400/35'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleVisited(d)}
                  className="w-full text-left flex items-center justify-between gap-1 cursor-pointer"
                >
                  <span
                    className={`text-xs font-semibold truncate ${
                      isVisited ? 'text-emerald-300' : 'text-[#ECF5F1]'
                    }`}
                  >
                    {d.nameBn}
                  </span>
                  <span
                    className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      isVisited
                        ? 'bg-emerald-500 text-black'
                        : 'border border-emerald-400/30 bg-[#040B09]'
                    }`}
                  >
                    {isVisited && <Check className="w-3 h-3" />}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectDistrict(d)}
                  className="text-[10px] text-left text-[#9CB3AA] hover:text-emerald-300 cursor-pointer truncate"
                >
                  {d.divisionBn} · বিস্তারিত →
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
