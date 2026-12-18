import React, { useMemo } from 'react';
import { PhoneCall, ShieldAlert, HeartPulse, Compass, Anchor } from 'lucide-react';
import type { District } from '../data/types';
import { getDistrictEmergencyGuide } from '../data/emergencyDirectory';
import { useLanguage } from '../lib/i18n';

interface EmergencyHelplinePanelProps {
  district: District;
}

export const EmergencyHelplinePanel: React.FC<EmergencyHelplinePanelProps> = ({ district }) => {
  const { lang, tr } = useLanguage();
  const guide = useMemo(() => getDistrictEmergencyGuide(district), [district]);

  return (
    <div className="space-y-5">
      <div className="surface-3d-brass rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs text-amber-300 font-medium flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" />
              <span>
                {tr(
                  `${district.nameBn} জরুরি সহায়তা ও ট্যুরিস্ট পুলিশ`,
                  `${district.nameEn} Emergency & Tourist Police Directory`,
                )}
              </span>
            </div>
            <h3 className="text-lg md:text-xl font-bold text-[#ECF5F1] mt-1">
              {tr('ভ্রমণ নিরাপত্তা ও তাৎক্ষণিক যোগাযোগ নম্বর', '24/7 Traveler Safety & Emergency Helplines')}
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {guide.contacts.map((c) => (
            <div
              key={c.id}
              className="well-3d rounded-xl p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#ECF5F1] flex items-center gap-1.5">
                  {c.category === 'medical' ? (
                    <HeartPulse className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : c.category === 'coast' ? (
                    <Anchor className="w-4 h-4 text-sky-400 shrink-0" />
                  ) : c.category === 'parjatan' ? (
                    <Compass className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <span className="truncate">{lang === 'bn' ? c.titleBn : c.titleEn}</span>
                </div>
                <p className="text-xs text-[#9CB3AA] mt-0.5 line-clamp-1">
                  {lang === 'bn' ? c.subtitleBn : c.subtitleEn}
                </p>
              </div>
              <a
                href={c.telHref}
                className="px-3.5 py-2 rounded-xl btn-3d-emerald text-white text-xs font-mono-num font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>{c.numberDisplayBn}</span>
              </a>
            </div>
          ))}
        </div>

        <div className="well-3d rounded-xl p-4 text-xs text-[#9CB3AA] space-y-2">
          <div className="font-semibold text-[#ECF5F1]">
            {tr('স্থানীয় চিকিৎসা কেন্দ্র:', 'District Medical Hub:')}
          </div>
          <div>{lang === 'bn' ? guide.districtHospitalBn : guide.districtHospitalEn}</div>
        </div>

        <div className="pt-2 border-t border-amber-400/15 space-y-1.5">
          <div className="text-xs font-semibold text-amber-300">
            {tr('নিরাপদ ভ্রমণ পরামর্শ:', 'Regional Safety Tips:')}
          </div>
          <ul className="space-y-1 text-xs text-[#9CB3AA]">
            {(lang === 'bn' ? guide.safetyTipsBn : guide.safetyTipsEn).map((tip) => (
              <li key={tip} className="leading-relaxed">
                • {tip}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
