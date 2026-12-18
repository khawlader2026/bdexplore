import type { District } from '../data/types';
import { getDistrictWeatherGuide } from '../data/seasonalWeather';

export type WeatherVisualKind =
  | 'clear-day'
  | 'clear-night'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'storm';

export interface DailyForecastDay {
  dateIso: string;
  dayLabelBn: string;
  minTempC: number;
  maxTempC: number;
  rainProbPct: number;
  conditionBn: string;
  visualKind: WeatherVisualKind;
}

export interface LiveWeatherSnapshot {
  districtId: string;
  source: 'live-api' | 'simulated-model';
  temperatureC: number;
  apparentTempC: number;
  humidityPct: number;
  windKmh: number;
  precipitationMm: number;
  rainProbTodayPct: number;
  isDay: boolean;
  weatherCode: number;
  conditionBn: string;
  visualKind: WeatherVisualKind;
  comfortTipBn: string;
  observedTimeBn: string;
  forecast5Days: DailyForecastDay[];
  fetchedAtMs: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const weatherCache = new Map<string, LiveWeatherSnapshot>();

const WEEKDAYS_BN = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

function decodeWmoCode(
  code: number,
  isDay: boolean,
): { conditionBn: string; visualKind: WeatherVisualKind } {
  if (code === 0) {
    return {
      conditionBn: isDay ? 'পরিষ্কার রৌদ্রোজ্জ্বল আকাশ' : 'পরিষ্কার রাতের আকাশ',
      visualKind: isDay ? 'clear-day' : 'clear-night',
    };
  }
  if (code === 1 || code === 2) {
    return {
      conditionBn: 'আংশিক মেঘলা আকাশ',
      visualKind: 'partly-cloudy',
    };
  }
  if (code === 3) {
    return {
      conditionBn: 'ঘন মেঘলা আকাশ',
      visualKind: 'cloudy',
    };
  }
  if (code === 45 || code === 48) {
    return {
      conditionBn: 'হালকা থেকে মাঝারি কুয়াশা',
      visualKind: 'fog',
    };
  }
  if ((code >= 51 && code <= 57) || code === 61 || code === 80) {
    return {
      conditionBn: 'হালকা গুঁড়ি গুঁড়ি বৃষ্টি',
      visualKind: 'rain',
    };
  }
  if ((code >= 63 && code <= 67) || code === 81 || code === 82) {
    return {
      conditionBn: 'মাঝারি থেকে ভারী বৃষ্টি',
      visualKind: 'rain',
    };
  }
  if (code >= 95) {
    return {
      conditionBn: 'বজ্রসহ দমকা বৃষ্টি',
      visualKind: 'storm',
    };
  }
  return {
    conditionBn: isDay ? 'স্বাভাবিক আবহাওয়া' : 'শান্ত রাতের আবহাওয়া',
    visualKind: isDay ? 'partly-cloudy' : 'clear-night',
  };
}

function getDhakaNowInfo(): { hour: number; timeBn: string; date: Date } {
  const now = new Date();
  const dhakaStr = now.toLocaleString('en-US', { timeZone: 'Asia/Dhaka' });
  const dhakaDate = new Date(dhakaStr);
  const hour = dhakaDate.getHours();
  const minute = dhakaDate.getMinutes();
  const period = hour >= 12 ? 'অপরাহ্ণ' : 'পূর্বাহ্ণ';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  const toBn = (n: number) =>
    String(n)
      .padStart(2, '0')
      .replace(/\d/g, (d) => bnDigits[Number(d)] ?? d);
  return {
    hour,
    timeBn: `${toBn(h12)}:${toBn(minute)} (${period})`,
    date: dhakaDate,
  };
}

function buildComfortTip(
  tempC: number,
  humidityPct: number,
  rainProbPct: number,
  district: District,
): string {
  if (rainProbPct >= 55) {
    return 'বৃষ্টির সম্ভাবনা বেশি — ছাতা বা রেইনকোট ও ওয়াটারপ্রুফ ব্যাগ সাথে রাখুন।';
  }
  if (tempC >= 33) {
    return 'গরম আবহাওয়া — পর্যাপ্ত পানীয় জল, রোদচশমা ও হালকা সুতি পোশাক নিন।';
  }
  if (tempC <= 16) {
    return district.elevationLevel === 3
      ? 'পাহাড়ে বেশ শীতল আবহাওয়া ও কুয়াশা — উষ্ণ জ্যাকেট সাথে রাখুন।'
      : 'শীতল ও মনোরম আবহাওয়া — হালকা শীতবস্ত্র সাথে রাখলে ভ্রমণ আরামদায়ক হবে।';
  }
  if (humidityPct >= 82) {
    return 'বাতাসে আর্দ্রতা কিছুটা বেশি — আরামদায়ক জুতা ও হালকা পোশাকে ঘুরুন।';
  }
  return 'এই মুহূর্তে বাইরে ঘোরাঘুরির জন্য অত্যন্ত চমৎকার ও মনোরম আবহাওয়া।';
}

function formatDayLabel(dateIso: string, index: number): string {
  if (index === 0) return 'আজ';
  if (index === 1) return 'আগামীকাল';
  const d = new Date(`${dateIso}T12:00:00+06:00`);
  return WEEKDAYS_BN[d.getDay()] ?? 'পরবর্তী দিন';
}

export function buildSimulatedLiveWeather(district: District): LiveWeatherSnapshot {
  const guide = getDistrictWeatherGuide(district);
  const monthStat = guide.monthly[guide.currentMonthIndex];
  const { hour, timeBn, date } = getDhakaNowInfo();
  const isDay = hour >= 6 && hour < 18;

  // Smooth diurnal curve peaking around 14:30 and dipping around 05:00
  const phase = ((hour - 5) / 24) * Math.PI * 2;
  const diurnalRatio = 0.5 - 0.5 * Math.cos(phase);
  const districtJitter = ((Math.round(district.lat * 100 + district.lng * 100) % 7) - 3) * 0.25;
  const temperatureC = Number(
    (
      monthStat.minTempC +
      (monthStat.maxTempC - monthStat.minTempC) * diurnalRatio +
      districtJitter
    ).toFixed(1),
  );

  const humidityPct = Math.min(
    96,
    Math.max(42, Math.round(monthStat.humidityPct + (isDay ? -7 : 8))),
  );
  const apparentTempC = Number(
    (temperatureC + (humidityPct > 72 ? 1.4 : -0.4)).toFixed(1),
  );
  const windKmh = Math.max(4, Math.round(monthStat.windKmh + (isDay ? 2 : -1)));
  const rainProbTodayPct =
    monthStat.rainfallMm > 200 ? 68 : monthStat.rainfallMm > 70 ? 35 : 10;
  const weatherCode =
    rainProbTodayPct >= 55 ? 61 : !isDay && monthStat.minTempC <= 15 ? 45 : rainProbTodayPct >= 30 ? 2 : 0;
  const decoded = decodeWmoCode(weatherCode, isDay);

  const forecast5Days: DailyForecastDay[] = Array.from({ length: 5 }, (_, idx) => {
    const fDate = new Date(date);
    fDate.setDate(date.getDate() + idx);
    const iso = fDate.toISOString().slice(0, 10);
    const shift = ((idx + district.nameEn.length) % 3) - 1;
    const minT = Math.round(monthStat.minTempC + shift * 0.6);
    const maxT = Math.round(monthStat.maxTempC + shift * 0.8);
    const rProb = Math.min(90, Math.max(5, rainProbTodayPct + shift * 8));
    const dayCode = rProb >= 55 ? 61 : rProb >= 30 ? 2 : 0;
    const dayDecoded = decodeWmoCode(dayCode, true);
    return {
      dateIso: iso,
      dayLabelBn: formatDayLabel(iso, idx),
      minTempC: minT,
      maxTempC: maxT,
      rainProbPct: rProb,
      conditionBn: dayDecoded.conditionBn,
      visualKind: dayDecoded.visualKind,
    };
  });

  return {
    districtId: district.id,
    source: 'simulated-model',
    temperatureC,
    apparentTempC,
    humidityPct,
    windKmh,
    precipitationMm: rainProbTodayPct >= 55 ? 2.4 : 0,
    rainProbTodayPct,
    isDay,
    weatherCode,
    conditionBn: decoded.conditionBn,
    visualKind: decoded.visualKind,
    comfortTipBn: buildComfortTip(temperatureC, humidityPct, rainProbTodayPct, district),
    observedTimeBn: timeBn,
    forecast5Days,
    fetchedAtMs: Date.now(),
  };
}

export async function fetchDistrictLiveWeather(
  district: District,
  forceRefresh = false,
): Promise<LiveWeatherSnapshot> {
  const cached = weatherCache.get(district.id);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAtMs < CACHE_TTL_MS) {
    return cached;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 5500);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${district.lat.toFixed(4)}&longitude=${district.lng.toFixed(4)}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=Asia%2FDhaka&forecast_days=5`;

    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Weather API HTTP ${res.status}`);
    }
    const data = await res.json();
    const cur = data?.current;
    const daily = data?.daily;

    if (!cur || typeof cur.temperature_2m !== 'number') {
      throw new Error('Incomplete Open-Meteo payload');
    }

    const isDay = Boolean(cur.is_day);
    const weatherCode = Number(cur.weather_code ?? 0);
    const decoded = decodeWmoCode(weatherCode, isDay);
    const { timeBn } = getDhakaNowInfo();

    const forecast5Days: DailyForecastDay[] = Array.isArray(daily?.time)
      ? daily.time.slice(0, 5).map((iso: string, idx: number) => {
          const dCode = Number(daily.weather_code?.[idx] ?? 0);
          const dDecoded = decodeWmoCode(dCode, true);
          return {
            dateIso: iso,
            dayLabelBn: formatDayLabel(iso, idx),
            minTempC: Math.round(Number(daily.temperature_2m_min?.[idx] ?? 20)),
            maxTempC: Math.round(Number(daily.temperature_2m_max?.[idx] ?? 30)),
            rainProbPct: Math.round(Number(daily.precipitation_probability_max?.[idx] ?? 0)),
            conditionBn: dDecoded.conditionBn,
            visualKind: dDecoded.visualKind,
          };
        })
      : buildSimulatedLiveWeather(district).forecast5Days;

    const rainProbTodayPct = forecast5Days[0]?.rainProbPct ?? 0;
    const tempC = Number(cur.temperature_2m.toFixed(1));
    const humidityPct = Math.round(Number(cur.relative_humidity_2m ?? 70));

    const snapshot: LiveWeatherSnapshot = {
      districtId: district.id,
      source: 'live-api',
      temperatureC: tempC,
      apparentTempC: Number(Number(cur.apparent_temperature ?? tempC).toFixed(1)),
      humidityPct,
      windKmh: Math.round(Number(cur.wind_speed_10m ?? 8)),
      precipitationMm: Number(Number(cur.precipitation ?? 0).toFixed(1)),
      rainProbTodayPct,
      isDay,
      weatherCode,
      conditionBn: decoded.conditionBn,
      visualKind: decoded.visualKind,
      comfortTipBn: buildComfortTip(tempC, humidityPct, rainProbTodayPct, district),
      observedTimeBn: timeBn,
      forecast5Days,
      fetchedAtMs: Date.now(),
    };

    weatherCache.set(district.id, snapshot);
    return snapshot;
  } catch {
    const fallback = buildSimulatedLiveWeather(district);
    weatherCache.set(district.id, fallback);
    return fallback;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
