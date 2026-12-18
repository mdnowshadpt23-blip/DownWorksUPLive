import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  Link2,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Star,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { ImageWithFallback } from '../components/ImageWithFallback';
import {
  formatAccountLiveDate,
  formatOnlineForDuration,
  formatRelativeDuration,
  getFreelancerPresence,
  usePresenceMinuteTick,
} from '../data/presenceTracker';
import type { AppRoute } from '../types/marketplace';

interface FreelancerProfilePageProps {
  freelancerId: string;
  onNavigate: (route: AppRoute, id?: string) => void;
}

type HistorySortKey = 'highest-rated' | 'most-recent' | 'highest-earned';

export function FreelancerProfilePage({
  freelancerId,
  onNavigate,
}: FreelancerProfilePageProps) {
  const {
    user,
    activeRole,
    allFreelancers,
    myFreelancerProfile,
    myClientJobs,
    signInWithGoogle,
    sendInvitation,
    startOrOpenConversation,
    pushToast,
  } = useMarketplace();
  const {
    lang,
    t,
    formatNumber,
    formatTaka,
    splitDateRange,
    translateCategory,
    translateSpecialty,
    translateAvailability,
    localizeFreelancer,
  } = useLanguage();

  const rawProfile =
    (myFreelancerProfile?.id === freelancerId ? myFreelancerProfile : undefined) ||
    allFreelancers.find((f) => f.id === freelancerId);
  const profile = useMemo(
    () => (rawProfile ? localizeFreelancer(rawProfile) : undefined),
    [rawProfile, localizeFreelancer]
  );

  const [showInvite, setShowInvite] = useState(false);
  const [inviteJobTitle, setInviteJobTitle] = useState(myClientJobs[0]?.title || '');
  const [inviteMessage, setInviteMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
  const [historySort, setHistorySort] = useState<HistorySortKey>('highest-rated');
  const [publicPreview, setPublicPreview] = useState(false);
  const [overviewExpanded, setOverviewExpanded] = useState(false);
  const [selectedViewMode, setSelectedViewMode] = useState<'all' | 'specialty'>('all');
  const presenceTick = usePresenceMinuteTick();

  const sortedWorkHistory = useMemo(() => {
    const items = [...(profile?.workHistory || [])];
    if (historySort === 'highest-rated') {
      items.sort((a, b) => b.rating - a.rating || (b.earnedAmount ?? 0) - (a.earnedAmount ?? 0));
    } else if (historySort === 'highest-earned') {
      items.sort((a, b) => (b.earnedAmount ?? 0) - (a.earnedAmount ?? 0));
    }
    return items;
  }, [profile?.workHistory, historySort]);

  const totalHoursComputed = useMemo(() => {
    return (profile?.workHistory || []).reduce((sum, item) => sum + (item.hoursWorked ?? 12), 0);
  }, [profile?.workHistory]);

  if (!profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
          {t('প্রোফাইল পাওয়া যায়নি', 'Profile not found')}
        </h1>
        <p className="text-sm text-[#262B28] mt-2">
          {t(
            'এই ফ্রিল্যান্সার প্রোফাইলটি প্রাইভেট করা থাকতে পারে অথবা ডিরেক্টরিতে নেই।',
            'This freelancer profile may be set to private or no longer listed.'
          )}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('search-talent')}
          className="mt-6 px-4 py-2 text-sm font-medium text-white bg-[#004432] rounded-lg cursor-pointer"
        >
          {t('ট্যালেন্ট ডিরেক্টরিতে ফিরুন', 'Back to Search Talent')}
        </button>
      </div>
    );
  }

  const isOwnProfile = user?.uid === profile.ownerId;
  const showOwnerControls = isOwnProfile && !publicPreview;
  const isFreelancerViewer = Boolean(user && activeRole === 'freelancer');
  const jobSuccessScore = profile.jobSuccess ?? 99;
  const historyCount = sortedWorkHistory.length;
  const localTimeStr = new Date().toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const presence = getFreelancerPresence(rawProfile ?? profile, user?.uid, presenceTick);

  const handleCopyProfileLink = async () => {
    const shareUrl = `${window.location.origin}/#/freelancer/${profile.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      pushToast(
        'success',
        t('প্রোফাইল লিংক কপি করা হয়েছে।', 'Profile link copied to clipboard.')
      );
    } catch {
      pushToast('info', shareUrl);
    }
  };

  const openInvite = () => {
    if (!user) {
      void signInWithGoogle();
      return;
    }
    setInviteJobTitle(myClientJobs[0]?.title || `${profile.specialty} Project`);
    setInviteMessage(
      t(
        `প্রিয় ${profile.displayName.split(' ')[0]}, আমাদের আসন্ন প্রজেক্ট নিয়ে আপনার সাথে কাজ করতে আগ্রহী।`,
        `Hi ${profile.displayName.split(' ')[0]}, we would like to invite you to discuss an upcoming ${profile.specialty.toLowerCase()} engagement.`
      )
    );
    setShowInvite(true);
  };

  const handleDirectMessage = async () => {
    if (!user) {
      void signInWithGoogle();
      return;
    }
    setStartingChat(true);
    try {
      const convId = await startOrOpenConversation({
        otherUserId: profile.isCatalog ? `catalog_${profile.id}` : profile.ownerId,
        otherUserName: profile.displayName,
        otherUserRole: profile.title,
        otherUserAvatar: profile.avatarUrl,
        jobTitle: myClientJobs[0]?.title || `${profile.specialty} Discussion`,
      });
      if (convId) {
        onNavigate('messages', convId);
      }
    } finally {
      setStartingChat(false);
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const ok = await sendInvitation({
        inviteType: 'platform',
        freelancerId: profile.isCatalog ? '' : profile.ownerId,
        recipientName: profile.displayName,
        recipientEmail: '',
        jobTitle: inviteJobTitle,
        message: inviteMessage,
      });
      if (ok) setShowInvite(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              onNavigate(isFreelancerViewer ? 'find-work' : 'search-talent')
            }
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#262B28] hover:text-[#006A4E] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {isFreelancerViewer
              ? t('আমার ফিডে ফিরুন', 'Back to My Feed')
              : t('ট্যালেন্ট ডিরেক্টরিতে ফিরুন', 'Back to Search Talent')}
          </button>

          {isOwnProfile && publicPreview && (
            <div className="flex items-center gap-3 text-xs bg-[#E8F4EF] border border-[#006A4E]/30 px-3.5 py-2 rounded-md">
              <span className="font-medium text-[#004432]">
                {t('আপনি পাবলিক ভিউ দেখছেন', 'Viewing Public Profile Preview')}
              </span>
              <button
                type="button"
                onClick={() => setPublicPreview(false)}
                className="font-bold text-[#006A4E] hover:underline cursor-pointer"
              >
                {t('এডিট ভিউতে ফিরুন', 'Exit Public View')}
              </button>
            </div>
          )}
        </div>

        {/* Main Royal Profile Card */}
        <div className="bg-white border border-[#DFD8C4] rounded-xl shadow-[0_12px_36px_-18px_rgba(0,44,32,0.16)] overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-[#004432] via-[#C69C4B] to-[#D92338]" />
          {/* Top Header Row: Avatar + Name + Location/Local Time + Job Success Bar + Top Rated Plus + Action Buttons */}
          <div className="p-6 sm:p-8 border-b border-[#E8E2D2] flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-5">
              <div className="relative shrink-0">
                <ImageWithFallback
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  fallbackLabel={profile.displayName}
                  className="w-20 h-20 rounded-full object-cover object-top border border-[#D8DFDA]"
                />
                <span
                  title={
                    presence.isOnline
                      ? t('এখন অনলাইন', 'Online now')
                      : t('অফলাইন', 'Offline')
                  }
                  className={`absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full ring-2 ring-white dark:ring-[#0D211A] ${
                    presence.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                {showOwnerControls && (
                  <button
                    type="button"
                    onClick={() => onNavigate('onboarding')}
                    title={t('ছবি পরিবর্তন করুন', 'Update profile photo')}
                    className="absolute -top-1 -left-1 w-7 h-7 rounded-full bg-white border border-[#D8DFDA] hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center shadow-xs cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight">
                    {profile.displayName}
                  </h1>
                  <CheckCircle2
                    className="w-5 h-5 text-[#006A4E] shrink-0"
                    aria-label={t('পরিচয় যাচাইকৃত', 'Identity verified')}
                  />
                </div>

                <p className="text-xs sm:text-sm text-[#4A524D] inline-flex items-center gap-1.5 flex-wrap">
                  <MapPin className="w-3.5 h-3.5 text-[#D92338] shrink-0" />
                  <span>{profile.location}</span>
                  <span aria-hidden="true">–</span>
                  <span className="font-mono text-xs tabular-nums">
                    {localTimeStr} {t('স্থানীয় সময়', 'local time')}
                  </span>
                </p>

                {/* Live Online / Offline / Account-Live Status */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {presence.isOnline ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 text-[#00503A] dark:text-emerald-300 font-semibold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      {t('এখন অনলাইন', 'Online now')} ·{' '}
                      {formatOnlineForDuration(presence.onlineDurationMinutes, lang)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F3F5F4] dark:bg-[#132920] border border-[#D8DFDA] dark:border-[#1E4435] text-[#4A524D] dark:text-[#A9C2B6] font-medium">
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                      {t(
                        `${formatRelativeDuration(presence.offlineMinutesAgo, 'bn')} অফলাইনে গেছেন · সর্বশেষ অনলাইন ${formatRelativeDuration(presence.offlineMinutesAgo, 'bn')}`,
                        `Went offline ${formatRelativeDuration(presence.offlineMinutesAgo, 'en')} · Last online ${formatRelativeDuration(presence.offlineMinutesAgo, 'en')}`
                      )}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FAF6EC] dark:bg-[#10261E] border border-[#E5D7B2] dark:border-[#244D3D] text-[#6B5016] dark:text-[#E5C784] font-medium">
                    {t('অ্যাকাউন্ট লাইভ:', 'Account live:')}{' '}
                    <span className="font-mono tabular-nums">
                      {formatAccountLiveDate(presence.accountLiveIso, lang)}
                    </span>
                  </span>
                </div>

                {/* 99% Job Success Progress Bar + TOP RATED PLUS Badge (Image 2) */}
                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <div className="w-32">
                    <p className="font-mono text-xs font-bold text-[#0A0C0B] tabular-nums">
                      {formatNumber(jobSuccessScore)}%
                    </p>
                    <div className="w-full h-1.5 bg-[#DCE3DE] rounded-full overflow-hidden mt-0.5">
                      <div
                        className="h-full bg-[#006A4E] rounded-full"
                        style={{ width: `${jobSuccessScore}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#4A524D] mt-0.5">
                      {t('কাজের সফলতা', 'Job Success')}
                    </p>
                  </div>

                  {jobSuccessScore >= 90 && (
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A0C0B] tracking-wide">
                      <Award className="w-4 h-4 text-[#D92338] shrink-0" />
                      <span>{t('টপ রেটেড প্লাস', 'TOP RATED PLUS')}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Header CTAs: "See Public View" & "Profile Settings" (Image 2) OR Client Actions */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {showOwnerControls ? (
                <>
                  <button
                    type="button"
                    onClick={() => setPublicPreview(true)}
                    className="px-4 py-2 text-sm font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#F3F8F5] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('পাবলিক ভিউ দেখুন', 'See Public View')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('onboarding')}
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('প্রোফাইল সেটিংস', 'Profile Settings')}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={startingChat}
                    onClick={() => void handleDirectMessage()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#004432] bg-[#E8F4EF] hover:bg-[#D7ECE3] border border-[#006A4E]/30 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {startingChat ? t('খুলছে...', 'Opening...') : t('মেসেজ পাঠান', 'Message')}
                  </button>
                  {!isFreelancerViewer && !isOwnProfile && (
                    <button
                      type="button"
                      onClick={openInvite}
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t('কাজে ইনভাইট করুন', 'Invite to Job')}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Two-Column Body Split (Image 2) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#D8DFDA]">
            {/* Left Sidebar Column: View profile + Specialty/All work + 3-col Earnings/Jobs/Hours + Availability */}
            <aside className="lg:col-span-4 divide-y divide-[#E8EEEA]">
              {/* View profile Switcher */}
              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                    {t('প্রোফাইল ভিউ', 'View profile')}
                  </h2>
                  {showOwnerControls && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onNavigate('onboarding')}
                        title={t('বিশেষত্ব যোগ করুন', 'Add specialized profile')}
                        className="w-7 h-7 rounded-full border border-[#D8DFDA] hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('onboarding')}
                        title={t('প্রোফাইল এডিট', 'Edit profile')}
                        className="w-7 h-7 rounded-full border border-[#D8DFDA] hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1 text-sm">
                  <button
                    type="button"
                    onClick={() => setSelectedViewMode('specialty')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left transition-colors cursor-pointer ${
                      selectedViewMode === 'specialty'
                        ? 'bg-[#E8F4EF] text-[#006A4E] font-semibold'
                        : 'text-[#262B28] hover:bg-[#F6F7F5]'
                    }`}
                  >
                    <span className="truncate">{translateSpecialty(profile.specialty)}</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedViewMode('all')}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-left transition-colors cursor-pointer ${
                      selectedViewMode === 'all'
                        ? 'bg-[#E8F4EF] text-[#006A4E] font-semibold'
                        : 'text-[#262B28] hover:bg-[#F6F7F5]'
                    }`}
                  >
                    <span>{t('সব কাজ', 'All work')}</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>

              {/* 3-Stat Row: Total Earnings / Total Jobs / Total Hours */}
              <div className="p-6 grid grid-cols-3 gap-3">
                <div>
                  <p className="font-mono text-base font-bold text-[#0A0C0B] tabular-nums">
                    {profile.totalEarned ? formatNumber(profile.totalEarned) : t('৳৫০,০০০+', '৳50K+')}
                  </p>
                  <p className="text-[11px] text-[#4A524D] mt-0.5">
                    {t('মোট আয়', 'Total Earnings')}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-base font-bold text-[#0A0C0B] tabular-nums">
                    {formatNumber(profile.totalJobs ?? historyCount)}
                  </p>
                  <p className="text-[11px] text-[#4A524D] mt-0.5">
                    {t('মোট কাজ', 'Total Jobs')}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-base font-bold text-[#0A0C0B] tabular-nums">
                    {formatNumber(totalHoursComputed > 0 ? totalHoursComputed : 30)}
                  </p>
                  <p className="text-[11px] text-[#4A524D] mt-0.5">
                    {t('মোট ঘণ্টা', 'Total Hours')}
                  </p>
                </div>
              </div>

              {/* Profile Details: Category, Availability, Languages, Stats Link */}
              <div className="p-6 space-y-4 text-sm">
                <div>
                  <p className="text-xs font-bold text-[#0A0C0B]">
                    {t('প্রধান ক্যাটাগরি', 'Primary Category')}
                  </p>
                  <p className="text-xs text-[#262B28] mt-1">
                    {translateCategory(profile.category)} · {translateSpecialty(profile.specialty)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#0A0C0B]">
                    {t('সাপ্তাহিক সময়সূচী', 'Hours per week')}
                  </p>
                  <p className="text-xs text-[#262B28] mt-1">
                    {translateAvailability(profile.availability)}
                  </p>
                </div>
                {profile.languages && profile.languages.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-[#0A0C0B]">{t('ভাষা', 'Languages')}</p>
                    <p className="text-xs text-[#262B28] mt-1">{profile.languages.join(' · ')}</p>
                  </div>
                )}
                {showOwnerControls && (
                  <div className="pt-2 border-t border-[#E8EEEA]">
                    <button
                      type="button"
                      onClick={() => onNavigate('freelancer-dashboard', 'stats')}
                      className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                    >
                      {t('আমার স্ট্যাটাস ও রিপোর্ট দেখুন →', 'View My Stats & Performance →')}
                    </button>
                  </div>
                )}
              </div>
            </aside>

            {/* Right Main Editorial Column: Headline + Rate + Edit/Copy + Overview + Skills + Portfolio */}
            <div className="lg:col-span-8 divide-y divide-[#D8DFDA]">
              <section className="p-6 sm:p-8 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A0C0B] leading-snug">
                      {profile.title}
                    </h2>
                    {showOwnerControls && (
                      <button
                        type="button"
                        onClick={() => onNavigate('onboarding')}
                        title={t('শিরোনাম এডিট করুন', 'Edit title')}
                        className="w-7 h-7 rounded-full border border-[#D8DFDA] hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center shrink-0 mt-0.5 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-lg sm:text-xl font-bold text-[#0A0C0B] tabular-nums">
                      {formatTaka(profile.hourlyRate, { perHour: true })}
                    </span>
                    {showOwnerControls && (
                      <button
                        type="button"
                        onClick={() => onNavigate('onboarding')}
                        title={t('রেট এডিট করুন', 'Edit hourly rate')}
                        className="w-8 h-8 rounded-full border border-[#D8DFDA] hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleCopyProfileLink()}
                      title={t('প্রোফাইল লিংক কপি করুন', 'Copy profile link')}
                      className="w-8 h-8 rounded-full border border-[#D8DFDA] hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="relative flex items-start justify-between gap-4">
                  <div className="text-sm text-[#141816] leading-relaxed whitespace-pre-line">
                    <p className={overviewExpanded ? '' : 'line-clamp-5'}>{profile.overview}</p>
                    {profile.overview.length > 260 && (
                      <button
                        type="button"
                        onClick={() => setOverviewExpanded((p) => !p)}
                        className="text-xs font-semibold text-[#006A4E] hover:underline mt-1 cursor-pointer"
                      >
                        {overviewExpanded ? t('কম দেখুন', 'less') : t('আরও দেখুন', 'more')}
                      </button>
                    )}
                  </div>
                  {showOwnerControls && (
                    <button
                      type="button"
                      onClick={() => onNavigate('onboarding')}
                      title={t('পরিচিতি এডিট করুন', 'Edit overview')}
                      className="w-8 h-8 rounded-full border border-[#D8DFDA] hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </section>

              <section className="p-6 sm:p-8">
                <h3 className="font-display text-base font-bold text-[#0A0C0B] mb-3">
                  {t('দক্ষতাসমূহ', 'Skills')}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3.5 py-1 border-0 bg-[#D7F0E4] dark:bg-[#123B2D] text-[#004432] dark:text-[#7CF0BE] text-xs font-bold font-['Lato',Arial,sans-serif] rounded-full"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>

              {profile.portfolio && profile.portfolio.length > 0 && (
                <section className="p-6 sm:p-8">
                  <h3 className="font-display text-base font-bold text-[#0A0C0B] mb-4">
                    {t('নির্বাচিত পোর্টফোলিও', 'Selected portfolio work')}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {profile.portfolio.map((item) => (
                      <div
                        key={item.id}
                        className="border border-[#D8DFDA] rounded-md overflow-hidden bg-white"
                      >
                        {item.imageUrl && (
                          <div className="aspect-4/3 bg-[#EDF1EE] border-b border-[#D8DFDA] overflow-hidden">
                            <ImageWithFallback
                              src={item.imageUrl}
                              alt={item.title}
                              fallbackLabel={item.title}
                              variant="banner"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="p-4">
                          <p className="text-xs text-[#4A524D]">{item.category}</p>
                          <h4 className="font-display text-sm font-semibold text-[#0A0C0B] mt-0.5">
                            {item.title}
                          </h4>
                          <p className="text-xs text-[#262B28] mt-1.5 leading-relaxed">
                            {item.summary}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>

        {/* Dedicated Full-Width "Work History and Feedback (N)" Section Directly Below Profile */}
        <section className="bg-white border border-[#DFD8C4] rounded-xl shadow-[0_12px_36px_-18px_rgba(0,44,32,0.14)] overflow-hidden">
          <div className="px-6 sm:px-8 py-5 border-b border-[#E8E2D2] flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FCFBF7]">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A0C0B] tracking-tight">
              {t(
                `কাজের ইতিহাস ও ফিডব্যাক (${formatNumber(historyCount)})`,
                `Work History and Feedback (${historyCount})`
              )}
            </h2>
            <select
              aria-label={t('কাজের ইতিহাস সাজান', 'Sort work history')}
              value={historySort}
              onChange={(e) => setHistorySort(e.target.value as HistorySortKey)}
              className="px-3.5 py-2 text-sm font-medium text-[#0A0C0B] bg-white border border-[#D8D1BD] rounded-lg focus:outline-none focus:border-[#004432] cursor-pointer w-fit"
            >
              <option value="highest-rated">{t('সর্বোচ্চ রেটিং', 'Highest rated')}</option>
              <option value="most-recent">{t('সাম্প্রতিক কাজ', 'Most recent')}</option>
              <option value="highest-earned">{t('সর্বোচ্চ আয়', 'Highest earned')}</option>
            </select>
          </div>

          {historyCount === 0 ? (
            <div className="px-6 sm:px-8 py-10 text-sm text-[#4A524D]">
              {t(
                'এখনো কোনো সম্পন্ন ডাউনওয়ার্কসআপ প্রজেক্ট যুক্ত হয়নি।',
                'No completed DownWorksUp contracts logged yet.'
              )}
            </div>
          ) : (
            <div className="divide-y divide-[#EAE4D4]">
              {sortedWorkHistory.map((item) => {
                const filledStars = Math.round(item.rating);
                const computedHours =
                  item.hoursWorked ??
                  (item.billingType !== 'fixed' && item.hourlyRate && item.earnedAmount
                    ? Math.max(1, Math.round(item.earnedAmount / item.hourlyRate))
                    : undefined);
                const computedRate = item.hourlyRate ?? profile.hourlyRate;
                const { start: startDate, end: endDate } = splitDateRange(item.dateRange);

                return (
                  <div
                    key={item.id}
                    className="px-6 sm:px-8 py-6 flex flex-col md:flex-row md:items-start justify-between gap-6 hover:bg-[#FCFBF7]/70 transition-colors"
                  >
                    <div className="min-w-0 flex-1 max-w-3xl space-y-2.5">
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#005940] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#141816] leading-relaxed">
                        &ldquo;{item.feedback}&rdquo;
                      </p>
                      <p className="text-xs font-medium text-[#5A5445]">— {item.client}</p>
                    </div>

                    <div className="md:text-right shrink-0 space-y-1.5 min-w-[235px]">
                      <div className="inline-flex items-center md:justify-end gap-1.5">
                        <span
                          className="inline-flex items-center gap-0.5"
                          aria-label={`${item.rating.toFixed(2)} out of 5 stars`}
                        >
                          {[1, 2, 3, 4, 5].map((starIndex) => (
                            <Star
                              key={starIndex}
                              className={`w-4 h-4 ${
                                starIndex <= filledStars
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </span>
                        <span className="font-mono text-sm font-bold text-[#0A0C0B] tabular-nums">
                          {formatNumber(item.rating.toFixed(2))}
                        </span>
                      </div>

                      {item.billingType === 'fixed' ? (
                        <p className="text-sm text-[#3E4642]">
                          <span className="font-bold text-[#0A0C0B]">
                            {t('ফিক্সড-প্রাইস প্রজেক্ট', 'Fixed-price')}
                          </span>
                        </p>
                      ) : (
                        <>
                          {computedHours !== undefined && (
                            <p className="text-sm text-[#2E3531] tabular-nums">
                              <span className="font-bold text-[#0A0C0B]">
                                {formatNumber(computedHours)}
                              </span>{' '}
                              {t('ঘণ্টা কাজ করেছেন', 'hours worked')}
                            </p>
                          )}
                          <p className="text-sm text-[#2E3531] tabular-nums">
                            <span className="font-bold text-[#0A0C0B]">
                              {formatTaka(computedRate)}
                            </span>{' '}
                            {t('/ প্রতি ঘণ্টার দাম', '/ hr')}
                          </p>
                        </>
                      )}

                      <p className="text-sm text-[#2E3531] tabular-nums">
                        <span className="font-bold text-[#0A0C0B]">
                          {item.earnedAmount ? formatTaka(item.earnedAmount) : formatNumber(item.earnings)}
                        </span>{' '}
                        {t('মোট আয়', 'total earned')}
                      </p>

                      <div className="pt-1.5 mt-1 border-t border-[#EFECE1] space-y-0.5 text-xs text-[#545D58]">
                        <p>
                          <span className="font-semibold text-[#0A0C0B]">
                            {t('কাজ শুরুর তারিখ:', 'Start date:')}
                          </span>{' '}
                          {startDate}
                        </p>
                        <p>
                          <span className="font-semibold text-[#0A0C0B]">
                            {t('কাজ সম্পন্ন তারিখ:', 'Completed date:')}
                          </span>{' '}
                          {endDate}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Invite Modal */}
      {showInvite && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#D8DFDA] rounded-lg max-w-lg w-full">
            <div className="px-6 py-4 border-b border-[#D8DFDA] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                {t(`${profile.displayName}-কে ইনভাইট করুন`, `Invite ${profile.displayName}`)}
              </h2>
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                aria-label="Close modal"
                className="p-1.5 text-[#4A524D] hover:text-[#0A0C0B] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSendInvite(e)} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                  {t('প্রজেক্ট বা কাজের শিরোনাম', 'Project or role title')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={inviteJobTitle}
                  onChange={(e) => setInviteJobTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                  {t('ইনভাইটেশন বার্তা', 'Invitation message')}
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={1500}
                  rows={4}
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E8EEEA]">
                <button
                  type="button"
                  onClick={() => setShowInvite(false)}
                  className="px-4 py-2 text-sm font-medium text-[#141816] hover:bg-[#EDF1EE] rounded-lg cursor-pointer"
                >
                  {t('বাতিল', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {sending ? t('পাঠানো হচ্ছে...', 'Sending...') : t('ইনভাইট পাঠান', 'Send Invitation')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
