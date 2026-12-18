import { useMemo, useRef, useState } from 'react';
import { ArrowUp, BadgeCheck, Mic, MicOff, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';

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
    bn: 'কন্টেন্ট রাইটার ও ব্র্যান্ড কপিরাইটার',
    en: 'Content Writer & Brand Copywriter',
    query: 'Writing',
  },
];

const JOB_SUGGESTIONS: SuggestionItem[] = [
  {
    id: 'job-react',
    bn: 'রিয়েক্ট ও টাইপস্ক্রিপ্ট ওয়েব অ্যাপ (৳২,২০০/ঘণ্টা)',
    en: 'React & TypeScript Web App',
    query: 'React',
  },
  {
    id: 'job-ui',
    bn: 'ক্লিনিক পোর্টাল ও অ্যাপ ইউআই ডিজাইন',
    en: 'Clinic Portal & App UI Design',
    query: 'Design',
  },
  {
    id: 'job-fixed-500',
    bn: 'ফিক্সড প্রজেক্ট (৳৫০০ থেকে শুরু)',
    en: 'Fixed Projects (From ৳500)',
    query: '',
  },
  {
    id: 'job-seo',
    bn: 'বিটুবি এসইও ও কনটেন্ট স্ট্র্যাটেজি',
    en: 'B2B SEO & Content Strategy',
    query: 'SEO',
  },
  {
    id: 'job-data',
    bn: 'পাইথন ডেটা অ্যানালিটিক্স ও ড্যাশবোর্ড',
    en: 'Python Data Analytics & Dashboard',
    query: 'Data',
  },
  {
    id: 'job-mobile',
    bn: 'অ্যান্ড্রয়েড ও ফ্লাটার অ্যাপ প্রজেক্ট',
    en: 'Android & Flutter App Project',
    query: 'Mobile',
  },
];

interface RoyalSmartSearchBarProps {
  mode: 'jobs' | 'talent';
  onSearch: (mode: 'jobs' | 'talent', query: string) => void;
  avatarUrl?: string;
}

export function RoyalSmartSearchBar({
  mode,
  onSearch,
  avatarUrl,
}: RoyalSmartSearchBarProps) {
  const { lang, toggleLang, t } = useLanguage();
  const { user, myFreelancerProfile, pushToast } = useMarketplace();

  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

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
    setQuery(item.query || displayLabel);
    onSearch(mode, item.query);
  };

  const handleVoiceSearch = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      pushToast(
        'info',
        t(
          'এই ব্রাউজারে ভয়েস সার্চ সমর্থিত নয় — অনুগ্রহ করে টাইপ করে খুঁজুন।',
          'Voice search is not supported in this browser — please type to search.'
        )
      );
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor() as {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onstart: () => void;
        onend: () => void;
        onerror: () => void;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        start: () => void;
        stop: () => void;
      };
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

  const badgeAvatar =
    (user ? myFreelancerProfile?.avatarUrl || user.photoURL : undefined) ||
    avatarUrl ||
    './assets/freelancers/fl_2.jpg';

  return (
    <div className="w-full max-w-3xl mx-auto md:mx-0 space-y-2.5 text-left">
      {/* 1. Floating Suggested Chips Pill (DownWorksUp Marketplace Suggestions) */}
      {showSuggestions && (
        <div className="royal-search-pill-surface relative bg-white/98 backdrop-blur-md border border-[#DFD8C4] rounded-full px-3 sm:px-4 py-1.5 shadow-[0_10px_28px_-10px_rgba(0,30,22,0.4)] flex items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 shrink-0 pr-2.5 border-r border-[#DFD8C4]">
            <Sparkles className="w-4 h-4 text-[#C69C4B] shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-[#004432] whitespace-nowrap">
              {t('সাজেস্ট', 'Suggested')}
            </span>
          </div>

          <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            {filteredSuggestions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleChipClick(item)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F8F6EF] hover:bg-[#E8F4EF] border border-[#E3DCC9] hover:border-[#006A4E] text-xs sm:text-sm text-[#0A0C0B] whitespace-nowrap shrink-0 transition-all cursor-pointer"
              >
                <BadgeCheck className="w-4 h-4 text-[#006A4E] shrink-0" />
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

      {/* 2. Signature Royal Gradient-Bordered Smart Search Capsule */}
      <form
        onSubmit={handleSubmit}
        className="p-[2.5px] rounded-full bg-gradient-to-r from-[#006A4E] via-[#C69C4B] to-[#D92338] shadow-[0_18px_40px_-14px_rgba(0,25,18,0.65)]"
      >
        <div className="royal-search-pill-surface rounded-full bg-white flex items-center gap-2 sm:gap-2.5 pl-2 pr-2 py-1.5">
          {/* Circular Freelancer/User Medallion */}
          <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-[#C69C4B]/75 bg-[#003124] shrink-0">
            <img
              src={badgeAvatar}
              alt="DownWorksUp"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>

          {/* Search Text Input */}
          <input
            type="text"
            value={query}
            onFocus={() => setShowSuggestions(true)}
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
            className="flex-1 min-w-0 bg-transparent px-1.5 py-2 text-sm sm:text-base text-[#0A0C0B] placeholder:text-[#5B6560] focus:outline-none"
          />

          {/* Compact Inline Language Toggle Chip (বাং / EN) */}
          <button
            type="button"
            onClick={toggleLang}
            title={t('ইংরেজিতে পরিবর্তন করুন', 'Switch to Bangla')}
            className="hidden xs:inline-flex sm:inline-flex items-center justify-center px-2.5 py-1.5 rounded-xl border border-[#DFD8C4] hover:border-[#006A4E] text-xs font-semibold text-[#004432] bg-[#FAF9F4] hover:bg-[#E8F4EF] transition-colors shrink-0 cursor-pointer"
          >
            {lang === 'bn' ? 'বাং' : 'EN'}
          </button>

          {/* Voice Search Microphone Button */}
          <button
            type="button"
            onClick={handleVoiceSearch}
            aria-label={t('ভয়েস সার্চ', 'Voice search')}
            title={t('ভয়েস সার্চ', 'Voice search')}
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
              listening
                ? 'bg-[#D92338] text-white ring-4 ring-[#D92338]/30 animate-pulse'
                : 'bg-[#F2F4F2] hover:bg-[#E8F4EF] text-[#1E2421] hover:text-[#004432]'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Submit Arrow Circle Button */}
          <button
            type="submit"
            aria-label={t('খুঁজুন', 'Search')}
            title={t('খুঁজুন', 'Search')}
            className="w-10 h-10 rounded-full bg-gradient-to-br from-[#006A4E] to-[#003E2E] hover:from-[#007D5C] hover:to-[#004E3A] text-white flex items-center justify-center shadow-md shrink-0 transition-all cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
