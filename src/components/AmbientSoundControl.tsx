import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Waves, CloudRain, Wind, ChevronDown } from 'lucide-react';
import { ambientAudio, type AmbientSoundMode } from '../lib/ambientAudio';
import { useLanguage } from '../lib/i18n';

const MODES: Array<{
  id: AmbientSoundMode;
  bn: string;
  en: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'river', bn: 'নদীর ঢেউ', en: 'River', icon: Waves },
  { id: 'rain', bn: 'বর্ষার বৃষ্টি', en: 'Rain', icon: CloudRain },
  { id: 'breeze', bn: 'পাহাড়ি বাতাস', en: 'Breeze', icon: Wind },
];

export const AmbientSoundControl: React.FC = () => {
  const { lang, tr } = useLanguage();
  const [mode, setMode] = useState<AmbientSoundMode>('off');
  const [volume, setVolume] = useState<number>(0.28);
  const [open, setOpen] = useState<boolean>(false);

  useEffect(() => {
    return () => {
      ambientAudio.setMode('off');
    };
  }, []);

  const handleSelectMode = (next: AmbientSoundMode) => {
    const target = mode === next ? 'off' : next;
    setMode(target);
    ambientAudio.setMode(target);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    ambientAudio.setVolume(val);
  };

  const activeMeta = MODES.find((m) => m.id === mode);

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 z-40 flex flex-col items-start gap-2">
      {open && (
        <div className="w-60 surface-3d rounded-2xl p-3.5 text-[#ECF5F1] space-y-3 shadow-2xl">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-300">
              {tr('প্রকৃতির আবহ শব্দ', 'Ambient Soundscape')}
            </span>
            <button
              type="button"
              onClick={() => handleSelectMode('off')}
              className="text-[11px] text-[#9CB3AA] hover:text-white cursor-pointer"
            >
              {tr('বন্ধ করুন', 'Mute')}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {MODES.map((m) => {
              const Icon = m.icon;
              const isActive = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMode(m.id)}
                  aria-pressed={isActive}
                  className={`px-2 py-2 rounded-xl text-[11px] font-medium flex flex-col items-center gap-1 cursor-pointer transition-all ${
                    isActive
                      ? 'btn-3d-emerald text-white'
                      : 'well-3d text-[#9CB3AA] hover:text-[#ECF5F1]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? m.bn.split(' ')[0] : m.en}</span>
                </button>
              );
            })}
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-[#9CB3AA]">
              <span>{tr('শব্দের মাত্রা', 'Volume')}</span>
              <span className="font-mono-num">{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.7}
              step={0.05}
              value={volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              aria-label={tr('শব্দের মাত্রা', 'Ambient sound volume')}
              className="w-full slider-3d cursor-pointer"
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={tr('প্রকৃতির শব্দ কন্ট্রোল', 'Toggle ambient sound controls')}
        className={`px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition-all shadow-lg ${
          mode !== 'off'
            ? 'btn-3d-emerald text-white'
            : 'btn-3d-surface text-[#ECF5F1]'
        }`}
      >
        {mode !== 'off' ? (
          <Volume2 className="w-3.5 h-3.5" />
        ) : (
          <VolumeX className="w-3.5 h-3.5 text-[#9CB3AA]" />
        )}
        <span className="whitespace-nowrap">
          {mode !== 'off' && activeMeta
            ? lang === 'bn'
              ? activeMeta.bn
              : activeMeta.en
            : tr('আবহ শব্দ', 'Sound')}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
    </div>
  );
};
