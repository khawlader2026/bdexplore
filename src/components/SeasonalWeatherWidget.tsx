import React, { useEffect, useMemo, useState } from 'react';
import {
  CloudRain,
  Sun,
  Moon,
  Cloud,
  CloudSun,
  CloudFog,
  CloudLightning,
  Snowflake,
  Wind,
  Droplets,
  Calendar,
  Thermometer,
  Compass,
  CheckCircle2,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import type { District } from '../data/types';
import { toBengaliDigits } from '../data/districts';
import { useLanguage } from '../lib/i18n';
import {
  getDistrictWeatherGuide,
  type SeasonId,
} from '../data/seasonalWeather';
import {
  buildSimulatedLiveWeather,
  fetchDistrictLiveWeather,
  type LiveWeatherSnapshot,
  type WeatherVisualKind,
} from '../lib/liveWeather';

interface SeasonalWeatherWidgetProps {
  district: District;
  compact?: boolean;
  onOpenFullGuide?: (district: District) => void;
  onLiveWeatherChange?: (kind: WeatherVisualKind) => void;
}

const SEASON_ORDER: SeasonId[] = ['winter', 'summer', 'monsoon', 'autumn'];

function getSeasonIcon(seasonId: SeasonId, className = 'w-4 h-4') {
  switch (seasonId) {
    case 'winter':
      return <Snowflake className={className} />;
    case 'summer':
      return <Sun className={className} />;
    case 'monsoon':
      return <CloudRain className={className} />;
    case 'autumn':
      return <Wind className={className} />;
  }
}

function getLiveWeatherIcon(kind: WeatherVisualKind, className = 'w-5 h-5') {
  switch (kind) {
    case 'clear-day':
      return <Sun className={`${className} text-amber-400`} />;
    case 'clear-night':
      return <Moon className={`${className} text-sky-300`} />;
    case 'partly-cloudy':
      return <CloudSun className={`${className} text-amber-300`} />;
    case 'cloudy':
      return <Cloud className={`${className} text-slate-300`} />;
    case 'fog':
      return <CloudFog className={`${className} text-teal-200`} />;
    case 'rain':
      return <CloudRain className={`${className} text-sky-400`} />;
    case 'storm':
      return <CloudLightning className={`${className} text-amber-300`} />;
  }
}

export const SeasonalWeatherWidget: React.FC<SeasonalWeatherWidgetProps> = ({
  district,
  compact = false,
  onOpenFullGuide,
  onLiveWeatherChange,
}) => {
  const { lang, tr, num } = useLanguage();
  const guide = useMemo(() => getDistrictWeatherGuide(district), [district]);
  const [selectedSeason, setSelectedSeason] = useState<SeasonId>(guide.currentSeasonId);
  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(guide.currentMonthIndex);
  const [liveWeather, setLiveWeather] = useState<LiveWeatherSnapshot>(() =>
    buildSimulatedLiveWeather(district),
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  useEffect(() => {
    setSelectedSeason(guide.currentSeasonId);
    setActiveMonthIdx(guide.currentMonthIndex);
  }, [district.id, guide.currentSeasonId, guide.currentMonthIndex]);

  useEffect(() => {
    let active = true;
    const simulated = buildSimulatedLiveWeather(district);
    setLiveWeather(simulated);
    onLiveWeatherChange?.(simulated.visualKind);
    setIsRefreshing(true);
    fetchDistrictLiveWeather(district, false)
      .then((snapshot) => {
        if (active) {
          setLiveWeather(snapshot);
          onLiveWeatherChange?.(snapshot.visualKind);
        }
      })
      .finally(() => {
        if (active) setIsRefreshing(false);
      });
    return () => {
      active = false;
    };
  }, [district, onLiveWeatherChange]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      const snapshot = await fetchDistrictLiveWeather(district, true);
      setLiveWeather(snapshot);
    } finally {
      setIsRefreshing(false);
    }
  };

  const currentMonthStat = guide.monthly[guide.currentMonthIndex];
  const inspectedMonthStat = guide.monthly[activeMonthIdx] ?? currentMonthStat;
  const activeSeasonInfo = guide.seasons[selectedSeason];
  const maxRainScale = Math.max(...guide.monthly.map((m) => m.rainfallMm), 100);

  if (compact) {
    const currentSeason = guide.seasons[guide.currentSeasonId];
    const isBestNow = guide.bestSeasonId === guide.currentSeasonId;
    return (
      <div className="surface-3d rounded-2xl p-5 md:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl well-3d flex items-center justify-center shrink-0">
              {getLiveWeatherIcon(liveWeather.visualKind, 'w-6 h-6')}
            </div>
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CB3AA]">
                <span className="font-semibold text-emerald-400">
                  {lang === 'bn' ? district.nameBn : district.nameEn} ·{' '}
                  {tr('তাৎক্ষণিক আবহাওয়া', 'Live Weather')} ({liveWeather.observedTimeBn})
                </span>
                <span aria-hidden="true">·</span>
                <span>{liveWeather.conditionBn}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#ECF5F1]">
                  {tr('সেরা মৌসুম:', 'Best Season:')} {guide.bestMonthsBn}
                </span>
              </div>
              <p className="text-sm text-[#ECF5F1] leading-relaxed">
                <span className="font-semibold">
                  {currentSeason.nameBn} ({isBestNow ? tr('ভ্রমণের সেরা সময়', 'Peak Season') : currentSeason.suitability}):{' '}
                </span>
                <span className="text-[#9CB3AA]">{liveWeather.comfortTipBn}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-emerald-400/15 lg:pl-6">
            <div>
              <div className="text-[11px] text-[#9CB3AA]">
                {liveWeather.source === 'live-api'
                  ? tr('লাইভ তাপমাত্রা', 'Live Temp')
                  : tr('বর্তমান তাপমাত্রা', 'Current Temp')}
              </div>
              <div className="text-2xl font-bold font-mono-num text-[#ECF5F1] leading-tight">
                {num(liveWeather.temperatureC)}°
                <span className="text-xs font-normal text-[#9CB3AA] ml-1.5">
                  {tr('সে.', 'C')} ({tr('অনুভূত', 'Feels')} {num(liveWeather.apparentTempC)}°)
                </span>
              </div>
            </div>

            <div className="pl-4 border-l border-emerald-400/15">
              <div className="text-[11px] text-[#9CB3AA]">
                {tr('আর্দ্রতা · বাতাস · বৃষ্টি', 'Humidity · Wind · Rain')}
              </div>
              <div className="text-sm font-bold font-mono-num text-[#ECF5F1] mt-0.5">
                {num(liveWeather.humidityPct)}% ·{' '}
                {num(liveWeather.windKmh)} {tr('কিমি/ঘ', 'km/h')} ·{' '}
                {num(liveWeather.rainProbTodayPct)}%
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isRefreshing}
                aria-label={tr('লাইভ আবহাওয়া রিফ্রেশ করুন', 'Refresh live weather')}
                title={tr('আবহাওয়া রিফ্রেশ করুন', 'Refresh weather')}
                className="w-10 h-10 rounded-xl btn-3d-surface text-emerald-300 cursor-pointer disabled:opacity-60 flex items-center justify-center"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
              {onOpenFullGuide && (
                <button
                  type="button"
                  onClick={() => onOpenFullGuide(district)}
                  className="px-4 py-2.5 rounded-xl btn-3d-emerald text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{tr('পূর্ণ আবহাওয়া ও গাইড', 'Full Guide & Weather')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 5-Day Live Forecast Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-4 border-t border-emerald-400/15">
          {liveWeather.forecast5Days.map((day, idx) => (
            <div
              key={day.dateIso}
              className={`rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors ${
                idx === 0
                  ? 'bg-emerald-950/60 border border-emerald-400/35'
                  : 'well-3d'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {getLiveWeatherIcon(day.visualKind, 'w-4 h-4 shrink-0')}
                <div className="min-w-0">
                  <div className="text-[#ECF5F1] font-medium truncate">{day.dayLabelBn}</div>
                  <div className="text-[10px] text-[#9CB3AA] truncate">{day.conditionBn}</div>
                </div>
              </div>
              <div className="font-mono-num text-xs text-[#9CB3AA] shrink-0 text-right">
                <span className="text-[#ECF5F1] font-semibold">{toBengaliDigits(day.maxTempC)}°</span>
                <span className="mx-0.5">/</span>
                <span>{toBengaliDigits(day.minTempC)}°</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label={`${district.nameBn} মৌসুমি ভ্রমণ ও আবহাওয়া নির্দেশিকা`}
      className="surface-3d rounded-2xl p-5 md:p-6 space-y-5"
    >
      {/* Real-Time Live Weather & 5-Day Forecast Header Panel */}
      <div className="well-3d rounded-2xl p-4 md:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-400/25 flex items-center justify-center shrink-0">
              {getLiveWeatherIcon(liveWeather.visualKind, 'w-7 h-7')}
            </div>
            <div>
              <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
                <span>
                  {liveWeather.source === 'live-api'
                    ? 'লাইভ আবহাওয়া আপডেট (Open-Meteo)'
                    : 'তাৎক্ষণিক স্থানীয় আবহাওয়া পূর্বাভাস'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#9CB3AA]">{liveWeather.observedTimeBn}</span>
              </div>
              <div className="flex flex-wrap items-baseline gap-2.5 mt-0.5">
                <span className="text-2xl md:text-3xl font-bold font-mono-num text-[#ECF5F1]">
                  {toBengaliDigits(liveWeather.temperatureC)}° সে.
                </span>
                <span className="text-sm text-[#ECF5F1] font-medium">
                  {liveWeather.conditionBn}
                </span>
                <span className="text-xs text-[#9CB3AA] font-mono-num">
                  (অনুভূত {toBengaliDigits(liveWeather.apparentTempC)}° সে.)
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl btn-3d-surface text-xs font-medium text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'আপডেট হচ্ছে...' : 'লাইভ রিফ্রেশ'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-3 border-t border-emerald-400/15">
          <div>
            <div className="text-[#9CB3AA] flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5 text-sky-400" />
              <span>বাতাসের আর্দ্রতা</span>
            </div>
            <div className="text-sm font-bold font-mono-num text-[#ECF5F1] mt-0.5">
              {toBengaliDigits(liveWeather.humidityPct)}%
            </div>
          </div>
          <div>
            <div className="text-[#9CB3AA] flex items-center gap-1">
              <Wind className="w-3.5 h-3.5 text-teal-400" />
              <span>বাতাসের গতিবেগ</span>
            </div>
            <div className="text-sm font-bold font-mono-num text-[#ECF5F1] mt-0.5">
              {toBengaliDigits(liveWeather.windKmh)} কিমি/ঘণ্টা
            </div>
          </div>
          <div>
            <div className="text-[#9CB3AA] flex items-center gap-1">
              <CloudRain className="w-3.5 h-3.5 text-sky-300" />
              <span>বৃষ্টির সম্ভাবনা</span>
            </div>
            <div className="text-sm font-bold font-mono-num text-[#ECF5F1] mt-0.5">
              {toBengaliDigits(liveWeather.rainProbTodayPct)}% ({toBengaliDigits(liveWeather.precipitationMm)} মিমি)
            </div>
          </div>
          <div>
            <div className="text-[#9CB3AA] flex items-center gap-1">
              <Thermometer className="w-3.5 h-3.5 text-amber-400" />
              <span>আজকের পরিসর</span>
            </div>
            <div className="text-sm font-bold font-mono-num text-[#ECF5F1] mt-0.5">
              {toBengaliDigits(liveWeather.forecast5Days[0]?.minTempC ?? currentMonthStat.minTempC)}° –{' '}
              {toBengaliDigits(liveWeather.forecast5Days[0]?.maxTempC ?? currentMonthStat.maxTempC)}° সে.
            </div>
          </div>
        </div>

        <div className="text-xs text-emerald-300/90 leading-relaxed">
          তাৎক্ষণিক ভ্রমণ পরামর্শ: <span className="text-[#ECF5F1]">{liveWeather.comfortTipBn}</span>
        </div>

        {/* 5-Day Forecast Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
          {liveWeather.forecast5Days.map((day, idx) => (
            <div
              key={day.dateIso}
              className={`rounded-xl p-2.5 border text-xs ${
                idx === 0
                  ? 'bg-emerald-950/60 border-emerald-400/40'
                  : 'bg-[#07130F]/90 border-emerald-400/15'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-semibold text-[#ECF5F1]">{day.dayLabelBn}</span>
                {getLiveWeatherIcon(day.visualKind, 'w-4 h-4')}
              </div>
              <div className="font-mono-num font-bold text-sm text-[#ECF5F1] mt-1.5">
                {toBengaliDigits(day.maxTempC)}°{' '}
                <span className="text-xs font-normal text-[#9CB3AA]">
                  / {toBengaliDigits(day.minTempC)}° সে.
                </span>
              </div>
              <div className="text-[11px] text-[#9CB3AA] mt-0.5 truncate">{day.conditionBn}</div>
              <div className="text-[10px] text-sky-400 font-mono-num mt-0.5">
                বৃষ্টি: {toBengaliDigits(day.rainProbPct)}%
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Seasonal Travel Guide Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>মৌসুমি ভ্রমণ নির্দেশিকা · {guide.climateZoneBn}</span>
          </div>
          <h3 className="text-lg md:text-xl font-bold mt-1 text-[#ECF5F1]">
            {district.nameBn} ভ্রমণের সেরা সময় ও সারা বছরের জলবায়ু
          </h3>
          <div className="text-xs text-[#9CB3AA] mt-1 flex flex-wrap items-center gap-2">
            <span>
              সেরা সময়: <strong className="text-[#ECF5F1]">{guide.bestMonthsBn}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              চলতি মাস:{' '}
              <strong className="text-emerald-400">
                {currentMonthStat.monthBn} ({guide.seasons[guide.currentSeasonId].nameBn})
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* 4-Season Segmented Control */}
      <div className="well-3d rounded-2xl p-1 inline-flex items-center gap-1 overflow-x-auto max-w-full">
        {SEASON_ORDER.map((sId) => {
          const info = guide.seasons[sId];
          const isActive = selectedSeason === sId;
          const isBest = guide.bestSeasonId === sId;
          const isNow = guide.currentSeasonId === sId;
          return (
            <button
              key={sId}
              type="button"
              onClick={() => setSelectedSeason(sId)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'btn-3d-emerald text-white'
                  : 'text-[#9CB3AA] hover:text-[#ECF5F1] hover:bg-white/5'
              }`}
            >
              {getSeasonIcon(sId, 'w-3.5 h-3.5')}
              <span>{info.nameBn}</span>
              {isBest && (
                <span
                  className={`text-[10px] ${
                    isActive ? 'text-amber-200' : 'text-amber-400 font-semibold'
                  }`}
                >
                  · সেরা
                </span>
              )}
              {isNow && !isBest && (
                <span
                  className={`text-[10px] ${
                    isActive ? 'text-emerald-200' : 'text-emerald-400'
                  }`}
                >
                  · এখন
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Season Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-3 border-t border-emerald-400/15">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CB3AA]">
            <span className="font-semibold text-[#ECF5F1] text-sm">
              {activeSeasonInfo.nameBn} ({activeSeasonInfo.monthsBn})
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-semibold ${
                activeSeasonInfo.suitability === 'সর্বোত্তম সময়'
                  ? 'text-emerald-400'
                  : activeSeasonInfo.suitability === 'সতর্ক ভ্রমণ'
                    ? 'text-amber-400'
                    : 'text-[#9CB3AA]'
              }`}
            >
              {activeSeasonInfo.suitability}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeSeasonInfo.skyConditionBn}</span>
          </div>

          <p className="text-sm text-[#9CB3AA] leading-relaxed">
            {activeSeasonInfo.recommendationBn}
          </p>

          <div className="pt-2 space-y-1.5">
            <div className="text-xs font-semibold text-[#ECF5F1]">
              এই মৌসুমের বিশেষ আকর্ষণ:
            </div>
            <ul className="space-y-1 text-xs text-[#9CB3AA]">
              {activeSeasonInfo.highlightsBn.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5 lg:border-l lg:border-emerald-400/15 lg:pl-5 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-xs pb-3 border-b border-emerald-400/15">
            <div>
              <div className="text-[#9CB3AA]">তাপমাত্রা</div>
              <div className="font-semibold font-mono-num text-[#ECF5F1] mt-0.5">
                {activeSeasonInfo.avgTempRangeBn}
              </div>
            </div>
            <div>
              <div className="text-[#9CB3AA]">বৃষ্টিপাত</div>
              <div className="font-semibold font-mono-num text-[#ECF5F1] mt-0.5">
                {activeSeasonInfo.rainfallLevelBn}
              </div>
            </div>
            <div>
              <div className="text-[#9CB3AA]">আর্দ্রতা</div>
              <div className="font-semibold font-mono-num text-[#ECF5F1] mt-0.5">
                {activeSeasonInfo.humidityBn}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#ECF5F1] mb-1.5">
              সাথে কী নেবেন (প্যাকিং গাইড):
            </div>
            <div className="text-xs text-[#9CB3AA] leading-relaxed">
              {activeSeasonInfo.packingTipsBn.join(' · ')}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 12-Month 3D Bar Calendar */}
      <div className="pt-4 border-t border-emerald-400/15 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-semibold text-[#ECF5F1] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <span>সারা বছরের মাসভিত্তিক আবহাওয়া ও ভ্রমণ উপযোগিতা (মাস নির্বাচন করুন)</span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#9CB3AA]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> সেরা সময়
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block" /> উপযোগী
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" /> সতর্কতা
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
          {guide.monthly.map((m) => {
            const isSelected = m.monthIndex === activeMonthIdx;
            const isCurrent = m.monthIndex === guide.currentMonthIndex;
            const barPct = Math.max(14, Math.round((m.rainfallMm / maxRainScale) * 100));
            const barColor =
              m.suitability === 'সেরা'
                ? 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                : m.suitability === 'সতর্কতা'
                  ? 'bg-gradient-to-t from-amber-500 to-amber-300'
                  : 'bg-gradient-to-t from-sky-500 to-sky-300';

            return (
              <button
                key={m.monthIndex}
                type="button"
                onClick={() => setActiveMonthIdx(m.monthIndex)}
                className={`p-1.5 rounded-xl border text-center transition-colors cursor-pointer flex flex-col items-center justify-between ${
                  isSelected
                    ? 'bg-emerald-950/75 border-emerald-400 shadow-[0_0_16px_-4px_rgba(16,185,129,0.55)]'
                    : 'well-3d hover:border-emerald-400/40'
                }`}
              >
                <div className="text-[10px] font-mono-num font-semibold text-[#ECF5F1]">
                  {toBengaliDigits(m.maxTempC)}°
                </div>
                <div className="w-full h-11 flex items-end justify-center my-1">
                  <div
                    className={`w-3.5 rounded-t-sm transition-all shadow-sm ${barColor}`}
                    style={{ height: `${barPct}%` }}
                  />
                </div>
                <div className="text-[11px] font-medium text-[#ECF5F1] whitespace-nowrap">
                  {m.shortBn}
                  {isCurrent ? '*' : ''}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9CB3AA] well-3d rounded-xl px-3.5 py-2.5">
          <div>
            <span className="font-semibold text-[#ECF5F1]">
              {inspectedMonthStat.monthBn} মাসের পূর্বাভাস:
            </span>{' '}
            <span className="font-mono-num">
              সর্বনিম্ন {toBengaliDigits(inspectedMonthStat.minTempC)}° সে. / সর্বোচ্চ{' '}
              {toBengaliDigits(inspectedMonthStat.maxTempC)}° সে. · বৃষ্টিপাত{' '}
              {toBengaliDigits(inspectedMonthStat.rainfallMm)} মিমি · আর্দ্রতা{' '}
              {toBengaliDigits(inspectedMonthStat.humidityPct)}%
            </span>
          </div>
          <div
            className={`font-semibold ${
              inspectedMonthStat.suitability === 'সেরা'
                ? 'text-emerald-400'
                : inspectedMonthStat.suitability === 'সতর্কতা'
                  ? 'text-amber-400'
                  : 'text-sky-400'
            }`}
          >
            ভ্রমণ মান: {inspectedMonthStat.suitability}
          </div>
        </div>
      </div>
    </section>
  );
};
