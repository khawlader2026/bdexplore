import React, { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../lib/i18n';
import type { HubTabId } from './MobileBottomNav';

const SECTIONS_BY_TAB: Record<HubTabId, Array<{ id: string; bn: string; en: string }>> = {
  explore: [
    { id: 'map-section', bn: '৩ডি মানচিত্র', en: '3D Map' },
    { id: 'districts-section', bn: '৬৪ জেলা', en: '64 Districts' },
    { id: 'compare-section', bn: 'তুলনা', en: 'Compare' },
  ],
  passport: [
    { id: 'passport-section', bn: 'পাসপোর্ট', en: 'Passport' },
    { id: 'scrapbook-section', bn: 'পোস্টকার্ড', en: 'Postcards' },
    { id: 'timeline-section', bn: 'টাইমলাইন', en: 'Timeline' },
    { id: 'food-passport-section', bn: 'ফুড পাসপোর্ট', en: 'Food Passport' },
  ],
  planner: [
    { id: 'planner-section', bn: 'ট্রিপ প্ল্যানার', en: 'Trip Planner' },
    { id: 'permits-section', bn: 'পারমিট ও জরুরি', en: 'Permits' },
    { id: 'booking-section', bn: 'হোটেল বুকিং', en: 'Bookings' },
  ],
  culture: [
    { id: 'gallery-section', bn: 'ফটোগ্যালারি', en: 'Gallery' },
    { id: 'calendar-section', bn: 'ক্যালেন্ডার', en: 'Calendar' },
    { id: 'festivals-section', bn: 'উৎসব ও মেলা', en: 'Festivals' },
    { id: 'quiz-section', bn: 'কুইজ', en: 'Quiz' },
  ],
};

interface SectionScrollRailProps {
  activeTab: HubTabId;
}

export const SectionScrollRail: React.FC<SectionScrollRailProps> = ({ activeTab }) => {
  const { lang } = useLanguage();
  const sections = useMemo(() => SECTIONS_BY_TAB[activeTab], [activeTab]);
  const [activeId, setActiveId] = useState<string>(sections[0]?.id ?? 'map-section');

  useEffect(() => {
    setActiveId(sections[0]?.id ?? '');
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -45% 0px',
        threshold: [0.1, 0.25, 0.5],
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  const handleJump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const SECTIONS = sections;

  return (
    <nav
      aria-label={lang === 'bn' ? 'সেকশন নেভিগেশন' : 'Section navigation'}
      className="hidden xl:flex fixed right-4 top-1/2 -translate-y-1/2 z-20 flex-col items-end gap-3"
    >
      <div className="relative flex flex-col items-end gap-3 py-2">
        <div
          aria-hidden="true"
          className="absolute right-[5px] top-3 bottom-3 w-px bg-emerald-400/18"
        />
        {SECTIONS.map((s) => {
          const isActive = activeId === s.id;
          const label = lang === 'bn' ? s.bn : s.en;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleJump(s.id)}
              aria-current={isActive ? 'location' : undefined}
              className="group relative flex items-center gap-2.5 cursor-pointer py-0.5 pr-0.5"
            >
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-lg bg-[#050F0B]/95 border border-emerald-400/20 text-[#ECF5F1] transition-all whitespace-nowrap ${
                  isActive
                    ? 'opacity-100 translate-x-0 text-emerald-300'
                    : 'opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 pointer-events-none'
                }`}
              >
                {label}
              </span>
              <span
                className={`relative z-10 block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-2.5 h-2.5 bg-[var(--season-brass)] shadow-[0_0_10px_var(--season-brass)]'
                    : 'w-2 h-2 bg-emerald-400/35 group-hover:bg-[var(--season-accent)]'
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
};
