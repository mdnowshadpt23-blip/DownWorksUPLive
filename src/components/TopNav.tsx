import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Briefcase,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Clock,
  Cloud,
  CloudRain,
  Compass,
  Copy,
  Download,
  FileText,
  Flower2,
  Heart,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  MessageSquare,
  Moon,
  Phone,
  Radio,
  Search,
  Send,
  Settings,
  Shield,
  Smartphone,
  Snowflake,
  Sun,
  User as UserIcon,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ImageWithFallback } from './ImageWithFallback';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  BANGLADESH_SEASONS,
  SIX_SEASON_ORDER,
  useBangladeshWeather,
  type BangladeshSeason,
} from '../hooks/useBangladeshWeather';
import {
  buildLivePlatformPresence,
  formatAccountLiveDate,
  formatOnlineForDuration,
  formatRelativeDuration,
  toLocalDigits,
  usePresenceMinuteTick,
} from '../data/presenceTracker';
import { VerificationBadge, VerifiedBlueTick } from './VerificationBadge';
import type { AppRoute } from '../types/marketplace';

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

function getBangladeshDateTime(
  now: Date,
  lang: 'bn' | 'en'
): { dateText: string; timeText: string } {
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
      dateText: `${toLocalDigits(day, 'bn')} ${BN_SHORT_MONTHS[monthIdx]}, ${toLocalDigits(year, 'bn')}`,
      timeText: `${toLocalDigits(rawTime, 'bn')} ${period}`,
    };
  }
  return {
    dateText: `${pad2(day)} ${EN_SHORT_MONTHS[monthIdx]}, ${year}`,
    timeText: `${rawTime} ${period}`,
  };
}

interface TopNavProps {
  currentRoute: AppRoute;
  currentSubId?: string;
  onNavigate: (route: AppRoute, id?: string) => void;
  onSearchRedirect: (mode: 'jobs' | 'talent', query: string) => void;
}

export function TopNav({
  currentRoute,
  currentSubId,
  onNavigate,
  onSearchRedirect,
}: TopNavProps) {
  const {
    user,
    account,
    activeRole,
    isAdmin,
    platformSettings,
    allFreelancers,
    allJobs,
    myFreelancerProfile,
    myKycVerification,
    savedJobIds,
    mySubmittedProposals,
    receivedInvitations,
    unreadMessagesCount,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    pushToast,
    signOut,
  } = useMarketplace();
  const { lang, setLang, t, formatNumber } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const { isInstalled, isIOS, install } = usePWAInstall();
  const presenceTick = usePresenceMinuteTick();
  const liveWeather = useBangladeshWeather();
  const [overrideSeason, setOverrideSeason] = useState<BangladeshSeason | null>(null);
  const [nowDate, setNowDate] = useState(() => new Date());
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [copiedContactNum, setCopiedContactNum] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [findWorkOpen, setFindWorkOpen] = useState(false);
  const [myJobsOpen, setMyJobsOpen] = useState(false);
  const [presenceOpen, setPresenceOpen] = useState(false);
  const [presenceTab, setPresenceTab] = useState<'freelancers' | 'clients'>('freelancers');
  const [presenceOnlineOnly, setPresenceOnlineOnly] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const bdClock = useMemo(() => getBangladeshDateTime(nowDate, lang), [nowDate, lang]);
  const activeSeason: BangladeshSeason = overrideSeason ?? liveWeather.season;
  const SEASON_CYCLE: (BangladeshSeason | null)[] = [null, ...SIX_SEASON_ORDER];
  const cycleSeasonPreview = () => {
    const idx = SEASON_CYCLE.indexOf(overrideSeason);
    const next = SEASON_CYCLE[(idx + 1) % SEASON_CYCLE.length];
    setOverrideSeason(next);
    window.dispatchEvent(new CustomEvent<BangladeshSeason | null>('dws-season-override', { detail: next }));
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

  const handleInstallClick = async () => {
    const outcome = await install();
    if (outcome === 'manual') {
      setShowInstallModal(true);
    }
  };
  const [reportsOpen, setReportsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState('');
  const [guestSearchMode, setGuestSearchMode] = useState<'jobs' | 'talent'>('jobs');

  const dropdownRef = useRef<HTMLDivElement>(null);
  const findWorkRef = useRef<HTMLDivElement>(null);
  const myJobsRef = useRef<HTMLDivElement>(null);
  const reportsRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const presenceRef = useRef<HTMLDivElement>(null);

  const livePresence = useMemo(
    () => buildLivePlatformPresence(allFreelancers, allJobs, user?.uid, activeRole, presenceTick),
    [allFreelancers, allJobs, user?.uid, activeRole, presenceTick]
  );

  const isFreelancerAccount = Boolean(user && activeRole === 'freelancer');
  const isClientAccount = Boolean(user && activeRole === 'client');
  const effectiveSearchMode: 'jobs' | 'talent' = isClientAccount
    ? 'talent'
    : isFreelancerAccount
      ? 'jobs'
      : guestSearchMode;

  const activeProposalsBadge =
    mySubmittedProposals.filter((p) => p.status === 'submitted' || p.status === 'shortlisted')
      .length + receivedInvitations.filter((i) => i.status === 'pending').length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (findWorkRef.current && !findWorkRef.current.contains(target)) {
        setFindWorkOpen(false);
      }
      if (myJobsRef.current && !myJobsRef.current.contains(target)) {
        setMyJobsOpen(false);
      }
      if (reportsRef.current && !reportsRef.current.contains(target)) {
        setReportsOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (presenceRef.current && !presenceRef.current.contains(target)) {
        setPresenceOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const displayName = account?.displayName || user?.displayName || t('অ্যাকাউন্ট', 'Account');
  const avatarSrc = user
    ? myFreelancerProfile?.avatarUrl || user.photoURL || ''
    : '';

  const handleHeaderSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFindWorkOpen(false);
    setMyJobsOpen(false);
    setReportsOpen(false);
    setMenuOpen(false);
    setNotifOpen(false);
    setMobileOpen(false);
    onSearchRedirect(effectiveSearchMode, headerQuery.trim());
  };

  const isFindWorkActive = currentRoute === 'find-work' || currentRoute === 'job-detail';
  const isMyJobsActive =
    currentRoute === 'freelancer-dashboard' &&
    (!currentSubId ||
      currentSubId === 'jobs' ||
      currentSubId === 'contracts' ||
      currentSubId === 'work-diary' ||
      currentSubId === 'time-tracker');
  const isReportsActive =
    (currentRoute === 'freelancer-dashboard' &&
      (currentSubId === 'reports' ||
        currentSubId === 'weekly-summary' ||
        currentSubId === 'stats')) ||
    (isFreelancerAccount && currentRoute === 'billing');

  return (
    <header className="sticky top-0 z-40 w-full max-w-full bg-white dark:bg-[#09140E] text-[#0A0C0B] dark:text-white border-b border-slate-200 dark:border-[#1B3A26] shadow-[0_6px_22px_-14px_rgba(10,12,11,0.18)]">
      <div className="max-w-[1440px] w-full mx-auto px-2.5 sm:px-5 lg:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-3 lg:gap-4">
        {/* Left Cluster: Brand Wordmark + Generous Responsive Header Search */}
        <div className="flex items-center gap-2.5 sm:gap-3 lg:gap-4 flex-1 md:flex-initial xl:flex-1 min-w-0 max-w-[600px] sm:mr-1 lg:mr-2">
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              setMobileOpen(false);
              setFindWorkOpen(false);
            }}
            aria-label="DownWorksUp Home"
            className="inline-flex items-center py-0.5 hover:opacity-95 transition-opacity shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EF0000]"
          >
            <img
              src={
                isDark
                  ? './assets/aistudio/Night_Mode_Logo_Down_Works_UP_105a0cd6.png'
                  : './assets/aistudio/Day_Mode_Logo_Down_Works_UP_e2a21a98.png'
              }
              alt="DownWorksUp — Work · Talent · Growth"
              className="h-8 sm:h-10 w-auto object-contain select-none"
            />
          </button>

          {/* Generous Responsive Header Search Bar */}
          <form
            onSubmit={handleHeaderSearchSubmit}
            className="hidden md:flex lg:hidden xl:flex items-center flex-1 md:w-72 xl:min-w-[260px] xl:max-w-[380px] 2xl:max-w-[440px] h-10 rounded-full bg-slate-50 hover:bg-slate-100 focus-within:bg-white dark:bg-white/10 dark:hover:bg-white/15 dark:focus-within:bg-white/18 border border-slate-200 focus-within:border-[#84CC16] dark:border-white/20 dark:focus-within:border-[#97EA3B]/70 px-3.5 gap-2.5 transition-colors overflow-hidden"
          >
            <button
              type="submit"
              aria-label={t('খুঁজুন', 'Search')}
              className="text-[#14532D] hover:text-[#0A0C0B] dark:text-[#97EA3B] dark:hover:text-white shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            {!user ? (
              <select
                value={guestSearchMode}
                onChange={(e) => setGuestSearchMode(e.target.value as 'jobs' | 'talent')}
                aria-label={t('সার্চ ধরন', 'Search type')}
                className="bg-transparent text-xs font-semibold text-[#14532D] dark:text-[#97EA3B] focus:outline-none cursor-pointer pr-1.5 border-r border-slate-300 dark:border-white/20 shrink-0"
              >
                <option value="jobs" className="text-[#0A0C0B]">
                  {t('কাজ', 'Jobs')}
                </option>
                <option value="talent" className="text-[#0A0C0B]">
                  {t('ট্যালেন্ট', 'Talent')}
                </option>
              </select>
            ) : null}
            <input
              type="text"
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
              placeholder={
                effectiveSearchMode === 'talent'
                  ? t('ট্যালেন্ট খুঁজুন...', 'Search talent...')
                  : t('কাজ খুঁজুন...', 'Search jobs...')
              }
              className="flex-1 min-w-0 w-full bg-transparent text-[13px] text-[#0A0C0B] placeholder:text-slate-500 dark:text-white dark:placeholder:text-[#B9CFC2] focus:outline-none truncate"
            />
            {headerQuery && (
              <button
                type="button"
                onClick={() => setHeaderQuery('')}
                aria-label="Clear search"
                className="text-slate-400 hover:text-[#0A0C0B] dark:text-[#B9CFC2] dark:hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
        </div>

        {/* Center/Right Navigation Links — Strictly Role-Isolated + Upwork Find Work Dropdown */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-sm font-medium shrink-0"
        >
          {/* Find Work Dropdown (Freelancers & Guests — strictly hidden from Client accounts) */}
          {!isClientAccount && (
            <div className="relative" ref={findWorkRef}>
              <button
                type="button"
                onClick={() => {
                  setFindWorkOpen((prev) => !prev);
                  setMyJobsOpen(false);
                  setReportsOpen(false);
                  setMenuOpen(false);
                  setNotifOpen(false);
                }}
                aria-expanded={findWorkOpen}
                className={`inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                  isFindWorkActive
                    ? 'text-[#14532D] dark:text-[#97EA3B] font-bold border-[#EF0000]'
                    : 'text-[#0A0C0B] dark:text-[#D8EAD9] border-transparent hover:text-[#14532D] dark:hover:text-[#97EA3B] hover:border-[#84CC16]'
                }`}
              >
                <span>{t('কাজ খুঁজুন', 'Find Work')}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    findWorkOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {findWorkOpen && (
                <div className="absolute left-0 mt-2.5 w-56 bg-white text-[#0A0C0B] border border-[#D8DFDA] rounded-md shadow-xl py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setFindWorkOpen(false);
                      onNavigate('find-work');
                    }}
                    className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                      currentRoute === 'find-work' && (!currentSubId || currentSubId === 'feed')
                        ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                        : 'text-[#0A0C0B]'
                    }`}
                  >
                    <span>{t('কাজ খুঁজুন (আমার ফিড)', 'Find Work')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFindWorkOpen(false);
                      onNavigate('find-work', 'search');
                    }}
                    className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                      currentRoute === 'find-work' && currentSubId === 'search'
                        ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                        : 'text-[#0A0C0B]'
                    }`}
                  >
                    <span>{t('কাজ সার্চ করুন', 'Search Jobs')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFindWorkOpen(false);
                      onNavigate('find-work', 'saved');
                    }}
                    className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                      currentRoute === 'find-work' && currentSubId === 'saved'
                        ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                        : 'text-[#0A0C0B]'
                    }`}
                  >
                    <span>{t('সেভ করা কাজ', 'Saved Jobs')}</span>
                    {savedJobIds.length > 0 && (
                      <span className="font-mono text-xs text-[#006A4E] font-semibold tabular-nums">
                        {savedJobIds.length}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFindWorkOpen(false);
                      onNavigate('find-work', 'proposals');
                    }}
                    className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                      currentRoute === 'find-work' && currentSubId === 'proposals'
                        ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                        : 'text-[#0A0C0B]'
                    }`}
                  >
                    <span>{t('প্রপোজালসমূহ', 'Proposals')}</span>
                    {activeProposalsBadge > 0 && (
                      <span className="font-mono text-xs text-[#006A4E] font-semibold tabular-nums">
                        {activeProposalsBadge}
                      </span>
                    )}
                  </button>

                  {isFreelancerAccount && (
                    <>
                      <div className="my-1 border-t border-[#E8EEEA]" />
                      <button
                        type="button"
                        onClick={() => {
                          setFindWorkOpen(false);
                          if (myFreelancerProfile) {
                            onNavigate('freelancer-profile', myFreelancerProfile.id);
                          } else {
                            onNavigate('onboarding');
                          }
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] transition-colors cursor-pointer"
                      >
                        {t('আমার প্রোফাইল', 'Profile')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFindWorkOpen(false);
                          onNavigate('freelancer-dashboard', 'stats');
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] transition-colors cursor-pointer"
                      >
                        {t('আমার স্ট্যাটাস (My Stats)', 'My Stats')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFindWorkOpen(false);
                          onNavigate('freelancer-dashboard', 'contracts');
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] transition-colors cursor-pointer"
                      >
                        {t('সব কন্ট্রাক্ট', 'All Contracts')}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Universal Top-Level Freelancers Discovery Tab (Visible to Guests, Clients & Freelancers) */}
          <button
            type="button"
            onClick={() => {
              setFindWorkOpen(false);
              setMyJobsOpen(false);
              setReportsOpen(false);
              setPresenceOpen(false);
              onNavigate('search-talent');
            }}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
              currentRoute === 'search-talent' || currentRoute === 'freelancer-profile'
                ? 'text-[#14532D] dark:text-[#97EA3B] font-bold border-[#EF0000]'
                : 'text-[#0A0C0B] dark:text-[#D8EAD9] border-transparent hover:text-[#14532D] dark:hover:text-[#97EA3B] hover:border-[#84CC16]'
            }`}
          >
            {t('ফ্রিল্যান্সার', 'Freelancers')}
          </button>

          {/* Freelancer-only nav dropdowns: My Jobs + Reports (matching Upwork header, zero Client links) */}
          {isFreelancerAccount && (
            <>
              <div className="relative" ref={myJobsRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMyJobsOpen((prev) => !prev);
                    setFindWorkOpen(false);
                    setReportsOpen(false);
                    setMenuOpen(false);
                    setNotifOpen(false);
                  }}
                  aria-expanded={myJobsOpen}
                  className={`inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                    isMyJobsActive
                      ? 'text-[#14532D] dark:text-[#97EA3B] font-bold border-[#EF0000]'
                      : 'text-[#0A0C0B] dark:text-[#D8EAD9] border-transparent hover:text-[#14532D] dark:hover:text-[#97EA3B] hover:border-[#84CC16]'
                  }`}
                >
                  <span>{t('আমার কাজ', 'My Jobs')}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      myJobsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {myJobsOpen && (
                  <div className="absolute left-0 mt-2.5 w-60 bg-white text-[#0A0C0B] border border-[#D8DFDA] rounded-md shadow-xl py-1.5 z-50">
                    <button
                      type="button"
                      onClick={() => {
                        setMyJobsOpen(false);
                        onNavigate('freelancer-dashboard');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                        currentRoute === 'freelancer-dashboard' &&
                        (!currentSubId || currentSubId === 'jobs')
                          ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                          : 'text-[#0A0C0B]'
                      }`}
                    >
                      {t('আমার কাজ (My Jobs)', 'My Jobs')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMyJobsOpen(false);
                        onNavigate('freelancer-dashboard', 'contracts');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                        currentRoute === 'freelancer-dashboard' && currentSubId === 'contracts'
                          ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                          : 'text-[#0A0C0B]'
                      }`}
                    >
                      {t('সব কন্ট্রাক্ট', 'All Contracts')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMyJobsOpen(false);
                        onNavigate('freelancer-dashboard', 'work-diary');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                        currentRoute === 'freelancer-dashboard' && currentSubId === 'work-diary'
                          ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                          : 'text-[#0A0C0B]'
                      }`}
                    >
                      {t('ওয়ার্ক ডায়েরি', 'Work Diary')}
                    </button>
                    <div className="my-1 border-t border-[#E8EEEA]" />
                    <button
                      type="button"
                      onClick={() => {
                        setMyJobsOpen(false);
                        onNavigate('freelancer-dashboard', 'time-tracker');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                        currentRoute === 'freelancer-dashboard' && currentSubId === 'time-tracker'
                          ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                          : 'text-[#0A0C0B]'
                      }`}
                    >
                      <span>{t('টাইম ট্র্যাকার (Windows)', 'Time Tracker (Windows)')}</span>
                      <span className="font-mono text-[10px] font-bold text-[#006A4E]">Win11</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="relative" ref={reportsRef}>
                <button
                  type="button"
                  onClick={() => {
                    setReportsOpen((prev) => !prev);
                    setFindWorkOpen(false);
                    setMyJobsOpen(false);
                    setMenuOpen(false);
                    setNotifOpen(false);
                  }}
                  aria-expanded={reportsOpen}
                  className={`inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                    isReportsActive
                      ? 'text-[#14532D] dark:text-[#97EA3B] font-bold border-[#EF0000]'
                      : 'text-[#0A0C0B] dark:text-[#D8EAD9] border-transparent hover:text-[#14532D] dark:hover:text-[#97EA3B] hover:border-[#84CC16]'
                  }`}
                >
                  <span>{t('রিপোর্ট', 'Reports')}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      reportsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {reportsOpen && (
                  <div className="absolute left-0 mt-2.5 w-60 bg-white text-[#0A0C0B] border border-[#D8DFDA] rounded-md shadow-xl py-1.5 z-50">
                    <button
                      type="button"
                      onClick={() => {
                        setReportsOpen(false);
                        onNavigate('freelancer-dashboard', 'reports');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                        currentRoute === 'freelancer-dashboard' && currentSubId === 'reports'
                          ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                          : 'text-[#0A0C0B]'
                      }`}
                    >
                      {t('ওভারভিউ (Overview)', 'Overview')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReportsOpen(false);
                        onNavigate('freelancer-dashboard', 'weekly-summary');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                        currentRoute === 'freelancer-dashboard' && currentSubId === 'weekly-summary'
                          ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                          : 'text-[#0A0C0B]'
                      }`}
                    >
                      {t('সাপ্তাহিক সামারি ও টাইমশিট', 'Weekly Summary & Timesheet')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReportsOpen(false);
                        onNavigate('billing');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                        currentRoute === 'billing'
                          ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                          : 'text-[#0A0C0B]'
                      }`}
                    >
                      {t('বিলিং ও আয় (Billings & Earnings)', 'Billings & Earnings')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReportsOpen(false);
                        onNavigate('freelancer-dashboard', 'stats');
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm hover:bg-[#E8F4EF] transition-colors cursor-pointer ${
                        currentRoute === 'freelancer-dashboard' && currentSubId === 'stats'
                          ? 'font-bold text-[#006A4E] bg-[#F3F8F5]'
                          : 'text-[#0A0C0B]'
                      }`}
                    >
                      {t('আমার স্ট্যাটাস (My Stats)', 'My Stats')}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Client-only nav links (Freelancers tab is already shown universally above) */}
          {isClientAccount && (
            <button
              type="button"
              onClick={() => onNavigate('client-dashboard')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                currentRoute === 'client-dashboard'
                  ? 'text-[#14532D] dark:text-[#97EA3B] font-bold border-[#EF0000]'
                  : 'text-[#0A0C0B] dark:text-[#D8EAD9] border-transparent hover:text-[#14532D] dark:hover:text-[#97EA3B] hover:border-[#84CC16]'
              }`}
            >
              {t('ক্লায়েন্ট হাব', 'Client Hub')}
            </button>
          )}

          {/* Billing for Guests & Clients */}
          {!isFreelancerAccount && (
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                currentRoute === 'billing'
                  ? 'text-[#14532D] dark:text-[#97EA3B] font-bold border-[#EF0000]'
                  : 'text-[#0A0C0B] dark:text-[#D8EAD9] border-transparent hover:text-[#14532D] dark:hover:text-[#97EA3B] hover:border-[#84CC16]'
              }`}
            >
              {t('বিলিং', 'Billing')}
            </button>
          )}

          {/* Messages with Upwork Rectangular Speech-Bubble Count + Chat Tail */}
          {user && (
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setMenuOpen(false);
                setFindWorkOpen(false);
                onNavigate('messages');
              }}
              className={`inline-flex items-center gap-2 py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                currentRoute === 'messages'
                  ? 'text-[#14532D] dark:text-[#97EA3B] font-bold border-[#EF0000]'
                  : 'text-[#0A0C0B] dark:text-[#D8EAD9] border-transparent hover:text-[#14532D] dark:hover:text-[#97EA3B] hover:border-[#84CC16]'
              }`}
            >
              <span>{t('মেসেজ', 'Messages')}</span>
              {unreadMessagesCount > 0 ? (
                <span
                  aria-label={`${unreadMessagesCount} unread messages`}
                  className="relative inline-flex items-center justify-center min-w-[22px] h-[20px] px-1.5 rounded-[3px] bg-[#EF0000] text-white font-mono text-[11px] font-bold leading-none tabular-nums after:content-[''] after:absolute after:-bottom-[4px] after:left-[5px] after:w-0 after:h-0 after:border-t-[5px] after:border-t-[#EF0000] after:border-r-[5px] after:border-r-transparent"
                >
                  {unreadMessagesCount}
                </span>
              ) : (
                <MessageSquare className="w-4 h-4 text-[#14532D] dark:text-[#97EA3B] shrink-0" />
              )}
            </button>
          )}
        </nav>

        {/* Right Utility Icons: Bell + Invitations + Theme + Language + User Avatar Menu */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0 sm:ml-2">
          {user && (
            <>
              {/* Tablet Messages Bubble (On small mobile, Messages is in the hamburger drawer to keep the header spacious) */}
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setMenuOpen(false);
                  onNavigate('messages');
                }}
                aria-label={t('মেসেজ খুলুন', 'Open Messages')}
                title={t('মেসেজ', 'Messages')}
                className="hidden sm:inline-flex lg:hidden items-center gap-1.5 px-2 py-1.5 rounded-md bg-slate-100 hover:bg-[#ECFCCB] border border-slate-200 text-[#0A0C0B] dark:bg-white/10 dark:hover:bg-white/15 dark:border-white/20 dark:text-[#E8F4EF] cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                {unreadMessagesCount > 0 && (
                  <span className="relative inline-flex items-center justify-center min-w-[20px] h-[18px] px-1 rounded-[3px] bg-[#EF0000] text-white font-mono text-[11px] font-bold leading-none tabular-nums after:content-[''] after:absolute after:-bottom-[4px] after:left-[4px] after:w-0 after:h-0 after:border-t-[4px] after:border-t-[#EF0000] after:border-r-[4px] after:border-r-transparent">
                    {unreadMessagesCount}
                  </span>
                )}
              </button>

              {/* Notification Bell Dropdown */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setMenuOpen(false);
                    setFindWorkOpen(false);
                  }}
                  aria-label={t('নোটিফিকেশন', 'Notifications')}
                  title={t('নোটিফিকেশন', 'Notifications')}
                  aria-expanded={notifOpen}
                  className="relative inline-flex items-center justify-center p-1.5 sm:p-2 rounded-md text-[#0A0C0B] hover:text-[#14532D] hover:bg-[#ECFCCB] dark:text-[#E8F4EF] dark:hover:text-[#97EA3B] dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                >
                  <Bell className="w-4 h-4 shrink-0" />
                  {unreadNotificationsCount > 0 && (
                    <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-[3px] bg-[#D92338] text-white font-mono text-[10px] font-bold leading-none tabular-nums">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="fixed sm:absolute right-3 sm:right-0 top-14 sm:top-auto sm:mt-2 w-[min(22rem,calc(100vw-1.5rem))] sm:w-96 bg-white text-[#0A0C0B] border border-[#D8DFDA] rounded-lg shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#E8EEEA] flex items-center justify-between gap-2">
                      <p className="font-display text-sm font-bold text-[#0A0C0B]">
                        {t('নোটিফিকেশন', 'Notifications')}
                      </p>
                      {unreadNotificationsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void markAllNotificationsRead()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#006A4E] hover:underline cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          {t('সব পঠিত করুন', 'Mark all read')}
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF2EF]">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-[#4A524D]">
                          {t('এখনো কোনো নোটিফিকেশন নেই।', 'You are all caught up.')}
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <button
                            key={notif.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              void markNotificationRead(notif.id);
                              onNavigate(notif.route, notif.targetId || undefined);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-[#F3F8F5] transition-colors cursor-pointer ${
                              notif.isRead ? 'bg-white' : 'bg-[#E8F4EF]/65'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-[#0A0C0B] leading-snug">
                                {notif.title}
                              </p>
                              {!notif.isRead && (
                                <span className="inline-block px-1.5 py-0.5 rounded-[3px] bg-[#D92338] text-white text-[10px] font-bold shrink-0">
                                  {t('নতুন', 'NEW')}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#262B28] mt-1 line-clamp-2 leading-relaxed">
                              {notif.body}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Direct Invitations Paper-Plane Icon */}
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setMenuOpen(false);
                  setFindWorkOpen(false);
                  onNavigate('invitations');
                }}
                aria-label={t('ইনভাইটেশন ও BYO', 'Invitations & Direct Send')}
                title={t('ইনভাইটেশন ও BYO', 'Invitations & BYO')}
                className={`hidden xl:inline-flex items-center justify-center p-2 rounded-md transition-colors shrink-0 cursor-pointer ${
                  currentRoute === 'invitations'
                    ? 'bg-[#ECFCCB] text-[#14532D] dark:bg-white/15 dark:text-[#97EA3B]'
                    : 'text-[#0A0C0B] hover:text-[#14532D] hover:bg-[#ECFCCB] dark:text-[#E8F4EF] dark:hover:text-[#97EA3B] dark:hover:bg-white/10'
                }`}
              >
                <Send className="w-4 h-4 shrink-0" />
              </button>
            </>
          )}

          {/* Install App Dark Green + Lime Green Pill */}
          {!isInstalled && (
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              title={t('অ্যাপ ইনস্টল করুন', 'Install App')}
              className="hidden xl:inline-flex items-center gap-1.5 px-2 2xl:pl-1.5 2xl:pr-3 py-1 rounded-full bg-[#14532D] hover:bg-[#0F3F22] border border-[#84CC16]/60 text-white text-xs font-semibold shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-white/12 border border-[#97EA3B]/40 flex items-center justify-center shrink-0">
                <Smartphone className="w-3.5 h-3.5 text-[#97EA3B]" />
              </span>
              <Download className="w-3.5 h-3.5 text-[#97EA3B] shrink-0" />
              <span className="hidden 2xl:inline">{t('Install App', 'Install App')}</span>
            </button>
          )}

          {/* Client-Only Contact Us Pill (Strictly Hidden from Freelancers & Guests) */}
          {isClientAccount && (
            <button
              type="button"
              onClick={() => setShowContactModal(true)}
              title={t('যেকোনো সমস্যায় আমাদের সাথে যোগাযোগ করুন', 'Contact us for any support')}
              className="inline-flex items-center gap-1.5 pl-1 pr-2.5 sm:pr-3 py-1 rounded-full bg-[#14532D] hover:bg-[#0F3F22] border border-[#84CC16]/65 text-white text-xs font-semibold shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-6 h-6 rounded-full bg-white/12 border border-[#97EA3B]/45 flex items-center justify-center shrink-0">
                <Phone className="w-3.5 h-3.5 text-[#97EA3B]" />
              </span>
              <span className="hidden sm:inline">{t('কন্টাক্ট আস', 'Contact Us')}</span>
            </button>
          )}

          {!user ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Crisp Black & Lime Green Login Capsule */}
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="hidden sm:inline-flex items-center gap-2 pl-1 pr-3.5 py-1 rounded-full bg-[#0A0C0B] hover:bg-[#14532D] dark:bg-[#14532D] dark:hover:bg-[#166534] border border-[#14532D] dark:border-[#84CC16]/60 text-white text-xs font-semibold shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-[#14532D] dark:bg-black/30 border border-[#97EA3B]/50 flex items-center justify-center shrink-0">
                  <LogIn className="w-3.5 h-3.5 text-[#97EA3B]" />
                </span>
                <span>{t('লগইন', 'Log In')}</span>
              </button>

              {/* Crisp Brand Red Registration Capsule */}
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="inline-flex items-center gap-1 sm:gap-2 px-2.5 sm:pl-3.5 sm:pr-1 py-1 rounded-full bg-[#EF0000] hover:bg-[#CC0000] border border-[#FF6B6B]/40 text-white text-xs font-semibold shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t('রেজিস্ট্রেশন', 'Sign Up')}</span>
                <span className="hidden sm:flex w-6 h-6 rounded-full bg-white text-[#EF0000] items-center justify-center shadow-sm shrink-0">
                  <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
              </button>
            </div>
          ) : null}

          {/* Royal Day / Night (দিন / রাত) Capsule Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? t('দিনের মোডে যান', 'Switch to light mode') : t('রাতের মোডে যান', 'Switch to night mode')}
            title={isDark ? t('দিন মোড', 'Day Mode') : t('রাত মোড', 'Night Mode')}
            className={`inline-flex items-center gap-1.5 p-0.5 2xl:pl-2.5 2xl:pr-1 rounded-full border text-xs font-semibold shadow-[0_6px_14px_-6px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.18)] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              isDark
                ? 'bg-gradient-to-r from-[#F7F3E6] to-[#E9DFC3] border-[#C69C4B] text-[#003124]'
                : 'bg-gradient-to-r from-[#071510] to-[#112A21] border-[#C69C4B]/50 text-white'
            }`}
          >
            <span className="hidden 2xl:inline">{isDark ? t('দিন', 'Day') : t('রাত', 'Night')}</span>
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                isDark
                  ? 'bg-[#004432] text-[#E5C784]'
                  : 'bg-white/12 border border-white/15 text-[#E5C784]'
              }`}
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </span>
          </button>

          {/* Compact Single-Tap Language Toggle on Mobile (<640px) to Prevent Header Overflow */}
          <button
            type="button"
            onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
            aria-label={t('ভাষা পরিবর্তন করুন', 'Switch language')}
            className="sm:hidden inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#F7F5EE] dark:bg-[#0D261D] border border-[#C69C4B]/70 dark:border-[#E5C784]/65 text-[#003124] dark:text-[#F5EFE0] text-[10px] font-semibold shadow-inner shrink-0 cursor-pointer"
          >
            {lang === 'bn' ? (
              <>
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 rounded-full shrink-0" aria-hidden="true">
                  <circle cx="12" cy="12" r="12" fill="#006A4E" />
                  <circle cx="11" cy="12" r="5" fill="#D92338" />
                </svg>
                <span className="text-[9.5px] leading-none tracking-tight">En</span>
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 rounded-full shrink-0" aria-hidden="true">
                  <clipPath id="ukFlagClipMob">
                    <circle cx="12" cy="12" r="12" />
                  </clipPath>
                  <g clipPath="url(#ukFlagClipMob)">
                    <rect width="24" height="24" fill="#012169" />
                    <path d="M0 0 L24 24 M24 0 L0 24" stroke="#FFF" strokeWidth="4.5" />
                    <path d="M0 0 L24 24 M24 0 L0 24" stroke="#C8102E" strokeWidth="2.2" />
                    <path d="M12 0 V24 M0 12 H24" stroke="#FFF" strokeWidth="6.5" />
                    <path d="M12 0 V24 M0 12 H24" stroke="#C8102E" strokeWidth="3.5" />
                  </g>
                </svg>
                <span className="text-[10.5px] leading-none">বাং</span>
              </>
            )}
          </button>

          {/* Dual-Flag Language Capsule Switcher (বাংলা / En) on Tablet & Desktop (>=640px) */}
          <div
            role="group"
            aria-label={t('ভাষা পরিবর্তন', 'Language selector')}
            className="hidden sm:inline-flex items-center p-0.5 rounded-full bg-[#F7F5EE] dark:bg-[#0B2119] border border-[#C69C4B]/60 dark:border-[#E5C784]/55 shadow-inner shrink-0"
          >
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={`inline-flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                lang === 'bn'
                  ? 'bg-gradient-to-r from-[#006A4E] to-[#008260] text-white shadow-sm'
                  : 'text-[#003124] hover:text-[#002017] dark:text-[#E8F3EE] dark:hover:text-white'
              }`}
            >
              {/* Circular Bangladesh Flag */}
              <svg viewBox="0 0 24 24" className="w-4 h-4 rounded-full shrink-0 border border-white/40" aria-hidden="true">
                <circle cx="12" cy="12" r="12" fill="#006A4E" />
                <circle cx="11" cy="12" r="5" fill="#D92338" />
              </svg>
              <span className="hidden md:inline leading-none">বাংলা</span>
              {lang === 'bn' && <Check className="w-3 h-3 hidden md:inline shrink-0" />}
            </button>

            <button
              type="button"
              onClick={() => setLang('en')}
              className={`inline-flex items-center gap-1 pl-1 pr-1.5 py-0.5 rounded-full text-[10px] font-semibold transition-all cursor-pointer ${
                lang === 'en'
                  ? 'bg-gradient-to-r from-[#006A4E] to-[#008260] text-white shadow-sm'
                  : 'text-[#003124] hover:text-[#002017] dark:text-[#E8F3EE] dark:hover:text-white'
              }`}
            >
              {/* Circular UK Flag */}
              <svg viewBox="0 0 24 24" className="w-4 h-4 rounded-full shrink-0 border border-black/10" aria-hidden="true">
                <clipPath id="ukFlagClip">
                  <circle cx="12" cy="12" r="12" />
                </clipPath>
                <g clipPath="url(#ukFlagClip)">
                  <rect width="24" height="24" fill="#012169" />
                  <path d="M0 0 L24 24 M24 0 L0 24" stroke="#FFF" strokeWidth="4.5" />
                  <path d="M0 0 L24 24 M24 0 L0 24" stroke="#C8102E" strokeWidth="2.2" />
                  <path d="M12 0 V24 M0 12 H24" stroke="#FFF" strokeWidth="6.5" />
                  <path d="M12 0 V24 M0 12 H24" stroke="#C8102E" strokeWidth="3.5" />
                </g>
              </svg>
              <span className="text-[10px] leading-none tracking-tight">En</span>
              {lang === 'en' && <Check className="w-3 h-3 hidden md:inline shrink-0" />}
            </button>
          </div>

          {user && (
            <div className="flex items-center gap-1.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('super-admin')}
                  title={t('অ্যাডমিন', 'Admin')}
                  className="hidden xl:inline-flex items-center gap-1.5 px-2 2xl:px-2.5 py-1.5 text-xs font-semibold text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden 2xl:inline">{t('অ্যাডমিন', 'Admin')}</span>
                </button>
              )}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen((prev) => !prev);
                    setNotifOpen(false);
                    setFindWorkOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 text-sm font-medium text-[#0A0C0B] bg-slate-100 hover:bg-[#ECFCCB] border border-slate-200 dark:text-white dark:bg-white/10 dark:hover:bg-white/15 dark:border-white/20 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-expanded={menuOpen}
                >
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover object-top border border-slate-300 dark:border-white/30 shrink-0"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-[#14532D] text-[#97EA3B] text-xs font-bold flex items-center justify-center shrink-0">
                      {displayName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden 2xl:inline max-w-[90px] truncate text-xs">
                    {displayName}
                  </span>
                  {myKycVerification?.status === 'verified' && <VerifiedBlueTick size="xs" />}
                  <ChevronDown className="w-3.5 h-3.5 text-[#14532D] dark:text-[#97EA3B] shrink-0" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white text-[#0A0C0B] border border-[#D8DFDA] rounded-lg shadow-xl py-1.5 z-50">
                    <div className="px-4 py-2.5 border-b border-[#E8EEEA]">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold text-[#0A0C0B] truncate">{displayName}</p>
                        {myKycVerification?.status === 'verified' && <VerifiedBlueTick size="xs" />}
                      </div>
                      <p className="text-xs text-[#4A524D] truncate">{user.email}</p>
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <p className="text-[11px] font-semibold text-[#006A4E]">
                          {isFreelancerAccount
                            ? t('ফ্রিল্যান্সার অ্যাকাউন্ট', 'Freelancer Account')
                            : t('ক্লায়েন্ট অ্যাকাউন্ট', 'Client Account')}
                        </p>
                        <VerificationBadge
                          status={myKycVerification?.status || 'unverified'}
                          progress={myKycVerification?.progress || 0}
                          showProgress
                        />
                      </div>
                    </div>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onNavigate('super-admin');
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm font-semibold text-[#D92338] bg-[#FDF0F1] hover:bg-[#FCE2E5] border-b border-[#E8EEEA] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Shield className="w-4 h-4 text-[#D92338]" />
                        {t('সুপার অ্যাডমিন ড্যাশবোর্ড', 'Super Admin Dashboard')}
                      </button>
                    )}

                    {/* Strictly Client-only menu items */}
                    {isClientAccount && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigate('client-dashboard');
                          }}
                          className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Briefcase className="w-4 h-4 text-[#006A4E]" />
                          {t('ক্লায়েন্ট ড্যাশবোর্ড', 'Client Dashboard')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigate('client-info');
                          }}
                          className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Settings className="w-4 h-4 text-[#006A4E]" />
                          {t('ক্লায়েন্ট ও অ্যাকাউন্ট তথ্য', 'Client & Account Info')}
                        </button>
                      </>
                    )}

                    {/* Strictly Freelancer-only menu items */}
                    {isFreelancerAccount && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigate('freelancer-dashboard');
                          }}
                          className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center gap-2.5 cursor-pointer"
                        >
                          <LayoutDashboard className="w-4 h-4 text-[#006A4E]" />
                          {t('ফ্রিল্যান্সার ড্যাশবোর্ড', 'Freelancer Dashboard')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigate('find-work', 'proposals');
                          }}
                          className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center gap-2.5 cursor-pointer"
                        >
                          <FileText className="w-4 h-4 text-[#006A4E]" />
                          {t('আমার প্রপোজালসমূহ', 'My Proposals')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigate('find-work', 'saved');
                          }}
                          className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Heart className="w-4 h-4 text-[#006A4E]" />
                          {t('সেভ করা কাজ', 'Saved Jobs')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onNavigate('onboarding');
                          }}
                          className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center gap-2.5 cursor-pointer"
                        >
                          <Compass className="w-4 h-4 text-[#006A4E]" />
                          {myFreelancerProfile
                            ? t('ফ্রিল্যান্সার প্রোফাইল এডিট', 'Edit Freelancer Profile')
                            : t('ফ্রিল্যান্সার প্রোফাইল তৈরি', 'Create Freelancer Profile')}
                        </button>
                        {myFreelancerProfile && (
                          <button
                            type="button"
                            onClick={() => {
                              setMenuOpen(false);
                              onNavigate('freelancer-profile', myFreelancerProfile.id);
                            }}
                            className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center gap-2.5 cursor-pointer"
                          >
                            <UserIcon className="w-4 h-4 text-[#006A4E]" />
                            {t('পাবলিক প্রোফাইল দেখুন', 'View Public Profile')}
                          </button>
                        )}
                      </>
                    )}

                    {/* Shared Account Links */}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('messages');
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center justify-between gap-2.5 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <MessageSquare className="w-4 h-4 text-[#006A4E]" />
                        {t('মেসেজ', 'Messages')}
                      </span>
                      {unreadMessagesCount > 0 && (
                        <span className="relative inline-flex items-center justify-center min-w-[20px] h-[18px] px-1.5 rounded-[3px] bg-[#D92338] text-white font-mono text-[11px] font-bold tabular-nums">
                          {unreadMessagesCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('invitations');
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Mail className="w-4 h-4 text-[#006A4E]" />
                      {t('ইনভাইটেশন ও BYO', 'Invitations & BYO')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('billing');
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#0A0C0B] hover:bg-[#E8F4EF] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Wallet className="w-4 h-4 text-[#006A4E]" />
                      {t('বিলিং ও পেমেন্ট মাধ্যম', 'Billing & Deposit Methods')}
                    </button>
                    <div className="my-1 border-t border-[#E8EEEA]" />
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#D92338] hover:bg-[#FDF0F1] flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('সাইন আউট', 'Sign Out')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-1.5 sm:p-2 text-[#0A0C0B] hover:bg-[#ECFCCB] dark:text-white dark:hover:bg-white/10 rounded-md shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Unified Under-Header Live Bar: Clean White/Lime Whisper in Day Mode, Obsidian-Forest in Night Mode */}
      <div
        ref={presenceRef}
        className="relative w-full bg-[#F8FBF4] dark:bg-[#060E09] border-t border-slate-100 dark:border-white/10 border-b border-slate-200 dark:border-[#1B3A26] text-[10.5px] sm:text-[11px]"
      >
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-5 lg:px-6 py-1.5 lg:py-1 flex flex-wrap items-center justify-center lg:justify-between gap-x-3 gap-y-1.5 text-center lg:text-left">
          {/* Left: Bangladesh Date + Live AM/PM Clock + Interactive 6-Season Weather */}
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2 sm:gap-x-3 gap-y-1 min-w-0">
            <span className="inline-flex items-center gap-1 text-[#14532D] dark:text-[#97EA3B] font-semibold whitespace-nowrap">
              <Calendar className="w-3 h-3 shrink-0" />
              <span className="tabular-nums">{bdClock.dateText}</span>
            </span>

            <span aria-hidden="true" className="text-slate-300 dark:text-white/20 shrink-0">
              |
            </span>

            <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#0A0C0B] dark:text-white whitespace-nowrap tabular-nums">
              <Clock className="w-3 h-3 text-[#65A30D] dark:text-[#97EA3B] shrink-0" />
              <span>{bdClock.timeText}</span>
              <span className="text-[10px] font-sans font-semibold text-[#15803D] dark:text-[#9FC7B8]">
                {t('বাংলাদেশ', 'BD')}
              </span>
            </span>

            <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-white/20 shrink-0">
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
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white hover:bg-[#ECFCCB] dark:bg-white/8 dark:hover:bg-white/15 border border-slate-200 dark:border-[#97EA3B]/35 text-[10.5px] font-semibold text-[#14532D] dark:text-[#E7F9CE] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <SeasonIcon className="w-3 h-3 text-[#65A30D] dark:text-[#97EA3B] shrink-0" />
              <span>
                {overrideSeason
                  ? t(BANGLADESH_SEASONS[overrideSeason].bn, BANGLADESH_SEASONS[overrideSeason].en)
                  : `${t(BANGLADESH_SEASONS[liveWeather.season].bn, BANGLADESH_SEASONS[liveWeather.season].en)} · ${formatNumber(liveWeather.temperatureC)}°C`}
              </span>
            </button>
          </div>

          {/* Right: Live Online Freelancers + Online Clients + Account Live + Activity Log Toggle */}
          <div className="flex flex-wrap items-center justify-center lg:justify-end gap-x-2 sm:gap-x-3 gap-y-1 min-w-0">
            <button
              type="button"
              onClick={() => {
                setPresenceTab('freelancers');
                setPresenceOpen((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 text-[#0A0C0B] hover:text-[#14532D] dark:text-[#D8F3E6] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-[#84CC16] shadow-[0_0_6px_rgba(132,204,22,0.85)] shrink-0" />
              <span className="text-[#4A524D] dark:text-[#A5C2AE]">
                {t('অনলাইন ফ্রিল্যান্সার:', 'Freelancers Online:')}
              </span>
              <span className="font-mono font-bold text-[#15803D] dark:text-[#97EA3B] tabular-nums">
                {toLocalDigits(livePresence.onlineFreelancersCount, lang)}
              </span>
            </button>

            <span aria-hidden="true" className="text-slate-300 dark:text-white/20 shrink-0">
              |
            </span>

            <button
              type="button"
              onClick={() => {
                setPresenceTab('clients');
                setPresenceOpen((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 text-[#0A0C0B] hover:text-[#14532D] dark:text-[#E7F9CE] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-[#EF0000] shrink-0" />
              <span className="text-[#4A524D] dark:text-[#B9CFC2]">
                {t('অনলাইন ক্লায়েন্ট:', 'Clients Online:')}
              </span>
              <span className="font-mono font-bold text-[#0A0C0B] dark:text-white tabular-nums">
                {toLocalDigits(livePresence.onlineClientsCount, lang)}
              </span>
            </button>

            {myFreelancerProfile && (
              <>
                <span aria-hidden="true" className="hidden xl:inline text-slate-300 dark:text-white/20 shrink-0">
                  |
                </span>
                <span className="hidden xl:inline-flex items-center gap-1 text-[#14532D] dark:text-[#B9DACB] whitespace-nowrap">
                  <Radio className="w-3 h-3 text-[#65A30D] dark:text-[#97EA3B] shrink-0" />
                  <span>
                    {t(
                      `লাইভ: ${formatAccountLiveDate(
                        myFreelancerProfile.createdAt &&
                          typeof myFreelancerProfile.createdAt.toDate === 'function'
                          ? myFreelancerProfile.createdAt.toDate().toISOString().slice(0, 10)
                          : '2026-12-18',
                        lang
                      )}`,
                      `Live: ${formatAccountLiveDate(
                        myFreelancerProfile.createdAt &&
                          typeof myFreelancerProfile.createdAt.toDate === 'function'
                          ? myFreelancerProfile.createdAt.toDate().toISOString().slice(0, 10)
                          : '2026-12-18',
                        lang
                      )}`
                    )}
                  </span>
                </span>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                setPresenceOpen((prev) => !prev);
                setMenuOpen(false);
                setNotifOpen(false);
                setFindWorkOpen(false);
              }}
              aria-expanded={presenceOpen}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#14532D] hover:bg-[#0F3F22] dark:bg-white/10 dark:hover:bg-white/15 border border-[#14532D] dark:border-[#97EA3B]/40 text-white dark:text-[#97EA3B] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span className="hidden md:inline">
                {t('লাইভ অ্যাক্টিভিটি', 'Live Status')}
              </span>
              <span className="md:hidden">{t('লগ', 'Log')}</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform ${presenceOpen ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Pro-Level Live Presence Radar Dropdown Popover */}
        {presenceOpen && (
          <div className="absolute left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 top-full mt-2 w-[min(26.5rem,calc(100vw-1rem))] bg-[#FFFDF9] dark:bg-[#0B1C16] text-[#0A0C0B] dark:text-[#F0F6F2] border border-[#C69C4B]/45 dark:border-[#C69C4B]/35 rounded-2xl shadow-[0_24px_60px_-14px_rgba(0,22,16,0.58)] z-50 overflow-hidden text-left">
            {/* Signature 3-Color Top Accent Strip */}
            <div className="h-[3px] w-full bg-gradient-to-r from-[#006A4E] via-[#C69C4B] to-[#D92338]" />

            {/* Executive Emerald Header + 2-Stat Telemetry Row */}
            <div className="px-4 pt-3.5 pb-3 bg-gradient-to-br from-[#00241B] via-[#003527] to-[#002219] text-white space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#E5C784]">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34D399] opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34D399]" />
                    </span>
                    {t('লাইভ অ্যাক্টিভিটি রাডার', 'Live Presence Radar')}
                  </div>
                  <p className="font-display text-sm font-bold text-white mt-0.5 truncate">
                    {t('অনলাইন ও সর্বশেষ সক্রিয়তা', 'Live Online & Last Seen')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPresenceOpen(false)}
                  aria-label="Close live status"
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[#D8F3E6] hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Dual Live Stat Cards */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPresenceTab('freelancers')}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                    presenceTab === 'freelancers'
                      ? 'bg-[#00523D]/85 border-[#5CE6A0]/60 shadow-[0_6px_18px_-6px_rgba(16,185,129,0.5)]'
                      : 'bg-white/6 hover:bg-white/12 border-white/12'
                  }`}
                >
                  <div className="text-left min-w-0">
                    <p className="text-[10px] font-medium text-[#B5DFCE] truncate">
                      {t('অনলাইন ফ্রিল্যান্সার', 'Freelancers')}
                    </p>
                    <p className="font-mono text-base font-bold text-[#6EE7B7] tabular-nums leading-tight mt-0.5">
                      {toLocalDigits(livePresence.onlineFreelancersCount, lang)}
                    </p>
                  </div>
                  <span className="w-7 h-7 rounded-lg bg-[#34D399]/18 border border-[#34D399]/35 flex items-center justify-center shrink-0">
                    <Users className="w-3.5 h-3.5 text-[#6EE7B7]" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPresenceTab('clients')}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                    presenceTab === 'clients'
                      ? 'bg-[#5A4315]/60 border-[#E5C784]/65 shadow-[0_6px_18px_-6px_rgba(229,199,132,0.45)]'
                      : 'bg-white/6 hover:bg-white/12 border-white/12'
                  }`}
                >
                  <div className="text-left min-w-0">
                    <p className="text-[10px] font-medium text-[#E6D6AE] truncate">
                      {t('অনলাইন ক্লায়েন্ট', 'Clients')}
                    </p>
                    <p className="font-mono text-base font-bold text-[#F4D98C] tabular-nums leading-tight mt-0.5">
                      {toLocalDigits(livePresence.onlineClientsCount, lang)}
                    </p>
                  </div>
                  <span className="w-7 h-7 rounded-lg bg-[#E5C784]/18 border border-[#E5C784]/35 flex items-center justify-center shrink-0">
                    <Briefcase className="w-3.5 h-3.5 text-[#F4D98C]" />
                  </span>
                </button>
              </div>
            </div>

            {/* Filter & Quick-Toggle Strip */}
            <div className="px-3.5 py-2 border-b border-[#E8E2D0] dark:border-[#1B382D] bg-[#F7F4EA] dark:bg-[#081611] flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 bg-white/80 dark:bg-[#0F241C] p-0.5 rounded-lg border border-[#E3DCC9] dark:border-[#1F4033]">
                <button
                  type="button"
                  onClick={() => setPresenceOnlineOnly(false)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    !presenceOnlineOnly
                      ? 'bg-[#004432] text-white shadow-xs'
                      : 'text-[#3D4742] dark:text-[#A9C7BC] hover:text-[#0A0C0B] dark:hover:text-white'
                  }`}
                >
                  {t('সবাই', 'All')}
                </button>
                <button
                  type="button"
                  onClick={() => setPresenceOnlineOnly(true)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    presenceOnlineOnly
                      ? 'bg-[#006A4E] text-white shadow-xs'
                      : 'text-[#3D4742] dark:text-[#A9C7BC] hover:text-[#0A0C0B] dark:hover:text-white'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                  {t('শুধু অনলাইন', 'Online Only')}
                </button>
              </div>
              <span className="text-[10px] font-medium text-[#6B726E] dark:text-[#84AA9C] whitespace-nowrap">
                {t('প্রোফাইল দেখতে ক্লিক করুন', 'Tap to open profile')}
              </span>
            </div>

            {/* Scrollable Pro Member Cards */}
            <div className="max-h-[19rem] overflow-y-auto p-2 space-y-1.5 bg-[#FAF8F2] dark:bg-[#0A1914]">
              {(presenceTab === 'freelancers'
                ? livePresence.freelancerFeed
                : livePresence.clientFeed
              )
                .filter((item) => (!presenceOnlineOnly ? true : item.isOnline))
                .map((item) => {
                  const initials = item.name
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join('');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setPresenceOpen(false);
                        if (presenceTab === 'freelancers' && item.routeTargetId) {
                          onNavigate('freelancer-profile', item.routeTargetId);
                        } else {
                          onNavigate('find-work');
                        }
                      }}
                      className="group w-full px-3 py-2.5 rounded-xl text-left bg-white dark:bg-[#0F241C] hover:bg-[#F1F8F4] dark:hover:bg-[#163328] border border-[#EAE4D4] dark:border-[#1D3E31] hover:border-[#006A4E]/45 dark:hover:border-[#5CE6A0]/45 shadow-[0_2px_8px_-4px_rgba(0,30,22,0.08)] transition-all flex items-center gap-3 cursor-pointer"
                    >
                      {/* Avatar with Live Ring */}
                      <div className="relative shrink-0">
                        {item.avatarUrl ? (
                          <ImageWithFallback
                            src={item.avatarUrl}
                            alt={item.name}
                            fallbackLabel={item.name}
                            className={`w-10 h-10 rounded-full object-cover object-top ring-2 ${
                              item.isOnline
                                ? 'ring-[#10B981]/70'
                                : 'ring-[#D8DFDA] dark:ring-[#27463A]'
                            }`}
                          />
                        ) : (
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center font-display text-xs font-bold ring-2 ${
                              presenceTab === 'clients'
                                ? 'bg-gradient-to-br from-[#003E2E] to-[#00241A] text-[#E5C784]'
                                : 'bg-gradient-to-br from-[#005941] to-[#003426] text-white'
                            } ${
                              item.isOnline
                                ? 'ring-[#10B981]/70'
                                : 'ring-[#D8DFDA] dark:ring-[#27463A]'
                            }`}
                          >
                            {initials || 'DW'}
                          </div>
                        )}
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ring-white dark:ring-[#0F241C] ${
                            item.isOnline
                              ? 'bg-[#10B981] shadow-[0_0_6px_rgba(16,185,129,0.9)]'
                              : 'bg-[#94A3B8]'
                          }`}
                        />
                      </div>

                      {/* Member Info & Presence Metadata */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-[#0A0C0B] dark:text-white group-hover:text-[#004432] dark:group-hover:text-[#6EE7B7] transition-colors truncate">
                            {item.name}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                              item.isOnline
                                ? 'bg-[#E2F6EC] dark:bg-[#0D3829] text-[#005A42] dark:text-[#6EE7B7] border border-[#006A4E]/20 dark:border-[#34D399]/30'
                                : 'bg-[#F1EFE8] dark:bg-[#162922] text-[#555D58] dark:text-[#9BB5AA] border border-[#DFDACB] dark:border-[#244337]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.isOnline ? 'bg-[#10B981]' : 'bg-[#94A3B8]'
                              }`}
                            />
                            {item.isOnline ? t('অনলাইন', 'Online') : t('অফলাইন', 'Offline')}
                          </span>
                        </div>

                        <p
                          className={`text-[11px] font-medium mt-0.5 truncate ${
                            item.isOnline
                              ? 'text-[#006A4E] dark:text-[#6EE7B7]'
                              : 'text-[#525B56] dark:text-[#A9C7BC]'
                          }`}
                        >
                          {item.isOnline
                            ? t(
                                `এখন সক্রিয় · ${formatOnlineForDuration(item.onlineDurationMinutes, lang)}`,
                                `Active now · ${formatOnlineForDuration(item.onlineDurationMinutes, lang)}`
                              )
                            : t(
                                `${formatRelativeDuration(item.offlineMinutesAgo, lang)} অফলাইনে গেছেন · সর্বশেষ অনলাইন ${formatRelativeDuration(item.offlineMinutesAgo, lang)}`,
                                `Offline ${formatRelativeDuration(item.offlineMinutesAgo, lang)} · Last seen ${formatRelativeDuration(item.offlineMinutesAgo, lang)}`
                              )}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] text-[#6B726E] dark:text-[#84AA9C] mt-1">
                          <span className="inline-flex items-center gap-0.5 truncate">
                            <Radio className="w-2.5 h-2.5 text-[#C69C4B] shrink-0" />
                            <span>
                              {t('লাইভ:', 'Live:')}{' '}
                              {formatAccountLiveDate(item.accountLiveIso, lang)}
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-0.5 truncate">
                            <MapPin className="w-2.5 h-2.5 text-[#D92338] shrink-0" />
                            <span className="truncate">{item.location}</span>
                          </span>
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 text-[#9AA6A0] group-hover:text-[#006A4E] dark:group-hover:text-[#6EE7B7] group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  );
                })}
            </div>

            {/* Pro Footer CTA Strip */}
            <div className="px-3.5 py-2.5 border-t border-[#E8E2D0] dark:border-[#1B382D] bg-[#F7F4EA] dark:bg-[#081611] flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10.5px] text-[#5B6560] dark:text-[#8FB0A2]">
                <Clock className="w-3 h-3 text-[#006A4E] dark:text-[#5CE6A0] shrink-0" />
                {t('রিয়েল-টাইম আপডেট চালু', 'Live auto-sync active')}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPresenceOpen(false);
                  onNavigate(presenceTab === 'freelancers' ? 'search-talent' : 'find-work');
                }}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#14532D] hover:bg-[#15803D] text-white text-[11px] font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <span>
                  {presenceTab === 'freelancers'
                    ? t('সব ফ্রিল্যান্সার দেখুন', 'Browse Freelancers')
                    : t('সব কাজ দেখুন', 'Browse Jobs')}
                </span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile & Tablet Nav Drawer (Strictly Role-Isolated + Mobile Search + Theme/Lang Quick Bar) */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#1D4D2F] bg-[#0D2115] dark:bg-[#09140E] px-4 py-3 space-y-1.5 max-h-[calc(100vh-3.5rem)] overflow-y-auto">
          <div className="flex items-center justify-between gap-2 pb-2 mb-1 border-b border-white/10">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-[#84CC16]/45 text-xs font-semibold text-white cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#97EA3B]" /> : <Moon className="w-4 h-4 text-[#97EA3B]" />}
              <span>{isDark ? t('দিন মোড (Light)', 'Day Mode (Light)') : t('রাত মোড (Dark)', 'Night Mode (Dark)')}</span>
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}
              className="keep-white inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-[#0F2618] border border-[#84CC16]/70 text-xs font-bold text-[#0A0C0B] dark:text-white shrink-0 cursor-pointer"
            >
              <span>{lang === 'bn' ? 'English' : 'বাংলা'}</span>
            </button>
          </div>

          <form
            onSubmit={handleHeaderSearchSubmit}
            className="flex items-center h-10 rounded-full bg-white/12 border border-white/20 px-3 gap-2 mb-2"
          >
            <Search className="w-4 h-4 text-[#D6E8E0] shrink-0" />
            <input
              type="text"
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
              placeholder={
                effectiveSearchMode === 'talent'
                  ? t('ট্যালেন্ট খুঁজুন...', 'Search talent')
                  : t('কাজ খুঁজুন...', 'Search for jobs')
              }
              className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-[#C5DFD4] focus:outline-none"
            />
          </form>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                onNavigate('super-admin');
                setMobileOpen(false);
              }}
              className="flex items-center gap-2 w-full text-left px-3 py-3 text-sm font-semibold text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md mb-1"
            >
              <Shield className="w-4 h-4 shrink-0" />
              {t('সুপার অ্যাডমিন ড্যাশবোর্ড', 'Super Admin Dashboard')}
            </button>
          )}

          {!isClientAccount && (
            <>
              <button
                type="button"
                onClick={() => {
                  onNavigate('find-work');
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                  currentRoute === 'find-work' && (!currentSubId || currentSubId === 'feed')
                    ? 'bg-[#D92338] text-white'
                    : 'text-[#D6E8E0] hover:bg-white/10'
                }`}
              >
                {t('কাজ খুঁজুন (আমার ফিড)', 'Find Work (My Feed)')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('find-work', 'search');
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                  currentRoute === 'find-work' && currentSubId === 'search'
                    ? 'bg-[#D92338] text-white'
                    : 'text-[#D6E8E0] hover:bg-white/10'
                }`}
              >
                {t('কাজ সার্চ করুন', 'Search Jobs')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('find-work', 'saved');
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                  currentRoute === 'find-work' && currentSubId === 'saved'
                    ? 'bg-[#D92338] text-white'
                    : 'text-[#D6E8E0] hover:bg-white/10'
                }`}
              >
                {t('সেভ করা কাজ', 'Saved Jobs')} ({savedJobIds.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('find-work', 'proposals');
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                  currentRoute === 'find-work' && currentSubId === 'proposals'
                    ? 'bg-[#D92338] text-white'
                    : 'text-[#D6E8E0] hover:bg-white/10'
                }`}
              >
                {t('প্রপোজালসমূহ', 'My Proposals')}
              </button>
            </>
          )}

          {/* Universal Mobile Freelancers Tab */}
          <button
            type="button"
            onClick={() => {
              onNavigate('search-talent');
              setMobileOpen(false);
            }}
            className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
              currentRoute === 'search-talent' || currentRoute === 'freelancer-profile'
                ? 'bg-[#D92338] text-white'
                : 'text-[#D6E8E0] hover:bg-white/10'
            }`}
          >
            {t('ফ্রিল্যান্সার খুঁজুন (Freelancers)', 'Freelancers')}
          </button>

          {isFreelancerAccount && (
            <>
              <button
                type="button"
                onClick={() => {
                  onNavigate('freelancer-dashboard');
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                  currentRoute === 'freelancer-dashboard' &&
                  (!currentSubId || currentSubId === 'jobs')
                    ? 'bg-[#D92338] text-white'
                    : 'text-[#D6E8E0] hover:bg-white/10'
                }`}
              >
                {t('আমার কাজ (My Jobs)', 'My Jobs')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('freelancer-dashboard', 'time-tracker');
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                  currentRoute === 'freelancer-dashboard' && currentSubId === 'time-tracker'
                    ? 'bg-[#D92338] text-white'
                    : 'text-[#D6E8E0] hover:bg-white/10'
                }`}
              >
                {t('টাইম ট্র্যাকার (Windows)', 'Time Tracker (Windows)')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('freelancer-dashboard', 'work-diary');
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                  currentRoute === 'freelancer-dashboard' && currentSubId === 'work-diary'
                    ? 'bg-[#D92338] text-white'
                    : 'text-[#D6E8E0] hover:bg-white/10'
                }`}
              >
                {t('ওয়ার্ক ডায়েরি', 'Work Diary')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('freelancer-dashboard', 'weekly-summary');
                  setMobileOpen(false);
                }}
                className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                  currentRoute === 'freelancer-dashboard' && currentSubId === 'weekly-summary'
                    ? 'bg-[#D92338] text-white'
                    : 'text-[#D6E8E0] hover:bg-white/10'
                }`}
              >
                {t('সাপ্তাহিক সামারি ও টাইমশিট', 'Weekly Summary & Timesheet')}
              </button>
            </>
          )}

          {isClientAccount && (
            <button
              type="button"
              onClick={() => {
                onNavigate('client-dashboard');
                setMobileOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                currentRoute === 'client-dashboard'
                  ? 'bg-[#D92338] text-white'
                  : 'text-[#D6E8E0] hover:bg-white/10'
              }`}
            >
              {t('ক্লায়েন্ট হাব', 'Client Hub')}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onNavigate('billing');
              setMobileOpen(false);
            }}
            className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
              currentRoute === 'billing'
                ? 'bg-[#D92338] text-white'
                : 'text-[#D6E8E0] hover:bg-white/10'
            }`}
          >
            {t('বিলিং', 'Billing')}
          </button>

          {user && (
            <button
              type="button"
              onClick={() => {
                onNavigate('messages');
                setMobileOpen(false);
              }}
              className={`flex items-center justify-between w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                currentRoute === 'messages'
                  ? 'bg-[#D92338] text-white'
                  : 'text-[#D6E8E0] hover:bg-white/10'
              }`}
            >
              <span>{t('মেসেজ', 'Messages')}</span>
              {unreadMessagesCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-[3px] bg-[#D92338] text-white font-mono text-xs font-bold tabular-nums">
                  {unreadMessagesCount}
                </span>
              )}
            </button>
          )}

          {isClientAccount && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setShowContactModal(true);
              }}
              className="flex items-center justify-center gap-2 w-full px-3 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#005A42] to-[#003E2E] border border-[#E5C784]/60 rounded-full"
            >
              <Phone className="w-4 h-4 text-[#E5C784]" />
              {t('কন্টাক্ট আস (সাপোর্ট)', 'Contact Us (Support)')}
            </button>
          )}

          {!isInstalled && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                void handleInstallClick();
              }}
              className="flex items-center justify-center gap-2 w-full px-3 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#006A4E] to-[#004432] border border-[#E5C784]/50 rounded-full"
            >
              <Download className="w-4 h-4 text-[#E5C784]" />
              {t('অ্যাপ ইনস্টল করুন (Install App)', 'Install App')}
            </button>
          )}

          {!user && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onNavigate('login');
                  setMobileOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-white bg-[#004432] border border-[#C69C4B] rounded-full"
              >
                <LogIn className="w-4 h-4 text-[#E5C784]" />
                {t('লগইন', 'Log In')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('signup');
                  setMobileOpen(false);
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#D92338] to-[#B5182B] rounded-full"
              >
                {t('রেজিস্ট্রেশন', 'Sign Up')}
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#EF0000] via-[#14532D] to-[#84CC16]" />

      {/* PWA Install Guide Modal (for iOS Safari & browsers without native beforeinstallprompt) */}
      {showInstallModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white text-[#0A0C0B] border border-slate-200 rounded-xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="h-[3px] w-full bg-gradient-to-r from-[#EF0000] via-[#14532D] to-[#84CC16]" />
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl keep-white bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                    <img
                      src="./assets/aistudio/favicon_app_icon___app_intro_logo_129c5022.png"
                      alt="DownWorksUp App Icon"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0A0C0B]">
                    {t('DownWorksUp অ্যাপ ইনস্টল করুন', 'Install DownWorksUp App')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInstallModal(false)}
                  className="p-1 text-[#4A524D] hover:text-[#0A0C0B] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#262B28] leading-relaxed">
                {isIOS
                  ? t(
                      '১. Safari ব্রাউজারের নিচে Share বাটনে ট্যাপ করুন। ২. নিচে স্ক্রল করে "Add to Home Screen" বাটনে ট্যাপ করুন।',
                      '1. Tap the Share button in Safari toolbar. 2. Scroll down and tap "Add to Home Screen".'
                    )
                  : t(
                      'আপনার ব্রাউজারের অ্যাড্রেস বারের ডানদিকে ইনস্টল (Install) আইকনে ক্লিক করুন অথবা ব্রাউজার মেনু থেকে "Install App / Add to Home Screen" নির্বাচন করুন।',
                      'Click the Install icon in your browser address bar, or open the browser menu and select "Install App" / "Add to Home Screen".'
                    )}
              </p>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="w-full py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-[#006A4E] to-[#004432] hover:from-[#007B5B] hover:to-[#00503A] rounded-full cursor-pointer"
              >
                {t('বুঝেছি', 'Got it')}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Client-Only Contact Us / Support Modal */}
      {isClientAccount && showContactModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#0E221B] text-[#0A0C0B] dark:text-[#F0F6F2] border border-[#DFD8C4] dark:border-[#244337] rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
            <div className="h-[3px] w-full bg-gradient-to-r from-[#004432] via-[#C69C4B] to-[#D92338]" />
            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#006A4E] to-[#002D21] border border-[#E5C784]/60 text-[#E5C784] flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#0A0C0B] dark:text-white">
                      {t('আমাদের সাথে যোগাযোগ করুন', 'Contact Us')}
                    </h3>
                    <p className="text-xs text-[#4A524D] dark:text-[#9FC7B8]">
                      {t('ক্লায়েন্ট সাপোর্ট ডেস্ক', 'Dedicated Client Support')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowContactModal(false)}
                  aria-label="Close contact dialog"
                  className="p-1.5 text-[#4A524D] dark:text-[#A9C7BC] hover:text-[#0A0C0B] dark:hover:text-white rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-[#262B28] dark:text-[#D6E8E0] leading-relaxed">
                {platformSettings.supportContactNote ||
                  t(
                    'যেকোনো সমস্যা বা প্রজেক্ট সহায়তার জন্য আমাদের সাথে সরাসরি যোগাযোগ করুন।',
                    'Contact us directly if you have any issue or need assistance with your project.'
                  )}
              </p>

              <div className="rounded-xl bg-[#F4F2E8] dark:bg-[#132C23] border border-[#DCD5C0] dark:border-[#244337] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#00503A] dark:text-[#E5C784]">
                  {platformSettings.supportContactLabel ||
                    t('হোয়াটসঅ্যাপ / সাপোর্ট নম্বর', 'WhatsApp / Support Number')}
                </p>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-lg font-bold text-[#0A0C0B] dark:text-white tabular-nums tracking-tight break-all">
                    {platformSettings.supportContactNumber || '+880 1700-000000'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const num = platformSettings.supportContactNumber || '+880 1700-000000';
                      void navigator.clipboard?.writeText(num);
                      setCopiedContactNum(true);
                      pushToast(
                        'success',
                        t('সাপোর্ট নম্বর কপি করা হয়েছে।', 'Support number copied to clipboard.')
                      );
                      window.setTimeout(() => setCopiedContactNum(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#004432] hover:bg-[#005A42] text-white shrink-0 cursor-pointer"
                  >
                    {copiedContactNum ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        {t('কপি হয়েছে', 'Copied')}
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        {t('কপি', 'Copy')}
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/${(platformSettings.supportContactNumber || '+8801700000000').replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-[#006A4E] to-[#004432] hover:from-[#007B5B] hover:to-[#00503A] rounded-full shadow-sm transition-all"
                >
                  <MessageCircle className="w-4 h-4 text-[#E5C784] shrink-0" />
                  <span>{t('হোয়াটসঅ্যাপে মেসেজ', 'WhatsApp')}</span>
                </a>
                <a
                  href={`tel:${(platformSettings.supportContactNumber || '+8801700000000').replace(/[^0-9+]/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#003124] dark:text-[#F5EFE0] bg-[#EFEBD9] dark:bg-[#17352A] hover:bg-[#E4DFC8] dark:hover:bg-[#1F4537] border border-[#C69C4B]/50 rounded-full transition-all"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>{t('সরাসরি কল করুন', 'Call Now')}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
