import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Briefcase,
  CheckCheck,
  ChevronDown,
  Compass,
  FileText,
  Globe,
  Heart,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Search,
  Send,
  Settings,
  Shield,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import type { AppRoute } from '../types/marketplace';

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
    myFreelancerProfile,
    savedJobIds,
    mySubmittedProposals,
    receivedInvitations,
    unreadMessagesCount,
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    signOut,
  } = useMarketplace();
  const { lang, toggleLang, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [findWorkOpen, setFindWorkOpen] = useState(false);
  const [myJobsOpen, setMyJobsOpen] = useState(false);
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
    <header className="sticky top-0 z-40 bg-gradient-to-r from-[#002D21] via-[#003F2E] to-[#002A1F] text-white shadow-[0_8px_24px_-12px_rgba(0,30,22,0.55)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left Cluster: Brand Wordmark + Upwork-style Rounded Header Search */}
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => {
              onNavigate('home');
              setMobileOpen(false);
              setFindWorkOpen(false);
            }}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F42A41]"
          >
            DownWorks<span className="text-[#FF5A6B]">Up</span>
          </button>

          {/* Compact Header Search Bar matching Reference Images 1–4 */}
          <form
            onSubmit={handleHeaderSearchSubmit}
            className="hidden md:flex items-center h-9 w-48 xl:w-64 rounded-full bg-white/12 hover:bg-white/16 focus-within:bg-white/20 border border-white/20 focus-within:border-white/45 px-2.5 gap-1.5 transition-colors"
          >
            <button
              type="submit"
              aria-label={t('খুঁজুন', 'Search')}
              className="text-[#D6E8E0] hover:text-white shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
            {!user ? (
              <select
                value={guestSearchMode}
                onChange={(e) => setGuestSearchMode(e.target.value as 'jobs' | 'talent')}
                aria-label={t('সার্চ ধরন', 'Search type')}
                className="bg-transparent text-[11px] font-semibold text-[#D6E8E0] focus:outline-none cursor-pointer pr-1 border-r border-white/20"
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
                  ? t('ট্যালেন্ট খুঁজুন...', 'Search talent')
                  : t('কাজ খুঁজুন...', 'Search')
              }
              className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder:text-[#C5DFD4] focus:outline-none"
            />
            {headerQuery && (
              <button
                type="button"
                onClick={() => setHeaderQuery('')}
                aria-label="Clear search"
                className="text-[#C5DFD4] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>
        </div>

        {/* Center/Right Navigation Links — Strictly Role-Isolated + Upwork Find Work Dropdown */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 text-sm font-medium"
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
                    ? 'text-white border-[#F42A41]'
                    : 'text-[#D6E8E0] border-transparent hover:text-white hover:border-[#8BC9B2]'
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

          {/* Guest: Find Talent */}
          {!user && (
            <button
              type="button"
              onClick={() => onNavigate('search-talent')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                currentRoute === 'search-talent' || currentRoute === 'freelancer-profile'
                  ? 'text-white border-[#F42A41]'
                  : 'text-[#D6E8E0] border-transparent hover:text-white hover:border-[#8BC9B2]'
              }`}
            >
              {t('ট্যালেন্ট খুঁজুন', 'Find Talent')}
            </button>
          )}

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
                      ? 'text-white border-[#F42A41]'
                      : 'text-[#D6E8E0] border-transparent hover:text-white hover:border-[#8BC9B2]'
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
                      ? 'text-white border-[#F42A41]'
                      : 'text-[#D6E8E0] border-transparent hover:text-white hover:border-[#8BC9B2]'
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

          {/* Client-only nav links (never shows Find Work or Freelancer Hub) */}
          {isClientAccount && (
            <>
              <button
                type="button"
                onClick={() => onNavigate('search-talent')}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                  currentRoute === 'search-talent' || currentRoute === 'freelancer-profile'
                    ? 'text-white border-[#F42A41]'
                    : 'text-[#D6E8E0] border-transparent hover:text-white hover:border-[#8BC9B2]'
                }`}
              >
                {t('ট্যালেন্ট খুঁজুন', 'Find Talent')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('client-dashboard')}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                  currentRoute === 'client-dashboard'
                    ? 'text-white border-[#F42A41]'
                    : 'text-[#D6E8E0] border-transparent hover:text-white hover:border-[#8BC9B2]'
                }`}
              >
                {t('ক্লায়েন্ট হাব', 'Client Hub')}
              </button>
            </>
          )}

          {/* Billing for Guests & Clients */}
          {!isFreelancerAccount && (
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 tracking-[0.01em] ${
                currentRoute === 'billing'
                  ? 'text-white border-[#F42A41]'
                  : 'text-[#D6E8E0] border-transparent hover:text-white hover:border-[#8BC9B2]'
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
                  ? 'text-white border-[#F42A41]'
                  : 'text-[#D6E8E0] border-transparent hover:text-white hover:border-[#8BC9B2]'
              }`}
            >
              <span>{t('মেসেজ', 'Messages')}</span>
              {unreadMessagesCount > 0 ? (
                <span
                  aria-label={`${unreadMessagesCount} unread messages`}
                  className="relative inline-flex items-center justify-center min-w-[22px] h-[20px] px-1.5 rounded-[3px] bg-[#D92338] text-white font-mono text-[11px] font-bold leading-none tabular-nums after:content-[''] after:absolute after:-bottom-[4px] after:left-[5px] after:w-0 after:h-0 after:border-t-[5px] after:border-t-[#D92338] after:border-r-[5px] after:border-r-transparent"
                >
                  {unreadMessagesCount}
                </span>
              ) : (
                <MessageSquare className="w-4 h-4 text-[#8BC9B2] shrink-0" />
              )}
            </button>
          )}
        </nav>

        {/* Right Utility Icons: Bell + Invitations Paper-Plane + Language + User Avatar Menu */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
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
                className="hidden sm:inline-flex lg:hidden items-center gap-1.5 px-2 py-1.5 rounded-md bg-white/10 hover:bg-white/15 border border-white/20 text-[#E8F4EF] cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 shrink-0" />
                {unreadMessagesCount > 0 && (
                  <span className="relative inline-flex items-center justify-center min-w-[20px] h-[18px] px-1 rounded-[3px] bg-[#D92338] text-white font-mono text-[11px] font-bold leading-none tabular-nums after:content-[''] after:absolute after:-bottom-[4px] after:left-[4px] after:w-0 after:h-0 after:border-t-[4px] after:border-t-[#D92338] after:border-r-[4px] after:border-r-transparent">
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
                  className="relative inline-flex items-center justify-center p-2 rounded-md text-[#E8F4EF] hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
                >
                  <Bell className="w-4 h-4 shrink-0" />
                  {unreadNotificationsCount > 0 && (
                    <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-[3px] bg-[#D92338] text-white font-mono text-[10px] font-bold leading-none tabular-nums">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-[#0A0C0B] border border-[#D8DFDA] rounded-lg shadow-xl z-50 overflow-hidden">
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
                className={`hidden sm:inline-flex items-center justify-center p-2 rounded-md transition-colors shrink-0 cursor-pointer ${
                  currentRoute === 'invitations'
                    ? 'bg-white/15 text-white'
                    : 'text-[#E8F4EF] hover:text-white hover:bg-white/10'
                }`}
              >
                <Send className="w-4 h-4 shrink-0" />
              </button>
            </>
          )}

          {/* Language Switch */}
          <button
            type="button"
            onClick={toggleLang}
            title={t('Switch to English', 'বাংলায় দেখুন')}
            className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-1 sm:py-1.5 text-xs font-semibold text-[#D6E8E0] hover:text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
          </button>

          {!user ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className={`hidden sm:inline-block text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer px-2 ${
                  currentRoute === 'login' ? 'text-white' : 'text-[#D6E8E0] hover:text-white'
                }`}
              >
                {t('লগ ইন', 'Log In')}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="px-3.5 py-2 text-sm font-medium text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {t('সাইন আপ', 'Sign Up')}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('super-admin')}
                  className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  {t('অ্যাডমিন', 'Admin')}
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
                  className="inline-flex items-center gap-1.5 pl-1 pr-2 py-1 text-sm font-medium text-white bg-white/10 hover:bg-white/15 border border-white/20 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-expanded={menuOpen}
                >
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover object-top border border-white/30 shrink-0"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-[#006A4E] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {displayName.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[90px] truncate text-xs">
                    {displayName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#D6E8E0] shrink-0" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white text-[#0A0C0B] border border-[#D8DFDA] rounded-lg shadow-xl py-1.5 z-50">
                    <div className="px-4 py-2.5 border-b border-[#E8EEEA]">
                      <p className="text-sm font-semibold text-[#0A0C0B] truncate">{displayName}</p>
                      <p className="text-xs text-[#4A524D] truncate">{user.email}</p>
                      <p className="text-[11px] font-semibold text-[#006A4E] mt-0.5">
                        {isFreelancerAccount
                          ? t('ফ্রিল্যান্সার অ্যাকাউন্ট', 'Freelancer Account')
                          : t('ক্লায়েন্ট অ্যাকাউন্ট', 'Client Account')}
                      </p>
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
            className="lg:hidden p-2 text-zinc-200 hover:bg-white/10 rounded-md cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer (Strictly Role-Isolated + Mobile Search) */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#003628] px-4 py-3 space-y-1.5">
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
              className="flex-1 bg-transparent text-sm text-white placeholder:text-[#C5DFD4] focus:outline-none"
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

          {(!user || isClientAccount) && (
            <button
              type="button"
              onClick={() => {
                onNavigate('search-talent');
                setMobileOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
                currentRoute === 'search-talent'
                  ? 'bg-[#D92338] text-white'
                  : 'text-[#D6E8E0] hover:bg-white/10'
              }`}
            >
              {t('ট্যালেন্ট খুঁজুন', 'Find Talent')}
            </button>
          )}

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

          {!user && (
            <>
              <button
                type="button"
                onClick={() => {
                  onNavigate('login');
                  setMobileOpen(false);
                }}
                className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#D6E8E0] hover:bg-white/10 rounded-md"
              >
                {t('লগ ইন', 'Log In')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('signup');
                  setMobileOpen(false);
                }}
                className="block w-full text-left px-3 py-2.5 text-sm font-medium text-white bg-[#D92338] rounded-md"
              >
                {t('সাইন আপ', 'Sign Up')}
              </button>
            </>
          )}
        </div>
      )}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#004432] via-[#C69C4B] to-[#D92338]" />
    </header>
  );
}
