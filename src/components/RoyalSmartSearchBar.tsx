import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  BadgeCheck,
  Calendar,
  Clock,
  Cloud,
  CloudRain,
  Flower2,
  Leaf,
  Mic,
  MicOff,
  Snowflake,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  BANGLADESH_SEASONS,
  SIX_SEASON_ORDER,
  useBangladeshWeather,
  type BangladeshSeason,
} from '../hooks/useBangladeshWeather';
import { FrostedIceOverlay, type FrostPhase } from './FrostedIceOverlay';

const CUSTOM_DESIGN_LOGO_SRC =
  './assets/aistudio/Colorful_graphic_design_tools_icon_ab5a4aa5_4491ebb4.jpg';

const BN_SHORT_MONTHS = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রি',
  'মে',
  'জুন',
  'জুলা',
  'আগ',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
] as const;

const EN_SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

function toBnDigits(input: string): string {
  return input.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

function getBangladeshDateTime(now: Date, lang: 'bn' | 'en'): { dateText: string; timeText: string } {
  // Always compute exact Bangladesh Standard Time (UTC+6, Asia/Dhaka)
  const dhaka = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const day = dhaka.getUTCDate();
  const monthIdx = dhaka.getUTCMonth();
  const year = dhaka.getUTCFullYear();
  const hours24 = dhaka.getUTCHours();
  const minutes = dhaka.getUTCMinutes();
  const seconds = dhaka.getUTCSeconds();

  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  const pad2 = (n: number) => String(n).padStart(2, '0');

  const rawTime = `${pad2(hours12)}:${pad2(minutes)}:${pad2(seconds)}`;
  if (lang === 'bn') {
    return {
      dateText: `${toBnDigits(String(day))} ${BN_SHORT_MONTHS[monthIdx]}, ${toBnDigits(String(year))}`,
      timeText: `${toBnDigits(rawTime)} ${period}`,
    };
  }
  return {
    dateText: `${pad2(day)} ${EN_SHORT_MONTHS[monthIdx]}, ${year}`,
    timeText: `${rawTime} ${period}`,
  };
}

interface SuggestionItem {
  id: string;
  bn: string;
  en: string;
  query: string;
}

const TALENT_SUGGESTIONS: SuggestionItem[] = [
  {
    id: 'react-eng',
    bn: 'সিনিয়র রিয়েক্ট ও টাইপস্ক্রিপ্ট ইঞ্জিনিয়ার',
    en: 'Senior React & TypeScript Engineer',
    query: 'React',
  },
  {
    id: 'ui-ux',
    bn: 'ইউআই/ইউএক্স ও মোবাইল অ্যাপ ডিজাইনার',
    en: 'UI/UX & Mobile App Designer',
    query: 'Design',
  },
  {
    id: 'flutter-dev',
    bn: 'ফ্লাটার ও মোবাইল অ্যাপ ডেভেলপার',
    en: 'Flutter & Mobile App Developer',
    query: 'Mobile',
  },
  {
    id: 'seo-marketing',
    bn: 'এসইও ও ডিজিটাল মার্কেটিং এক্সপার্ট',
    en: 'SEO & Digital Marketing Expert',
    query: 'SEO',
  },
  {
    id: 'data-python',
    bn: 'ডেটা অ্যানালিস্ট ও পাইথন অটোমেশন',
    en: 'Data Analyst & Python Automation',
    query: 'Data',
  },
  {
    id: 'content-writer',
    bn: 'কনটেন্ট রাইটার ও ব্র্যান্ড স্ট্র্যাটেজিস্ট',
    en: 'Content Writer & Brand Strategist',
    query: 'Writing',
  },
];

const JOB_SUGGESTIONS: SuggestionItem[] = [
  {
    id: 'job-ecommerce',
    bn: 'ই-কমার্স ওয়েবসাইট ও পেমেন্ট ইন্টিগ্রেশন',
    en: 'E-commerce Website & Payment Integration',
    query: 'Web',
  },
  {
    id: 'job-ui',
    bn: 'ফিগমা মোবাইল অ্যাপ ইউআই ডিজাইন',
    en: 'Figma Mobile App UI Design',
    query: 'Design',
  },
  {
    id: 'job-nextjs',
    bn: 'রিয়েক্ট / নেক্সট.জেএস ড্যাশবোর্ড ডেভেলপমেন্ট',
    en: 'React / Next.js Dashboard Development',
    query: 'React',
  },
  {
    id: 'job-ai',
    bn: 'এআই চ্যাটবট ও অটোমেশন ওয়ার্কফ্লো',
    en: 'AI Chatbot & Automation Workflow',
    query: 'AI',
  },
  {
    id: 'job-seo',
    bn: 'টেকনিক্যাল এসইও ও গ্রোথ মার্কেটিং',
    en: 'Technical SEO & Growth Marketing',
    query: 'Marketing',
  },
];

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface RoyalSmartSearchBarProps {
  mode: 'jobs' | 'talent';
  onSearch: (mode: 'jobs' | 'talent', query: string) => void;
  avatarUrl?: string;
  centered?: boolean;
}

export function RoyalSmartSearchBar({
  mode,
  onSearch,
  centered = true,
}: RoyalSmartSearchBarProps) {
  const { lang, toggleLang, t, formatNumber } = useLanguage();
  const { pushToast } = useMarketplace();
  const liveWeather = useBangladeshWeather();
  const [overrideSeason, setOverrideSeason] = useState<BangladeshSeason | null>(null);

  const activeSeason: BangladeshSeason = overrideSeason ?? liveWeather.season;

  const SEASON_CYCLE: (BangladeshSeason | null)[] = [null, ...SIX_SEASON_ORDER];

  const cycleSeasonPreview = () => {
    const idx = SEASON_CYCLE.indexOf(overrideSeason);
    const next = SEASON_CYCLE[(idx + 1) % SEASON_CYCLE.length];
    setOverrideSeason(next);
    if (!isFocusedRef.current && queryRef.current.trim().length === 0) {
      clearTimers();
      setFrostPhase('frosted');
    }
  };

  const SeasonIcon =
    activeSeason === 'grishmo'
      ? Sun
      : activeSeason === 'borsha'
        ? CloudRain
        : activeSeason === 'shorot'
          ? Cloud
          : activeSeason === 'hemonto'
            ? Leaf
            : activeSeason === 'boshonto'
              ? Flower2
              : Snowflake;

  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [listening, setListening] = useState(false);
  const [nowDate, setNowDate] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const bdClock = useMemo(() => getBangladeshDateTime(nowDate, lang), [nowDate, lang]);

  // Interactive Frosted Ice state machine
  const [frostPhase, setFrostPhase] = useState<FrostPhase>('frosted');
  const [shatterKey, setShatterKey] = useState(0);
  const [shatterRecoil, setShatterRecoil] = useState(false);
  const [shatterOrigin, setShatterOrigin] = useState<{ x: number; y: number } | null>(null);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);

  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);
  const queryRef = useRef('');
  const regenTimerRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const frostDoneTimerRef = useRef<number | null>(null);
  const recoilTimerRef = useRef<number | null>(null);

  const searchPillRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  queryRef.current = query;

  const clearTimers = () => {
    if (regenTimerRef.current !== null) {
      window.clearTimeout(regenTimerRef.current);
      regenTimerRef.current = null;
    }
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    if (frostDoneTimerRef.current !== null) {
      window.clearTimeout(frostDoneTimerRef.current);
      frostDoneTimerRef.current = null;
    }
    if (recoilTimerRef.current !== null) {
      window.clearTimeout(recoilTimerRef.current);
      recoilTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, []);

  const scheduleFrostRegeneration = (delayMs = 900) => {
    if (regenTimerRef.current !== null) {
      window.clearTimeout(regenTimerRef.current);
    }
    regenTimerRef.current = window.setTimeout(() => {
      regenTimerRef.current = null;
      if (isHoveredRef.current || isFocusedRef.current || queryRef.current.trim().length > 0) {
        return;
      }
      setFrostPhase('regenerating');
      frostDoneTimerRef.current = window.setTimeout(() => {
        frostDoneTimerRef.current = null;
        if (!isHoveredRef.current && !isFocusedRef.current && queryRef.current.trim().length === 0) {
          setFrostPhase('frosted');
        }
      }, 1250);
    }, delayMs);
  };

  const getRelativePoint = (clientX: number, clientY: number) => {
    const rect = searchPillRef.current?.getBoundingClientRect();
    if (!rect) return { x: 260, y: 28 };
    return {
      x: Math.max(0, Math.min(rect.width, clientX - rect.left)),
      y: Math.max(0, Math.min(rect.height, clientY - rect.top)),
    };
  };

  const handlePillMouseEnter = (e: React.MouseEvent<HTMLFormElement>) => {
    isHoveredRef.current = true;
    clearTimers();
    setHoverPoint(getRelativePoint(e.clientX, e.clientY));
    if (frostPhase === 'frosted' || frostPhase === 'regenerating') {
      // Gently warm & thin the frost on hover so clicking reliably triggers a full shatter,
      // while lingering without clicking still melts it away smoothly for seamless typing.
      setFrostPhase('warming');
      clearTimerRef.current = window.setTimeout(() => {
        clearTimerRef.current = null;
        if (isHoveredRef.current) {
          setFrostPhase('clear');
        }
      }, 2200);
    }
  };

  const handlePillMouseMove = (e: React.MouseEvent<HTMLFormElement>) => {
    if (frostPhase === 'warming') {
      setHoverPoint(getRelativePoint(e.clientX, e.clientY));
    }
  };

  const handlePillMouseLeave = () => {
    isHoveredRef.current = false;
    setHoverPoint(null);
    if (!isFocusedRef.current && queryRef.current.trim().length === 0) {
      scheduleFrostRegeneration(850);
    }
  };

  const handlePillPointerDown = (e: React.PointerEvent<HTMLFormElement>) => {
    // Shatter dramatically whenever clicked/tapped while frosted, regenerating, or warming!
    if (frostPhase === 'frosted' || frostPhase === 'regenerating' || frostPhase === 'warming') {
      clearTimers();
      setShatterOrigin(getRelativePoint(e.clientX, e.clientY));
      setShatterKey((k) => k + 1);
      setFrostPhase('shattered');
      setShowSuggestions(true);
      setShatterRecoil(true);
      recoilTimerRef.current = window.setTimeout(() => {
        recoilTimerRef.current = null;
        setShatterRecoil(false);
      }, 150);
      clearTimerRef.current = window.setTimeout(() => {
        clearTimerRef.current = null;
        setFrostPhase('clear');
      }, 420);

      // Focus input seamlessly unless user specifically clicked one of the action buttons
      const target = e.target as HTMLElement;
      if (!target.closest('button')) {
        window.requestAnimationFrame(() => {
          inputRef.current?.focus();
        });
      }
    }
  };

  const baseSuggestions = mode === 'jobs' ? JOB_SUGGESTIONS : TALENT_SUGGESTIONS;

  const filteredSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return baseSuggestions;
    const matched = baseSuggestions.filter(
      (item) =>
        item.bn.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.query.toLowerCase().includes(q)
    );
    return matched.length > 0 ? matched : baseSuggestions;
  }, [baseSuggestions, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(mode, query.trim());
  };

  const handleChipClick = (item: SuggestionItem) => {
    const displayLabel = lang === 'bn' ? item.bn : item.en;
    clearTimers();
    setFrostPhase('clear');
    setQuery(item.query || displayLabel);
    onSearch(mode, item.query);
  };

  const handleVoiceSearch = () => {
    clearTimers();
    setFrostPhase('clear');
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        start: () => void;
        stop: () => void;
        onstart: (() => void) | null;
        onend: (() => void) | null;
        onerror: (() => void) | null;
        onresult: ((event: SpeechRecognitionEventLike) => void) | null;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        start: () => void;
        stop: () => void;
        onstart: (() => void) | null;
        onend: (() => void) | null;
        onerror: (() => void) | null;
        onresult: ((event: SpeechRecognitionEventLike) => void) | null;
      };
    };

    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      pushToast(
        'info',
        t(
          'এই ব্রাউজারে ভয়েস সার্চ সমর্থিত নয় — অনুগ্রহ করে টাইপ করে খুঁজুন।',
          'Voice search is not supported in this browser — please type to search.'
        )
      );
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = () => setListening(false);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setQuery(transcript);
          onSearch(mode, transcript);
        }
      };
      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <div
      className={`w-full max-w-3xl space-y-2 text-left ${
        centered ? 'mx-auto' : 'mx-auto md:mx-0'
      }`}
    >
      {/* 0. Compact Live Bangladesh Date, AM/PM Clock & Six-Season Status Capsule */}
      <div className="flex justify-center">
        <div className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 px-3 sm:px-3.5 py-1 rounded-full bg-[#071914]/92 backdrop-blur-md border border-[#C69C4B]/55 text-[#F4FBF8] shadow-[0_8px_20px_-8px_rgba(0,18,14,0.7)] text-[11px] sm:text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#E5C784] font-medium whitespace-nowrap">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">{bdClock.dateText}</span>
          </span>
          <span aria-hidden="true" className="text-white/25">
            |
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-white whitespace-nowrap tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#5CE6A0] shrink-0" />
            <span>{bdClock.timeText}</span>
            <span className="text-[10px] font-sans font-semibold text-[#9FC7B8]">
              {t('বাংলাদেশ', 'BD')}
            </span>
          </span>
          <span aria-hidden="true" className="hidden xs:inline sm:inline text-white/25">
            |
          </span>
          <button
            type="button"
            onClick={cycleSeasonPreview}
            title={
              overrideSeason
                ? t(
                    `${BANGLADESH_SEASONS[overrideSeason].bn} (${BANGLADESH_SEASONS[overrideSeason].descBn}) · ক্লিক করে পরের ঋতু দেখুন`,
                    `${BANGLADESH_SEASONS[overrideSeason].en} (${BANGLADESH_SEASONS[overrideSeason].descEn}) · click to preview next season`
                  )
                : t(
                    `বাংলাদেশের ষড়ঋতু (লাইভ: ${BANGLADESH_SEASONS[liveWeather.season].bn}) · ক্লিক করে ৬ ঋতু দেখুন`,
                    `Bangladesh Six Seasons (Live: ${BANGLADESH_SEASONS[liveWeather.season].en}) · click to preview all 6 seasons`
                  )
            }
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/18 border border-[#E5C784]/40 text-[11px] font-medium text-[#F4E6C1] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <SeasonIcon className="w-3 h-3 text-[#5CE6A0] shrink-0" />
            <span>
              {overrideSeason
                ? t(BANGLADESH_SEASONS[overrideSeason].bn, BANGLADESH_SEASONS[overrideSeason].en)
                : `${t(BANGLADESH_SEASONS[liveWeather.season].bn, BANGLADESH_SEASONS[liveWeather.season].en)} · ${formatNumber(liveWeather.temperatureC)}°C`}
            </span>
          </button>
        </div>
      </div>

      {/* 1. Floating Suggested Chips Pill (DownWorksUp Marketplace Suggestions) */}
      {showSuggestions && (
        <div className="royal-search-pill-surface relative bg-white/98 backdrop-blur-md border border-[#DFD8C4] rounded-full px-2.5 sm:px-4 py-1 sm:py-1.5 shadow-[0_12px_30px_-10px_rgba(0,30,22,0.45)] flex items-center gap-1.5 sm:gap-2.5">
          <div className="inline-flex items-center gap-1 sm:gap-1.5 shrink-0 pr-2 sm:pr-2.5 border-r border-[#DFD8C4]">
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#C69C4B] shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-[#004432] whitespace-nowrap">
              {t('সাজেস্ট', 'Suggested')}
            </span>
          </div>

          <div className="flex-1 min-w-0 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5">
            {filteredSuggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleChipClick(item)}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full bg-[#F8F6EF] hover:bg-[#E8F4EF] border border-[#E3DCC9] hover:border-[#006A4E] text-xs sm:text-sm text-[#0A0C0B] whitespace-nowrap shrink-0 transition-all cursor-pointer"
              >
                <BadgeCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#006A4E] shrink-0" />
                <span>{t(item.bn, item.en)}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowSuggestions(false)}
            aria-label={t('সাজেস্ট বন্ধ করুন', 'Close suggestions')}
            className="p-1 text-[#5A5445] hover:text-[#D92338] rounded-full hover:bg-black/5 shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. Signature Royal Dark Obsidian-Emerald Smart Search Capsule + Interactive Snowy Graphic-Design Frost Overlay */}
      <form
        ref={searchPillRef}
        onSubmit={handleSubmit}
        onMouseEnter={handlePillMouseEnter}
        onMouseMove={handlePillMouseMove}
        onMouseLeave={handlePillMouseLeave}
        onPointerDown={handlePillPointerDown}
        className={`relative p-[2.5px] rounded-full bg-gradient-to-r from-[#006A4E] via-[#C69C4B] to-[#D92338] shadow-[0_22px_48px_-12px_rgba(0,18,14,0.8)] transition-transform duration-150 ${
          shatterRecoil ? 'scale-[0.985]' : 'scale-100'
        }`}
      >
        <div className="relative rounded-full bg-gradient-to-r from-[#071914] via-[#0B231C] to-[#071813] flex items-center gap-1.5 sm:gap-2.5 pl-1.5 sm:pl-2 pr-1.5 sm:pr-2 py-1 sm:py-1.5">
          {/* Animated Graphic Design Icon Medallion (Image 1 Optimized Inside Circular Ring) */}
          <div className="group relative w-9 h-9 sm:w-11 sm:h-11 rounded-full p-[2px] shrink-0 shadow-[0_0_16px_rgba(229,199,132,0.45)]">
            {/* Orbiting Royal Gold-Emerald-Crimson Halo Ring */}
            <div
              aria-hidden="true"
              className="royal-ring-orbit absolute inset-0 rounded-full"
              style={{
                background:
                  'conic-gradient(from 0deg, #E5C784, #5CE6A0, #FF5A6B, #7DD3FC, #E5C784)',
              }}
            />
            {/* Crisp Circular Lens Frame with GPU Floating & Tilting Logo + Passing Glass Sheen */}
            <div className="relative w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center ring-1 ring-[#071914]/60">
              <img
                src={CUSTOM_DESIGN_LOGO_SRC}
                alt="DownWorksUp Creative Studio"
                referrerPolicy="no-referrer"
                className="royal-logo-float w-full h-full object-cover transition-transform duration-300 group-hover:scale-125"
              />
              <span
                aria-hidden="true"
                className="royal-logo-sheen pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent"
              />
            </div>
          </div>

          {/* Search Text Input (High-Contrast White Text on Deep Dark Capsule) */}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => {
              isFocusedRef.current = true;
              clearTimers();
              setShowSuggestions(true);
              if (frostPhase !== 'shattered') {
                setFrostPhase('clear');
              }
            }}
            onBlur={() => {
              isFocusedRef.current = false;
              if (!isHoveredRef.current && queryRef.current.trim().length === 0) {
                scheduleFrostRegeneration(1000);
              }
            }}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === 'jobs'
                ? t(
                    'কাজ, প্রজেক্ট বা দক্ষতার বিবরণ লিখে খুঁজুন...',
                    'Search jobs, projects, or skills...'
                  )
                : t(
                    'ফ্রিল্যান্সার, দক্ষতা বা সার্ভিস লিখে খুঁজুন...',
                    'Search freelancers, skills, or services...'
                  )
            }
            className="flex-1 min-w-0 bg-transparent px-1 sm:px-1.5 py-1.5 sm:py-2 text-sm sm:text-base text-[#F4FBF8] placeholder:text-[#9FC7B8] focus:outline-none"
          />

          {/* Compact Inline Language Toggle Chip (বাং / EN) */}
          <button
            type="button"
            onClick={toggleLang}
            title={t('ইংরেজিতে পরিবর্তন করুন', 'Switch to Bangla')}
            className="hidden sm:inline-flex items-center justify-center px-2.5 py-1.5 rounded-xl border border-[#C69C4B]/55 hover:border-[#E5C784] text-xs font-semibold text-[#F4E6C1] bg-white/10 hover:bg-white/16 transition-colors shrink-0 cursor-pointer"
          >
            {lang === 'bn' ? 'বাং' : 'EN'}
          </button>

          {/* Voice Search Microphone Button */}
          <button
            type="button"
            onClick={handleVoiceSearch}
            aria-label={t('ভয়েস সার্চ', 'Voice search')}
            title={t('ভয়েস সার্চ', 'Voice search')}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
              listening
                ? 'bg-[#D92338] text-white ring-4 ring-[#D92338]/35 animate-pulse'
                : 'bg-white/12 hover:bg-white/20 text-[#E8F6F0] hover:text-white border border-white/15'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Submit Arrow Circle Button */}
          <button
            type="submit"
            aria-label={t('খুঁজুন', 'Search')}
            title={t('খুঁজুন', 'Search')}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-[#008260] to-[#00573F] hover:from-[#009971] hover:to-[#006A4E] text-white border border-[#E5C784]/45 flex items-center justify-center shadow-md shrink-0 transition-all cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Six-Season Bangladesh + Continuous Winter Snow Frosted Overlay */}
        <FrostedIceOverlay
          phase={frostPhase}
          season={activeSeason}
          isStormNow={liveWeather.isStormNow}
          shatterOrigin={shatterOrigin}
          shatterKey={shatterKey}
          hoverPoint={hoverPoint}
        />
      </form>
    </div>
  );
}
