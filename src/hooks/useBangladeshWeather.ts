import { useEffect, useState } from 'react';

export type BangladeshWeatherTheme =
  | 'winter_frost'
  | 'monsoon_rain'
  | 'thunderstorm'
  | 'sunny_golden'
  | 'cloudy_breeze';

export interface BangladeshWeatherState {
  theme: BangladeshWeatherTheme;
  temperatureC: number;
  isDay: boolean;
  labelBn: string;
  labelEn: string;
  isLive: boolean;
}

const CACHE_KEY = 'downworksup_bd_weather_v1';
const CACHE_TTL_MS = 15 * 60 * 1000;

interface CachedWeather {
  timestamp: number;
  data: BangladeshWeatherState;
}

export const WEATHER_LABELS: Record<BangladeshWeatherTheme, { bn: string; en: string }> = {
  winter_frost: { bn: 'শীত ও তুষার', en: 'Winter Frost' },
  monsoon_rain: { bn: 'বর্ষা ও বৃষ্টি', en: 'Monsoon Rain' },
  thunderstorm: { bn: 'কালবৈশাখী ঝড়', en: 'Stormy' },
  sunny_golden: { bn: 'সোনালী রোদ', en: 'Golden Sun' },
  cloudy_breeze: { bn: 'মেঘলা ও স্নিগ্ধ', en: 'Breezy Mist' },
};

function getSeasonalBangladeshFallback(): BangladeshWeatherState {
  // Use current Dhaka time & month so fallback matches Bangladesh's real 6-season climate
  const now = new Date();
  const dhakaHour = (now.getUTCHours() + 6) % 24;
  const isDay = dhakaHour >= 6 && dhakaHour < 18;
  const month = now.getUTCMonth() + 1; // 1..12

  if (month === 12 || month === 1 || month === 2) {
    return {
      theme: 'winter_frost',
      temperatureC: isDay ? 20 : 14,
      isDay,
      labelBn: WEATHER_LABELS.winter_frost.bn,
      labelEn: WEATHER_LABELS.winter_frost.en,
      isLive: false,
    };
  }
  if (month >= 6 && month <= 9) {
    return {
      theme: 'monsoon_rain',
      temperatureC: isDay ? 29 : 26,
      isDay,
      labelBn: WEATHER_LABELS.monsoon_rain.bn,
      labelEn: WEATHER_LABELS.monsoon_rain.en,
      isLive: false,
    };
  }
  if (month === 4 || month === 5) {
    return {
      theme: isDay ? 'sunny_golden' : 'thunderstorm',
      temperatureC: isDay ? 34 : 27,
      isDay,
      labelBn: isDay ? WEATHER_LABELS.sunny_golden.bn : WEATHER_LABELS.thunderstorm.bn,
      labelEn: isDay ? WEATHER_LABELS.sunny_golden.en : WEATHER_LABELS.thunderstorm.en,
      isLive: false,
    };
  }
  return {
    theme: isDay ? 'sunny_golden' : 'cloudy_breeze',
    temperatureC: isDay ? 28 : 23,
    isDay,
    labelBn: isDay ? WEATHER_LABELS.sunny_golden.bn : WEATHER_LABELS.cloudy_breeze.bn,
    labelEn: isDay ? WEATHER_LABELS.sunny_golden.en : WEATHER_LABELS.cloudy_breeze.en,
    isLive: false,
  };
}

function mapOpenMeteoToTheme(
  weatherCode: number,
  tempC: number,
  isDay: boolean
): BangladeshWeatherTheme {
  // WMO weather interpretation codes
  if (weatherCode >= 95) return 'thunderstorm';
  if (
    (weatherCode >= 51 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82)
  ) {
    return 'monsoon_rain';
  }
  if (
    weatherCode === 45 ||
    weatherCode === 48 ||
    (weatherCode >= 71 && weatherCode <= 77) ||
    tempC <= 21
  ) {
    return 'winter_frost';
  }
  if ((weatherCode === 0 || weatherCode === 1) && isDay) {
    return 'sunny_golden';
  }
  return 'cloudy_breeze';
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
      // Ignore storage failures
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
        const theme = mapOpenMeteoToTheme(code, tempC, isDay);

        const nextState: BangladeshWeatherState = {
          theme,
          temperatureC: tempC,
          isDay,
          labelBn: WEATHER_LABELS[theme].bn,
          labelEn: WEATHER_LABELS[theme].en,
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
