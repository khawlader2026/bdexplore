import React, { useState } from 'react';
import { Check, Copy, FileCheck2, PhoneCall, ShieldAlert } from 'lucide-react';
import type { District } from '../data/types';
import { NATIONAL_HELPLINES } from '../data/emergencyDirectory';
import { TRAVEL_PERMIT_GUIDES } from '../data/travelPermits';
import { useLanguage } from '../lib/i18n';

interface PermitEmergencyCardSectionProps {
  districts: District[];
  onSelectDistrict: (district: District) => void;
}

export const PermitEmergencyCardSection: React.FC<PermitEmergencyCardSectionProps> = ({
  districts,
  onSelectDistrict,
}) => {
  const { lang, tr } = useLanguage();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyAllOffline = async () => {
    const lines = [
      'বাংলাদেশ ৬৪ — জরুরি নম্বর ও পারমিট কার্ড',
      '--- জরুরি হেল্পলাইন ---',
      ...NATIONAL_HELPLINES.map((h) => `${h.titleBn}: ${h.numberDisplayBn}`),
      '',
      '--- পারমিট নির্দেশিকা ---',
      ...TRAVEL_PERMIT_GUIDES.map(
        (p) => `• ${p.regionBn}: ${p.docsBn.join(', ')} (${p.rulesBn})`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedId('all');
      setTimeout(() => setCopiedId(null), 2400);
    } catch {
      // ignore
    }
  };

  return (
    <section id="permits-section" className="scroll-mt-24 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-emerald-400/15">
        <div>
          <div className="text-xs text-rose-300 font-medium flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{tr('নিরাপদ ভ্রমণ ও অনুমতিপত্র', 'Safety & Offline Reference')}</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold mt-1 text-[#ECF5F1]">
            {tr('পারমিট ও জরুরি অফলাইন কার্ড', 'Travel Permits & Emergency Card')}
          </h2>
          <p className="text-sm text-[#9CB3AA] mt-1">
            {tr(
              'পার্বত্য অঞ্চল, সুন্দরবন ও সেন্টমার্টিন ভ্রমণের প্রয়োজনীয় কাগজপত্র ও ২৪/৭ হেল্পলাইন এক নজরে',
              'Quick permit rules for restricted regions and 24/7 emergency helplines ready to save offline',
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyAllOffline}
          className="px-4 py-2 rounded-xl btn-3d-surface text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          {copiedId === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>
            {copiedId === 'all'
              ? tr('সব তথ্য কপি হয়েছে!', 'Copied Offline Card!')
              : tr('অফলাইনে রাখতে কপি করুন', 'Copy Offline Card')}
          </span>
        </button>
      </div>

      {/* Quick Dial Helpline Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {NATIONAL_HELPLINES.map((item) => (
          <a
            key={item.id}
            href={item.telHref}
            className="surface-3d rounded-2xl p-4 hover:border-rose-400/45 transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between text-xs text-rose-300">
              <span className="font-semibold truncate">
                {lang === 'bn' ? item.titleBn : item.titleEn}
              </span>
              <PhoneCall className="w-3.5 h-3.5 shrink-0" />
            </div>
            <div className="text-xl font-bold font-mono-num text-[#ECF5F1]">
              {lang === 'bn' ? item.numberDisplayBn : item.telHref.replace('tel:', '')}
            </div>
            <div className="text-[11px] text-[#9CB3AA] line-clamp-1">
              {lang === 'bn' ? item.subtitleBn : item.subtitleEn}
            </div>
          </a>
        ))}
      </div>

      {/* Permit Rule Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {TRAVEL_PERMIT_GUIDES.map((guide) => {
          const target = districts.find((d) => d.id === guide.districtId);
          return (
            <div
              key={guide.id}
              className="surface-3d rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#ECF5F1]">
                    {lang === 'bn' ? guide.regionBn : guide.regionEn}
                  </h3>
                  <p className="text-[11px] text-amber-300/90 mt-0.5">
                    {guide.authorityBn}
                  </p>
                </div>
                {target && (
                  <button
                    type="button"
                    onClick={() => onSelectDistrict(target)}
                    className="text-xs text-emerald-300 hover:underline cursor-pointer shrink-0"
                  >
                    {tr('গাইড →', 'Guide →')}
                  </button>
                )}
              </div>

              <ul className="space-y-1.5 text-xs text-[#ECF5F1]">
                {guide.docsBn.map((docItem, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <FileCheck2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{docItem}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2.5 border-t border-emerald-400/12 text-xs text-[#9CB3AA] space-y-1">
                <p>{guide.rulesBn}</p>
                <p className="text-emerald-300/85">{guide.bestAdviceBn}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
