import React from 'react';
import { Compass, Map, Sparkles, Stamp } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

export type HubTabId = 'explore' | 'passport' | 'planner' | 'culture';

interface MobileBottomNavProps {
  activeTab: HubTabId;
  visitedCount: number;
  onSelectTab: (tab: HubTabId) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  visitedCount,
  onSelectTab,
}) => {
  const { tr, num } = useLanguage();

  const items: Array<{
    id: HubTabId;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'explore', label: tr('মানচিত্র', 'Explore'), icon: Map },
    {
      id: 'passport',
      label: `${tr('পাসপোর্ট', 'Passport')} (${num(visitedCount)})`,
      icon: Stamp,
    },
    { id: 'planner', label: tr('প্ল্যানার', 'Planner'), icon: Compass },
    { id: 'culture', label: tr('উৎসব', 'Culture'), icon: Sparkles },
  ];

  return (
    <nav
      aria-label={tr('মোবাইল নেভিগেশন', 'Mobile navigation')}
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#050F0B]/95 backdrop-blur-md border-t border-emerald-400/20 shadow-[0_-10px_28px_-10px_rgba(0,0,0,0.9)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-4 h-16">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                isActive ? 'text-amber-300' : 'text-[#9CB3AA]'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-colors ${
                  isActive ? 'bg-emerald-500/20 border border-amber-400/35' : 'border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
