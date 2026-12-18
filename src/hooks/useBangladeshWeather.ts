import { useEffect, useState } from 'react';

export type BangladeshSeason =
  | 'grishmo'  // গ্রীষ্ম — Summer (Mid-Apr to Mid-Jun)
  | 'borsha'   // বর্ষা — Monsoon (Mid-Jun to Mid-Aug)
  | 'shorot'   // শরৎ — Autumn (Mid-Aug to Mid-Oct)
  | 'hemonto'  // হেমন্ত — Late Autumn / Harvest (Mid-Oct to Mid-Dec)
  | 'sheet'    // শীত — Winter (Mid-Dec to Mid-Feb)
  | 'boshonto'; // বসন্ত — Spring (Mid-Feb to Mid-Apr)

export interface BangladeshWeatherState {
  season: BangladeshSeason;
  temperatureC: number;
  isDay: boolean;
  isRainingNow: boolean;
  isStormNow: boolean;
  labelBn: string;
  labelEn: string;
  isLive: boolean;
}

const CACHE_KEY = 'downworksup_bd_six_seasons_v2';
const CACHE_TTL_MS = 15 * 60 * 1000;

interface CachedWeather {
  timestamp: number;
  data: BangladeshWeatherState;
}

export const BANGLADESH_SEASONS: Record<
  BangladeshSeason,
  { bn: string; en: string; descBn: string; descEn: string }
> = {
  grishmo: {
    bn: 'গ্রীষ্মকাল',
    en: 'Summer (Grishmo)',
    descBn: 'সোনালী রোদ ও তুষার',
    descEn: 'Golden Sun & Snow',
  },
  borsha: {
    bn: 'বর্ষাকাল',
    en: 'Monsoon (Borsha)',
    descBn: 'বৃষ্টি ও তুষার',
    descEn: 'Monsoon Rain & Snow',
  },
  shorot: {
    bn: 'শরৎকাল',
    en: 'Autumn (Shorot)',
    descBn: 'সাদা মেঘ, কাশফুল ও তুষার',
    descEn: 'Kashphul Breeze & Snow',
  },
  hemonto: {
    bn: 'হেমন্তকাল',
    en: 'Late Autumn (Hemonto)',
    descBn: 'সোনালী ফসল, শিশির ও তুষার',
    descEn: 'Harvest Gold & Snow',
  },
  sheet: {
    bn: 'শীতকাল',
    en: 'Winter (Sheet)',
    descBn: 'কুয়াশা, বরফ ও তুষারপাত',
    descEn: 'Winter Frost & Snowfall',
  },
  boshonto: {
    bn: 'বসন্তকাল',
    en: 'Spring (Boshonto)',
    descBn: 'কৃষ্ণচূড়া পাপড়ি ও তুষার',
    descEn: 'Spring Blossoms & Snow',
  },
};

export const SIX_SEASON_ORDER: BangladeshSeason[] = [
  'grishmo',
  'borsha',
  'shorot',
  'hemonto',
  'sheet',
  'boshonto',
];

/**
 * Computes the exact current Bangladesh season (ষড়ঋতু) using Dhaka local time (UTC+6)
 * aligned with the official Bengali calendar (Boishakh–Chaitra).
 */
export function getCurrentBangladeshSeason(date = new Date()): BangladeshSeason {
  const dhakaMs = date.getTime() + 6 * 60 * 60 * 1000;
  const d = new Date(dhakaMs);
  const m = d.getUTCMonth() + 1; // 1..12
  const day = d.getUTCDate(); // 1..31
  const md = m * 100 + day;

  // Boishakh & Jyoishtho: Apr 14 – Jun 14 (Grishmo / Summer)
  if (md >= 414 && md <= 614) return 'grishmo';
  // Asharh & Shrabon: Jun 15 – Aug 15 (Borsha / Monsoon)
  if (md >= 615 && md <= 815) return 'borsha';
  // Bhadro & Ashwin: Aug 16 – Oct 15 (Shorot / Autumn)
  if (md >= 816 && md <= 1015) return 'shorot';
  // Kartik & Ogrohayon: Oct 16 – Dec 14 (Hemonto / Late Autumn)
  if (md >= 1016 && md <= 1214) return 'hemonto';
  // Poush & Magh: Dec 15 – Feb 13 (Sheet / Winter)
  if (md >= 1215 || md <= 213) return 'sheet';
  // Falgun & Chaitro: Feb 14 – Apr 13 (Boshonto / Spring)
  return 'boshonto';
}

function getSeasonalBangladeshFallback(): BangladeshWeatherState {
  const now = new Date();
  const dhakaHour = (now.getUTCHours() + 6) % 24;
  const isDay = dhakaHour >= 6 && dhakaHour < 18;
  const season = getCurrentBangladeshSeason(now);

  const defaultTemps: Record<BangladeshSeason, [number, number]> = {
    grishmo: [34, 27],
    borsha: [30, 26],
    shorot: [31, 25],
    hemonto: [27, 20],
    sheet: [20, 13],
    boshonto: [29, 21],
  };

  return {
    season,
    temperatureC: isDay ? defaultTemps[season][0] : defaultTemps[season][1],
    isDay,
    isRainingNow: season === 'borsha',
    isStormNow: false,
    labelBn: BANGLADESH_SEASONS[season].bn,
    labelEn: BANGLADESH_SEASONS[season].en,
    isLive: false,
  };
}

export function useBangladeshWeather() {
  const [weather, setWeather] = useState<BangladeshWeatherState>(() => {
    try {
      const raw = window.localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CachedWeather;
        if (parsed?.data && Date.now() - parsed.timestamp < CACHE_TTL_MS) {
          return parsed.data;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return getSeasonalBangladeshFallback();
  });

  useEffect(() => {
    let cancelled = false;

    const fetchDhakaWeather = async () => {
      try {
        const raw = window.localStorage.getItem(CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as CachedWeather;
          if (parsed?.data && Date.now() - parsed.timestamp < CACHE_TTL_MS) {
            return;
          }
        }
      } catch {
        // Proceed to fetch
      }

      try {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 5000);
        const res = await fetch(
          'https://api.open-meteo.com/v1/forecast?latitude=23.8103&longitude=90.4125&current=temperature_2m,weather_code,is_day&timezone=Asia%2FDhaka',
          { signal: controller.signal }
        );
        window.clearTimeout(timeoutId);
        if (!res.ok) return;

        const json = (await res.json()) as {
          current?: {
            temperature_2m?: number;
            weather_code?: number;
            is_day?: number;
          };
        };
        const current = json?.current;
        if (!current || typeof current.temperature_2m !== 'number') return;

        const tempC = Math.round(current.temperature_2m);
        const code = typeof current.weather_code === 'number' ? current.weather_code : 0;
        const isDay = current.is_day !== 0;

        const isStormNow = code >= 95;
        const isRainingNow =
          isStormNow ||
          (code >= 51 && code <= 67) ||
          (code >= 80 && code <= 82);

        // Start from Bangladesh's true current Bengali calendar season,
        // and dynamically elevate to Borsha if live rain is falling in Dhaka
        let season = getCurrentBangladeshSeason();
        if (isRainingNow && season !== 'sheet') {
          season = 'borsha';
        }

        const nextState: BangladeshWeatherState = {
          season,
          temperatureC: tempC,
          isDay,
          isRainingNow,
          isStormNow,
          labelBn: BANGLADESH_SEASONS[season].bn,
          labelEn: BANGLADESH_SEASONS[season].en,
          isLive: true,
        };

        if (!cancelled) {
          setWeather(nextState);
          try {
            window.localStorage.setItem(
              CACHE_KEY,
              JSON.stringify({ timestamp: Date.now(), data: nextState })
            );
          } catch {
            // Ignore quota errors
          }
        }
      } catch {
        // Keep clean seasonal Bangladesh fallback silently
      }
    };

    void fetchDhakaWeather();
    return () => {
      cancelled = true;
    };
  }, []);

  return weather;
}
