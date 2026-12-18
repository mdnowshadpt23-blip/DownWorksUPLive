import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Briefcase,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Lock,
  LogOut,
  RefreshCw,
  Save,
  Search,
  Shield,
  Sliders,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { SUPER_ADMIN_EMAIL, useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import {
  SCHEMA_LIMITS,
  type AdminOverviewData,
  type AnnouncementTone,
  type AppRoute,
  type AvailabilityOption,
  type InvitationStatus,
  type JobStatus,
  type ProposalStatus,
  type WorkspaceRole,
} from '../types/marketplace';

interface SuperAdminDashboardPageProps {
  onNavigate: (route: AppRoute, id?: string) => void;
}

type AdminTab = 'overview' | 'controls' | 'jobs' | 'talent' | 'activity' | 'users';

export function SuperAdminDashboardPage({ onNavigate }: SuperAdminDashboardPageProps) {
  const {
    authReady,
    user,
    isAdmin,
    adminChecked,
    platformSettings,
    signInWithGoogle,
    signInWithEmail,
    signOut,
    refreshEmailVerification,
    resendVerificationEmail,
    fetchAdminDashboardData,
    savePlatformSettings,
    adminUpdateJob,
    adminDeleteJob,
    adminUpdateFreelancer,
    adminDeleteFreelancer,
    adminUpdateProposalStatus,
    adminDeleteProposal,
    adminUpdateInvitationStatus,
    adminDeleteInvitation,
    adminUpdateUserRole,
    adminAddDelegatedAdmin,
    adminRemoveDelegatedAdmin,
    pushToast,
  } = useMarketplace();
  const {
    lang,
    toggleLang,
    t,
    formatTaka,
    formatBudgetRange,
    translateCategory,
    translateDuration,
  } = useLanguage();

  // Inline admin login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Admin workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [activitySubTab, setActivitySubTab] = useState<'proposals' | 'invitations'>('proposals');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);

  // Platform settings form state
  const [feePercent, setFeePercent] = useState(String(platformSettings.platformFeePercent));
  const [byoPercent, setByoPercent] = useState(String(platformSettings.byoFeePercent));
  const [allowSignups, setAllowSignups] = useState(platformSettings.allowNewSignups);
  const [allowJobPostings, setAllowJobPostings] = useState(platformSettings.allowJobPostings);
  const [bannerText, setBannerText] = useState(platformSettings.maintenanceBanner);
  const [bannerTone, setBannerTone] = useState<AnnouncementTone>(platformSettings.announcementTone);
  const [supportLabel, setSupportLabel] = useState(platformSettings.supportContactLabel);
  const [supportNumber, setSupportNumber] = useState(platformSettings.supportContactNumber);
  const [supportNote, setSupportNote] = useState(platformSettings.supportContactNote);
  const [savingSettings, setSavingSettings] = useState(false);

  // Delegated admin form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);

  // Rate edit cache per freelancer id
  const [rateDrafts, setRateDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    setFeePercent(String(platformSettings.platformFeePercent));
    setByoPercent(String(platformSettings.byoFeePercent));
    setAllowSignups(platformSettings.allowNewSignups);
    setAllowJobPostings(platformSettings.allowJobPostings);
    setBannerText(platformSettings.maintenanceBanner);
    setBannerTone(platformSettings.announcementTone);
    setSupportLabel(platformSettings.supportContactLabel);
    setSupportNumber(platformSettings.supportContactNumber);
    setSupportNote(platformSettings.supportContactNote);
  }, [platformSettings]);

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    setLoadError('');
    try {
      const result = await fetchAdminDashboardData();
      if (result) {
        setData(result);
        const drafts: Record<string, string> = {};
        for (const fl of result.freelancers) {
          drafts[fl.id] = String(fl.hourlyRate);
        }
        setRateDrafts(drafts);
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : t(
              'লাইভ অ্যাডমিন তথ্য লোড করা যায়নি। অনুগ্রহ করে রিফ্রেশ করুন।',
              'Could not load live admin records. Please refresh.'
            )
      );
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin, fetchAdminDashboardData, t]);

  useEffect(() => {
    if (isAdmin) {
      void loadData();
    }
  }, [isAdmin, loadData]);

  const handleAdminEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await signInWithEmail(loginEmail, loginPassword);
      if (!res.ok && res.error) {
        setLoginError(res.error);
      }
    } finally {
      setLoggingIn(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await savePlatformSettings({
        platformFeePercent: Number(feePercent),
        byoFeePercent: Number(byoPercent),
        allowNewSignups: allowSignups,
        allowJobPostings,
        maintenanceBanner: bannerText,
        announcementTone: bannerTone,
        supportContactLabel: supportLabel,
        supportContactNumber: supportNumber,
        supportContactNote: supportNote,
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingAdmin(true);
    try {
      const ok = await adminAddDelegatedAdmin(newAdminUid, newAdminName);
      if (ok) {
        setNewAdminUid('');
        setNewAdminName('');
        await loadData();
      }
    } finally {
      setAddingAdmin(false);
    }
  };

  const copyUid = (uidVal: string) => {
    void navigator.clipboard?.writeText(uidVal);
    setCopiedUid(uidVal);
    pushToast('info', t('ইউজার UID ক্লিপবোর্ডে কপি হয়েছে।', 'User UID copied to clipboard.'));
    window.setTimeout(() => setCopiedUid(null), 2000);
  };

  // --- Gate 1: Loading auth / admin check ---
  if (!authReady || (user && !adminChecked)) {
    return (
      <div className="min-h-screen bg-[#004432] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <Shield className="w-7 h-7 text-[#F42A41] mx-auto" />
          <p className="font-mono text-xs text-zinc-300">
            {t('সুপার অ্যাডমিন অনুমতি যাচাই করা হচ্ছে...', 'Verifying Super Admin clearance...')}
          </p>
        </div>
      </div>
    );
  }

  // --- Gate 2: Not signed in ---
  if (!user) {
    return (
      <div className="min-h-screen bg-[#004432] text-white flex flex-col justify-between p-6">
        <div className="max-w-md w-full mx-auto my-auto bg-[#00553F] border border-white/15 border-t-4 border-t-[#D92338] rounded-lg p-8 space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-semibold text-[#FF7A89]">
                {t('DownWorksUp · সংরক্ষিত রুট', 'DownWorksUp · Restricted Route')}
              </p>
              <h1 className="font-display text-2xl font-bold tracking-tight mt-1">
                {t('সুপার অ্যাডমিন সাইন ইন', 'Super Admin Sign In')}
              </h1>
            </div>
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-md shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>
          </div>
          <p className="text-sm text-[#D6E8E0] -mt-3">
            {t(
              'সম্পূর্ণ ওয়েবসাইট নিয়ন্ত্রণ, ইউজার, জব ও ট্যালেন্ট মডারেশন পরিচালনা করতে অনুমোদিত সুপার অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন ইন করুন।',
              'Sign in with an authorized Super Admin account to manage global site controls, users, jobs, and talent moderation.'
            )}
          </p>

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-2.5 px-4 text-sm font-medium text-[#0A0C0B] bg-white hover:bg-zinc-100 rounded-md transition-colors cursor-pointer"
          >
            {t('গুগল দিয়ে চালিয়ে যান', 'Continue with Google')}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[#00553F] px-3 text-[#B7D6C8]">
                {t('অথবা অ্যাডমিন ইমেইল লগইন', 'or admin email login')}
              </span>
            </div>
          </div>

          {loginError && (
            <div className="p-3 rounded-md bg-red-950/60 border border-red-500/30 text-xs text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleAdminEmailLogin(e)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#D6E8E0] mb-1.5">
                {t('অ্যাডমিন ইমেইল', 'Admin email')}
              </label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@domain.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#004432] border border-white/15 rounded-md text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#F42A41]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#D6E8E0] mb-1.5">
                {t('পাসওয়ার্ড', 'Password')}
              </label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder={t('পাসওয়ার্ড লিখুন', 'Enter password')}
                className="w-full px-3.5 py-2.5 text-sm bg-[#004432] border border-white/15 rounded-md text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#F42A41]"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#D92338] hover:bg-[#B81B2E] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
            >
              {loggingIn
                ? t('যাচাই হচ্ছে...', 'Authenticating...')
                : t('কন্ট্রোল সেন্টারে সাইন ইন করুন', 'Sign In to Control Center')}
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-[#D6E8E0] hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t('DownWorksUp মার্কেটপ্লেসে ফিরে যান', 'Return to DownWorksUp Marketplace')}
          </button>
        </div>
      </div>
    );
  }

  // --- Gate 3: Signed in but unverified email ---
  if (!user.emailVerified) {
    return (
      <div className="min-h-screen bg-[#004432] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#00553F] border border-white/10 rounded-lg p-8 space-y-5">
          <div className="flex items-center justify-between">
            <Lock className="w-7 h-7 text-[#F42A41]" />
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-md cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>
          </div>
          <div>
            <h1 className="font-display text-xl font-bold">
              {t('ইমেইল ভেরিফিকেশন প্রয়োজন', 'Email verification required')}
            </h1>
            <p className="text-sm text-[#D6E8E0] mt-1.5 leading-relaxed">
              {t(
                'সুপার অ্যাডমিন সুবিধার জন্য ভেরিফাইড ইমেইল প্রয়োজন। অনুগ্রহ করে প্রথমে এই ইমেইল ভেরিফাই করুন:',
                'Super Admin privileges require a verified email address. Please verify'
              )}{' '}
              <span className="font-mono text-white">{user.email}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void refreshEmailVerification()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
            >
              {t('ভেরিফাই করেছি', 'I Have Verified')}
            </button>
            <button
              type="button"
              onClick={() => void resendVerificationEmail()}
              className="px-4 py-2 text-sm font-medium text-zinc-200 border border-white/15 hover:bg-white/5 rounded-md cursor-pointer"
            >
              {t('আবার ইমেইল পাঠান', 'Resend Email')}
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-3 py-2 text-xs text-[#D6E8E0] hover:text-white cursor-pointer"
            >
              {t('সাইন আউট', 'Sign Out')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Gate 4: Signed in & verified, but NOT Super Admin ---
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#004432] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#00553F] border border-white/10 rounded-lg p-8 space-y-5">
          <div className="flex items-center justify-between">
            <Lock className="w-7 h-7 text-red-400" />
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-md cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>
          </div>
          <div>
            <p className="font-mono text-xs text-red-300">
              {t('৪০৩ · প্রবেশাধিকার সংরক্ষিত', '403 · Access Restricted')}
            </p>
            <h1 className="font-display text-2xl font-bold mt-1">
              {t('সুপার অ্যাডমিন অনুমতি প্রয়োজন', 'Super Admin Clearance Required')}
            </h1>
            <p className="text-sm text-[#D6E8E0] mt-2 leading-relaxed">
              {t('আপনি বর্তমানে সাইন ইন আছেন:', 'You are currently signed in as')}{' '}
              <span className="font-mono text-white">{user.email}</span>
              {t(
                ', যার DownWorksUp-এ সুপার অ্যাডমিন অনুমতি নেই।',
                ', which does not hold Super Admin permissions on DownWorksUp.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void signOut()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md cursor-pointer"
            >
              {t('সাইন আউট ও অ্যাকাউন্ট পরিবর্তন', 'Sign Out & Switch Account')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-4 py-2 text-sm font-medium text-zinc-200 border border-white/15 hover:bg-white/5 rounded-md cursor-pointer"
            >
              {t('হোমে ফিরে যান', 'Return Home')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Verified Super Admin Dashboard ---
  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredJobs = (data?.jobs ?? []).filter((j) =>
    normalizedSearch
      ? j.title.toLowerCase().includes(normalizedSearch) ||
        j.clientName.toLowerCase().includes(normalizedSearch) ||
        j.category.toLowerCase().includes(normalizedSearch)
      : true
  );

  const filteredFreelancers = (data?.freelancers ?? []).filter((f) =>
    normalizedSearch
      ? f.displayName.toLowerCase().includes(normalizedSearch) ||
        f.title.toLowerCase().includes(normalizedSearch) ||
        f.category.toLowerCase().includes(normalizedSearch)
      : true
  );

  const filteredUsers = (data?.users ?? []).filter((u) =>
    normalizedSearch
      ? u.displayName.toLowerCase().includes(normalizedSearch) ||
        u.id.toLowerCase().includes(normalizedSearch) ||
        u.activeRole.toLowerCase().includes(normalizedSearch)
      : true
  );

  const filteredProposals = (data?.proposals ?? []).filter((p) =>
    normalizedSearch
      ? p.jobTitle.toLowerCase().includes(normalizedSearch) ||
        p.freelancerName.toLowerCase().includes(normalizedSearch) ||
        p.status.toLowerCase().includes(normalizedSearch)
      : true
  );

  const filteredInvitations = (data?.invitations ?? []).filter((inv) =>
    normalizedSearch
      ? inv.jobTitle.toLowerCase().includes(normalizedSearch) ||
        inv.clientName.toLowerCase().includes(normalizedSearch) ||
        inv.recipientName.toLowerCase().includes(normalizedSearch)
      : true
  );

  const navItems: { id: AdminTab; label: string; icon: typeof Shield; count?: number }[] = [
    { id: 'overview', label: t('ওভারভিউ', 'Overview'), icon: Shield },
    { id: 'controls', label: t('প্ল্যাটফর্ম কন্ট্রোল', 'Platform Controls'), icon: Sliders },
    {
      id: 'jobs',
      label: t('জব মডারেশন', 'Jobs Moderation'),
      icon: Briefcase,
      count: data?.jobs.length,
    },
    {
      id: 'talent',
      label: t('ট্যালেন্ট ডিরেক্টরি', 'Talent Directory'),
      icon: UserCheck,
      count: data?.freelancers.length,
    },
    {
      id: 'activity',
      label: t('প্রস্তাবনা ও আমন্ত্রণ', 'Proposals & Invites'),
      icon: FileText,
      count: (data?.proposals.length ?? 0) + (data?.invitations.length ?? 0),
    },
    {
      id: 'users',
      label: t('ইউজার ও অ্যাডমিন', 'Users & Admins'),
      icon: Users,
      count: data?.users.length,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#0A0C0B] flex flex-col">
      {/* Super Admin Top Command Bar */}
      <header className="sticky top-0 z-40 bg-[#004432] text-white border-b-2 border-[#D92338]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Shield className="w-5 h-5 text-[#F42A41] shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-base font-bold leading-tight truncate">
                DownWorks<span className="text-[#FF5A6B]">Up</span> ·{' '}
                {t('সুপার অ্যাডমিন', 'Super Admin')}
              </p>
              <p className="font-mono text-[11px] text-[#B7D6C8] truncate">
                {user.email} · {t('পূর্ণ প্ল্যাটফর্ম নিয়ন্ত্রণ', 'Full Platform Control')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t('ইংরেজি ভাষায় পরিবর্তন করুন', 'Switch to Bangla')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-md cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'EN' : 'বাংলা'}
            </button>
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#D6E8E0] bg-white/10 hover:bg-white/15 rounded-md cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{t('রিফ্রেশ', 'Refresh')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t('মার্কেটপ্লেস', 'Marketplace')}
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label={t('সাইন আউট', 'Sign out')}
              className="p-2 text-zinc-300 hover:text-white hover:bg-white/10 rounded-md cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Body */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Dark Architectural Sidebar */}
          <aside className="lg:col-span-3 space-y-5">
            <div className="bg-[#004432] text-white rounded-lg p-4 space-y-1">
              <p className="px-3 py-1.5 font-mono text-[11px] text-[#FF7A89]">
                {t('মেইন অ্যাডমিন কনসোল', 'Main Admin Console')}
              </p>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSearchTerm('');
                      setConfirmDeleteKey(null);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#D92338] text-white'
                        : 'text-[#D6E8E0] hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          active ? 'text-white/90' : 'text-zinc-400'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="bg-white border border-[#D8DFDA] rounded-lg p-5 space-y-3">
              <h2 className="font-display text-sm font-bold text-[#0A0C0B]">
                {t('লাইভ প্ল্যাটফর্ম নীতিমালা', 'Live Platform Policy')}
              </h2>
              <dl className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-[#2E3531]">{t('সার্ভিস ফি', 'Service Fee')}</dt>
                  <dd className="font-mono font-semibold text-[#0A0C0B] tabular-nums">
                    {platformSettings.platformFeePercent}%
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#2E3531]">{t('বিওয়াইও সোর্সিং ফি', 'BYO Sourcing Fee')}</dt>
                  <dd className="font-mono font-semibold text-[#0A0C0B] tabular-nums">
                    {platformSettings.byoFeePercent}%
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#2E3531]">{t('নতুন সাইন আপ', 'New Signups')}</dt>
                  <dd
                    className={`font-medium ${
                      platformSettings.allowNewSignups ? 'text-[#00503A]' : 'text-[#D92338]'
                    }`}
                  >
                    {platformSettings.allowNewSignups ? t('চালু', 'Open') : t('স্থগিত', 'Paused')}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#2E3531]">{t('জব পোস্ট', 'Job Postings')}</dt>
                  <dd
                    className={`font-medium ${
                      platformSettings.allowJobPostings ? 'text-[#00503A]' : 'text-[#D92338]'
                    }`}
                  >
                    {platformSettings.allowJobPostings ? t('চালু', 'Open') : t('স্থগিত', 'Paused')}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>

          {/* Main Operational Viewport */}
          <main className="lg:col-span-9 space-y-6">
            {loadError && (
              <div className="bg-[#FDF0F1] border border-[#D92338]/30 rounded-lg p-4 flex items-center justify-between gap-4 text-xs text-[#9B1626]">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D92338]" />
                  <span>{loadError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void loadData()}
                  className="px-3 py-1.5 font-semibold text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md shrink-0 cursor-pointer"
                >
                  {t('আবার চেষ্টা করুন', 'Retry')}
                </button>
              </div>
            )}

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <>
                <div>
                  <p className="text-xs text-[#2E3531]">
                    {t('সুপার অ্যাডমিন / সিস্টেম লেজার', 'Super Admin / System Ledger')}
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight mt-0.5">
                    {t('ওয়েবসাইট কমান্ড সেন্টার', 'Website Command Center')}
                  </h1>
                </div>

                {/* 6-Metric KPI Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 border border-[#D8DFDA] rounded-lg overflow-hidden gap-px bg-[#D8DFDA]">
                  {[
                    {
                      label: t('নিবন্ধিত ইউজার', 'Registered Users'),
                      value: data?.users.length ?? 0,
                    },
                    {
                      label: t('লাইভ ক্লায়েন্ট জব', 'Live Client Jobs'),
                      value: data?.jobs.length ?? 0,
                      sub: `${data?.jobs.filter((j) => j.status === 'open').length ?? 0} ${t('টি খোলা', 'open')}`,
                    },
                    {
                      label: t('বিশেষজ্ঞ প্রোফাইল', 'Specialist Profiles'),
                      value: data?.freelancers.length ?? 0,
                      sub: `${data?.freelancers.filter((f) => f.isPublic).length ?? 0} ${t('টি পাবলিক', 'public')}`,
                    },
                    {
                      label: t('জমা দেওয়া প্রস্তাবনা', 'Submitted Proposals'),
                      value: data?.proposals.length ?? 0,
                      sub: `${data?.proposals.filter((p) => p.status === 'hired').length ?? 0} ${t('জন নিয়োগপ্রাপ্ত', 'hired')}`,
                    },
                    {
                      label: t('ক্লায়েন্ট আমন্ত্রণ', 'Client Invitations'),
                      value: data?.invitations.length ?? 0,
                      sub: `${data?.invitations.filter((i) => i.status === 'pending').length ?? 0} ${t('টি অপেক্ষমাণ', 'pending')}`,
                    },
                    {
                      label: t('সক্রিয় প্ল্যাটফর্ম ফি', 'Active Platform Fee'),
                      value: `${platformSettings.platformFeePercent}%`,
                      sub: `${t('বিওয়াইও ফি', 'BYO fee')} ${platformSettings.byoFeePercent}%`,
                    },
                  ].map((metric) => (
                    <div key={metric.label} className="bg-white p-5">
                      <p className="text-xs text-[#2E3531]">{metric.label}</p>
                      <p className="font-mono text-2xl font-semibold text-[#0A0C0B] tabular-nums mt-1">
                        {metric.value}
                      </p>
                      {metric.sub && (
                        <p className="text-xs text-[#4A524D] mt-0.5 tabular-nums">{metric.sub}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="bg-white border border-[#D8DFDA] rounded-lg p-6 space-y-3">
                    <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                      {t('গ্লোবাল সাইট কন্ট্রোল', 'Global Site Controls')}
                    </h2>
                    <p className="text-sm text-[#2E3531] leading-relaxed">
                      {t(
                        'মার্কেটপ্লেস কমিশন হার নির্ধারণ করুন, নতুন সাইন আপ বা জব পোস্ট স্থগিত/চালু করুন অথবা সম্পূর্ণ সাইটে ঘোষণা ব্যানার প্রকাশ করুন।',
                        'Adjust marketplace commission rates, pause or resume public signups and job postings, or broadcast a sitewide announcement banner.'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('controls')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#006A4E] hover:underline cursor-pointer"
                    >
                      {t('প্ল্যাটফর্ম কন্ট্রোল খুলুন', 'Open Platform Controls')}
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="bg-white border border-[#D8DFDA] rounded-lg p-6 space-y-3">
                    <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                      {t('মার্কেটপ্লেস মডারেশন ও রোল', 'Marketplace Moderation & Roles')}
                    </h2>
                    <p className="text-sm text-[#2E3531] leading-relaxed">
                      {t(
                        'প্রতিটি লাইভ জব পোস্ট, ফ্রিল্যান্সার তালিকা, প্রস্তাবনা, আমন্ত্রণ, ইউজার রোল এবং সহকারী অ্যাডমিন অ্যাকাউন্ট পরিচালনা করুন।',
                        'Inspect and moderate every live job posting, freelancer listing, proposal, invitation, user workspace role, and delegated admin account.'
                      )}
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setActiveTab('jobs')}
                        className="text-sm font-semibold text-[#006A4E] hover:underline cursor-pointer"
                      >
                        {t('জব মডারেশন', 'Moderate Jobs')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('users')}
                        className="text-sm font-semibold text-[#006A4E] hover:underline cursor-pointer"
                      >
                        {t('ইউজার ও অ্যাডমিন পরিচালনা', 'Manage Users & Admins')}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: PLATFORM CONTROLS */}
            {activeTab === 'controls' && (
              <section className="bg-white border border-[#D8DFDA] rounded-lg">
                <div className="px-6 py-5 border-b border-[#D8DFDA]">
                  <p className="text-xs text-[#2E3531]">
                    {t('গ্লোবাল কনফিগারেশন', 'Global Configuration')}
                  </p>
                  <h1 className="font-display text-xl font-bold text-[#0A0C0B] mt-0.5">
                    {t('প্ল্যাটফর্ম কন্ট্রোল ও ফি নীতিমালা', 'Platform Controls & Fee Policy')}
                  </h1>
                  <p className="text-sm text-[#2E3531] mt-1">
                    {t(
                      'এখানে সংরক্ষিত পরিবর্তনসমূহ সরাসরি ফায়ারস্টোরে সিঙ্ক হয়ে সম্পূর্ণ DownWorksUp-এ তাৎক্ষণিকভাবে কার্যকর হয়।',
                      'Changes saved here sync to Firestore and apply immediately across DownWorksUp.'
                    )}
                  </p>
                </div>

                <form onSubmit={(e) => void handleSaveSettings(e)} className="p-6 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                        {t('প্ল্যাটফর্ম সার্ভিস ফি (০–৫০%)', 'Platform Service Fee (0–50%)')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        step={0.5}
                        required
                        value={feePercent}
                        onChange={(e) => setFeePercent(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                      />
                      <p className="text-xs text-[#2E3531] mt-1">
                        {t(
                          'প্রস্তাবনার ফি হিসাব, ফ্রিল্যান্সার নিট আয়ে এবং হোমপেজে লাইভ আপডেট হবে।',
                          'Applied live to proposal fee previews, freelancer take-home rates, and homepage copy.'
                        )}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                        {t('বিওয়াইও কন্ট্রাক্টর সোর্সিং ফি (০–২৫%)', 'BYO Contractor Sourcing Fee (0–25%)')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={25}
                        step={0.5}
                        required
                        value={byoPercent}
                        onChange={(e) => setByoPercent(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                      />
                      <p className="text-xs text-[#2E3531] mt-1">
                        {t(
                          'নিজস্ব কন্ট্রাক্টর আমন্ত্রণ (BYO) এর ক্ষেত্রে প্রযোজ্য ফি।',
                          'Fee applied to Bring-Your-Own contractor invitations.'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E8EEEA]">
                    <label className="flex items-start gap-3 p-4 rounded-lg border border-[#D8DFDA] cursor-pointer hover:bg-[#F3F8F5]">
                      <input
                        type="checkbox"
                        checked={allowSignups}
                        onChange={(e) => setAllowSignups(e.target.checked)}
                        className="mt-1 accent-[#006A4E]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#0A0C0B]">
                          {t('নতুন অ্যাকাউন্ট সাইন আপ চালু রাখুন', 'Allow new account signups')}
                        </p>
                        <p className="text-xs text-[#2E3531] mt-0.5">
                          {t(
                            'নতুন ইমেইল রেজিস্ট্রেশন সাময়িকভাবে বন্ধ করতে টিক তুলে দিন।',
                            'Uncheck to temporarily pause new email registrations across the site.'
                          )}
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-3 p-4 rounded-lg border border-[#D8DFDA] cursor-pointer hover:bg-[#F3F8F5]">
                      <input
                        type="checkbox"
                        checked={allowJobPostings}
                        onChange={(e) => setAllowJobPostings(e.target.checked)}
                        className="mt-1 accent-[#006A4E]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#0A0C0B]">
                          {t('নতুন জব পোস্ট চালু রাখুন', 'Allow new job postings')}
                        </p>
                        <p className="text-xs text-[#2E3531] mt-0.5">
                          {t(
                            'রক্ষণাবেক্ষণের সময় নতুন জব পোস্ট স্থগিত রাখতে টিক তুলে দিন।',
                            'Uncheck to freeze new client job brief creation during maintenance.'
                          )}
                        </p>
                      </div>
                    </label>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-[#E8EEEA]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="block text-sm font-medium text-[#0A0C0B]">
                        {t(
                          'সাইটজুড়ে ঘোষণা / মেইনটেন্যান্স ব্যানার (ঐচ্ছিক)',
                          'Sitewide announcement / maintenance banner (optional)'
                        )}
                      </label>
                      <div className="flex items-center gap-1 p-1 bg-[#EDF1EE] rounded-md">
                        {(['info', 'warning'] as const).map((tone) => (
                          <button
                            key={tone}
                            type="button"
                            onClick={() => setBannerTone(tone)}
                            className={`px-3 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                              bannerTone === tone
                                ? 'bg-[#004432] text-white'
                                : 'text-[#2E3531] hover:text-[#0A0C0B]'
                            }`}
                          >
                            {tone === 'info' ? t('তথ্য', 'Info') : t('সতর্কতা', 'Warning')}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={240}
                      value={bannerText}
                      onChange={(e) => setBannerText(e.target.value)}
                      placeholder={t(
                        'ব্যানার লুকাতে ফাঁকা রাখুন, অথবা প্রতিটি পাতার শীর্ষে দেখানোর জন্য বার্তা লিখুন...',
                        'Leave blank to hide banner, or enter a message displayed at the top of every page...'
                      )}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                    <div className="flex items-center justify-between text-xs text-[#2E3531]">
                      <span className="font-mono tabular-nums">{bannerText.length}/240</span>
                      {bannerText && (
                        <button
                          type="button"
                          onClick={() => setBannerText('')}
                          className="text-[#D92338] hover:underline cursor-pointer"
                        >
                          {t('ব্যানার টেক্সট মুছুন', 'Clear banner text')}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Client-Only Contact Us / Support Number Configuration */}
                  <div className="space-y-4 pt-4 border-t border-[#E8EEEA]">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                        {t(
                          'ক্লায়েন্ট কন্টাক্ট আস / হোয়াটসঅ্যাপ সাপোর্ট নম্বর',
                          'Client Contact Us / WhatsApp Support Number'
                        )}
                      </h2>
                      <p className="text-xs text-[#2E3531] mt-0.5">
                        {t(
                          'উপরের হেডারে থাকা "কন্টাক্ট আস" বাটনটি শুধুমাত্র ক্লায়েন্ট প্রোফাইলে দৃশ্যমান (ফ্রিল্যান্সাররা দেখতে পারবে না)। এখান থেকে নম্বর ও লেখা পরিবর্তন করুন।',
                          'The header "Contact Us" button is visible exclusively to Client profiles (hidden from Freelancers). Set the label, WhatsApp/phone number, and helper note here.'
                        )}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                          {t('লেবেল (যেমন: হোয়াটসঅ্যাপ নম্বর)', 'Contact Label (e.g. WhatsApp Number)')}
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={supportLabel}
                          onChange={(e) => setSupportLabel(e.target.value)}
                          placeholder={t('হোয়াটসঅ্যাপ / সাপোর্ট নম্বর', 'WhatsApp / Support Number')}
                          className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                          {t('যোগাযোগের নম্বর (হোয়াটসঅ্যাপ / ফোন)', 'Contact Number (WhatsApp / Phone)')}
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={supportNumber}
                          onChange={(e) => setSupportNumber(e.target.value)}
                          placeholder="+880 17XX-XXXXXX"
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                        {t('কন্টাক্ট আস বার্তা (ঐচ্ছিক)', 'Support Message (optional)')}
                      </label>
                      <input
                        type="text"
                        maxLength={240}
                        value={supportNote}
                        onChange={(e) => setSupportNote(e.target.value)}
                        placeholder={t(
                          'যেকোনো সমস্যা বা প্রজেক্ট সহায়তার জন্য আমাদের সাথে সরাসরি যোগাযোগ করুন।',
                          'Contact us directly if you experience any issue or need assistance.'
                        )}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#D8DFDA]">
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      {savingSettings
                        ? t('সংরক্ষণ হচ্ছে...', 'Saving Controls...')
                        : t('গ্লোবাল কন্ট্রোল সংরক্ষণ করুন', 'Save Global Controls')}
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* TAB 3: JOBS MODERATION */}
            {activeTab === 'jobs' && (
              <section className="bg-white border border-[#D8DFDA] rounded-lg">
                <div className="px-6 py-4 border-b border-[#D8DFDA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-lg font-bold text-[#0A0C0B]">
                      {t('লাইভ জব পোস্টসমূহ', 'Live Job Postings')} ({filteredJobs.length})
                    </h1>
                    <p className="text-xs text-[#2E3531]">
                      {t(
                        'জবের অবস্থা পরিবর্তন করুন, পাবলিক দৃশ্যমানতা নিয়ন্ত্রণ করুন অথবা তালিকা থেকে স্থায়ীভাবে মুছুন।',
                        'Override job status, toggle public visibility, or permanently remove listings.'
                      )}
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#4A524D] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={t('জব খুঁজুন...', 'Filter jobs...')}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                </div>

                {filteredJobs.length === 0 ? (
                  <div className="p-8 text-sm text-[#2E3531]">
                    {t(
                      'ফিল্টারের সাথে মিলে এমন কোনো লাইভ ফায়ারস্টোর জব পোস্ট পাওয়া যায়নি।',
                      'No live Firestore job postings match your filter yet.'
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-[#D8DFDA]">
                    {filteredJobs.map((job) => {
                      const delKey = `job:${job.id}`;
                      return (
                        <div
                          key={job.id}
                          className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-[#2E3531]">
                              {job.clientName} · {translateCategory(job.category)} ·{' '}
                              <span className="font-mono tabular-nums">
                                {formatBudgetRange(job.budgetMin, job.budgetMax, job.budgetType)}
                              </span>
                            </p>
                            <button
                              type="button"
                              onClick={() => onNavigate('job-detail', job.id)}
                              className="font-display text-sm font-bold text-[#0A0C0B] hover:text-[#006A4E] text-left cursor-pointer mt-0.5"
                            >
                              {job.title}
                            </button>
                            <p className="font-mono text-[11px] text-[#4A524D] mt-0.5">
                              ID: {job.id} · {job.isPublic ? t('পাবলিক', 'Public') : t('লুকানো', 'Hidden')}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <select
                              aria-label={`Override status for ${job.title}`}
                              value={job.status}
                              onChange={async (e) => {
                                const nextStatus = e.target.value as JobStatus;
                                const ok = await adminUpdateJob(job.id, nextStatus, job.isPublic);
                                if (ok) await loadData();
                              }}
                              className="text-xs font-medium bg-white border border-[#D8DFDA] rounded-md px-2.5 py-1.5 cursor-pointer"
                            >
                              <option value="open">{t('খোলা', 'Open')}</option>
                              <option value="in_progress">{t('চলমান', 'In Progress')}</option>
                              <option value="closed">{t('বন্ধ', 'Closed')}</option>
                            </select>

                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await adminUpdateJob(job.id, job.status, !job.isPublic);
                                if (ok) await loadData();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#D8DFDA] hover:bg-[#F6F7F5] rounded-md cursor-pointer"
                            >
                              {job.isPublic ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" /> {t('লুকান', 'Hide')}
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" /> {t('দেখান', 'Show')}
                                </>
                              )}
                            </button>

                            {confirmDeleteKey === delKey ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await adminDeleteJob(job.id);
                                    setConfirmDeleteKey(null);
                                    if (ok) await loadData();
                                  }}
                                  className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md cursor-pointer"
                                >
                                  {t('নিশ্চিত করুন', 'Confirm')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="px-2 py-1.5 text-xs text-[#2E3531] hover:text-[#0A0C0B] cursor-pointer"
                                >
                                  {t('বাতিল', 'Cancel')}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(delKey)}
                                className="p-1.5 text-[#D92338] hover:bg-[#FDF0F1] rounded-md cursor-pointer"
                                aria-label={`Delete ${job.title}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 4: TALENT MODERATION */}
            {activeTab === 'talent' && (
              <section className="bg-white border border-[#D8DFDA] rounded-lg">
                <div className="px-6 py-4 border-b border-[#D8DFDA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-lg font-bold text-[#0A0C0B]">
                      {t('প্রকাশিত বিশেষজ্ঞগণ', 'Published Specialists')} ({filteredFreelancers.length})
                    </h1>
                    <p className="text-xs text-[#2E3531]">
                      {t(
                        'দৃশ্যমানতা, ঘণ্টাপ্রতি রেট (৳), সময়সূচি নিয়ন্ত্রণ করুন অথবা ফ্রিল্যান্সার প্রোফাইল মুছুন।',
                        'Control visibility, hourly rates (৳), availability, or remove freelancer listings.'
                      )}
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#4A524D] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={t('বিশেষজ্ঞ খুঁজুন...', 'Filter specialists...')}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                </div>

                {filteredFreelancers.length === 0 ? (
                  <div className="p-8 text-sm text-[#2E3531]">
                    {t(
                      'কোনো লাইভ ফায়ারস্টোর ফ্রিল্যান্সার প্রোফাইল পাওয়া যায়নি।',
                      'No live Firestore freelancer profiles found.'
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-[#D8DFDA]">
                    {filteredFreelancers.map((fl) => {
                      const delKey = `fl:${fl.id}`;
                      return (
                        <div
                          key={fl.id}
                          className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#2E3531]">
                              <span className="font-semibold text-[#0A0C0B]">{fl.displayName}</span>
                              <span>·</span>
                              <span>{translateCategory(fl.category)}</span>
                              <span>·</span>
                              <span>{fl.isPublic ? t('পাবলিক', 'Public') : t('লুকানো', 'Hidden')}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onNavigate('freelancer-profile', fl.id)}
                              className="text-sm text-[#141816] hover:text-[#006A4E] text-left cursor-pointer mt-0.5"
                            >
                              {fl.title}
                            </button>
                            <p className="font-mono text-[11px] text-[#4A524D] mt-0.5">
                              UID: {fl.ownerId}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={SCHEMA_LIMITS.RATE_MIN}
                                max={SCHEMA_LIMITS.RATE_MAX}
                                value={rateDrafts[fl.id] ?? String(fl.hourlyRate)}
                                onChange={(e) =>
                                  setRateDrafts((prev) => ({ ...prev, [fl.id]: e.target.value }))
                                }
                                aria-label={`Hourly rate for ${fl.displayName}`}
                                className="w-24 px-2 py-1.5 text-xs font-mono tabular-nums border border-[#D8DFDA] rounded-md"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await adminUpdateFreelancer(fl.id, {
                                    hourlyRate: Number(rateDrafts[fl.id] || fl.hourlyRate),
                                  });
                                  if (ok) await loadData();
                                }}
                                className="px-2 py-1.5 text-xs font-medium text-[#00503A] border border-[#D8DFDA] hover:bg-[#E8F4EF] rounded-md cursor-pointer whitespace-nowrap"
                              >
                                {t('৳/ঘণ্টা সেট', 'Set ৳/hr')}
                              </button>
                            </div>

                            <select
                              aria-label={`Availability for ${fl.displayName}`}
                              value={fl.availability}
                              onChange={async (e) => {
                                const ok = await adminUpdateFreelancer(fl.id, {
                                  availability: e.target.value as AvailabilityOption,
                                });
                                if (ok) await loadData();
                              }}
                              className="text-xs bg-white border border-[#D8DFDA] rounded-md px-2 py-1.5 cursor-pointer"
                            >
                              <option value="More than 30 hrs/week">
                                {t('৩০+ ঘণ্টা/সপ্তাহ', '>30 hrs/wk')}
                              </option>
                              <option value="Less than 30 hrs/week">
                                {t('৩০ ঘণ্টার কম/সপ্তাহ', '<30 hrs/wk')}
                              </option>
                              <option value="As needed">{t('প্রয়োজন অনুযায়ী', 'As needed')}</option>
                            </select>

                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await adminUpdateFreelancer(fl.id, {
                                  isPublic: !fl.isPublic,
                                });
                                if (ok) await loadData();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#D8DFDA] hover:bg-[#F6F7F5] rounded-md cursor-pointer"
                            >
                              {fl.isPublic ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" /> {t('লুকান', 'Hide')}
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" /> {t('প্রকাশ করুন', 'Publish')}
                                </>
                              )}
                            </button>

                            {confirmDeleteKey === delKey ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await adminDeleteFreelancer(fl.id);
                                    setConfirmDeleteKey(null);
                                    if (ok) await loadData();
                                  }}
                                  className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md cursor-pointer"
                                >
                                  {t('নিশ্চিত করুন', 'Confirm')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="px-2 py-1.5 text-xs text-[#2E3531] cursor-pointer"
                                >
                                  {t('বাতিল', 'Cancel')}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(delKey)}
                                className="p-1.5 text-[#D92338] hover:bg-[#FDF0F1] rounded-md cursor-pointer"
                                aria-label={`Delete ${fl.displayName}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 5: PROPOSALS & INVITATIONS */}
            {activeTab === 'activity' && (
              <section className="bg-white border border-[#D8DFDA] rounded-lg">
                <div className="px-6 py-4 border-b border-[#D8DFDA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 bg-[#EDF1EE] rounded-md w-fit">
                    <button
                      type="button"
                      onClick={() => setActivitySubTab('proposals')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                        activitySubTab === 'proposals'
                          ? 'bg-[#004432] text-white'
                          : 'text-[#2E3531]'
                      }`}
                    >
                      {t('প্রস্তাবনা', 'Proposals')} ({data?.proposals.length ?? 0})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivitySubTab('invitations')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-sm cursor-pointer ${
                        activitySubTab === 'invitations'
                          ? 'bg-[#004432] text-white'
                          : 'text-[#2E3531]'
                      }`}
                    >
                      {t('আমন্ত্রণ', 'Invitations')} ({data?.invitations.length ?? 0})
                    </button>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#4A524D] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={t('রেকর্ড খুঁজুন...', 'Filter records...')}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                </div>

                {activitySubTab === 'proposals' ? (
                  filteredProposals.length === 0 ? (
                    <div className="p-8 text-sm text-[#2E3531]">
                      {t('এখনো কোনো লাইভ প্রস্তাবনা জমা পড়েনি।', 'No live proposals recorded yet.')}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#D8DFDA]">
                      {filteredProposals.map((p) => {
                        const delKey = `prop:${p.id}`;
                        return (
                          <div
                            key={p.id}
                            className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs text-[#2E3531]">
                                <span className="font-semibold text-[#0A0C0B]">
                                  {p.freelancerName}
                                </span>{' '}
                                ·{' '}
                                <span className="font-mono tabular-nums">
                                  {formatTaka(p.bidAmount, { perHour: p.bidType === 'hourly' })}
                                  {p.bidType === 'fixed' ? t(' (ফিক্সড)', ' fixed') : ''}
                                </span>{' '}
                                · {translateDuration(p.estimatedDuration)}
                              </p>
                              <p className="font-display text-sm font-bold text-[#0A0C0B] mt-0.5">
                                {p.jobTitle}
                              </p>
                              <p className="text-xs text-[#2E3531] line-clamp-1 mt-0.5">
                                {p.coverLetter}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                aria-label={`Status for proposal ${p.id}`}
                                value={p.status}
                                onChange={async (e) => {
                                  const ok = await adminUpdateProposalStatus(
                                    p.id,
                                    e.target.value as ProposalStatus
                                  );
                                  if (ok) await loadData();
                                }}
                                className="text-xs bg-white border border-[#D8DFDA] rounded-md px-2.5 py-1.5 cursor-pointer"
                              >
                                <option value="submitted">{t('জমা দেওয়া হয়েছে', 'Submitted')}</option>
                                <option value="shortlisted">{t('শর্টলিস্টেড', 'Shortlisted')}</option>
                                <option value="hired">{t('নিয়োগপ্রাপ্ত', 'Hired')}</option>
                                <option value="declined">{t('প্রত্যাখ্যাত', 'Declined')}</option>
                                <option value="withdrawn">{t('প্রত্যাহারকৃত', 'Withdrawn')}</option>
                              </select>
                              {confirmDeleteKey === delKey ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const ok = await adminDeleteProposal(p.id);
                                      setConfirmDeleteKey(null);
                                      if (ok) await loadData();
                                    }}
                                    className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#D92338] rounded-md cursor-pointer"
                                  >
                                    {t('নিশ্চিত করুন', 'Confirm')}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteKey(null)}
                                    className="px-2 py-1.5 text-xs text-[#2E3531] cursor-pointer"
                                  >
                                    {t('বাতিল', 'Cancel')}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(delKey)}
                                  className="p-1.5 text-[#D92338] hover:bg-[#FDF0F1] rounded-md cursor-pointer"
                                  aria-label={t('প্রস্তাবনা মুছুন', 'Delete proposal')}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : filteredInvitations.length === 0 ? (
                  <div className="p-8 text-sm text-[#2E3531]">
                    {t('এখনো কোনো আমন্ত্রণ রেকর্ড নেই।', 'No invitations recorded yet.')}
                  </div>
                ) : (
                  <div className="divide-y divide-[#D8DFDA]">
                    {filteredInvitations.map((inv) => {
                      const delKey = `inv:${inv.id}`;
                      return (
                        <div
                          key={inv.id}
                          className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-[#2E3531]">
                              <span className="font-semibold text-[#0A0C0B]">{inv.clientName}</span>{' '}
                              → {inv.recipientName} ({inv.inviteType.toUpperCase()})
                            </p>
                            <p className="font-display text-sm font-bold text-[#0A0C0B] mt-0.5">
                              {inv.jobTitle}
                            </p>
                            <p className="text-xs text-[#2E3531] line-clamp-1 mt-0.5">
                              {inv.message}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              aria-label={`Status for invitation ${inv.id}`}
                              value={inv.status}
                              onChange={async (e) => {
                                const ok = await adminUpdateInvitationStatus(
                                  inv.id,
                                  e.target.value as InvitationStatus
                                );
                                if (ok) await loadData();
                              }}
                              className="text-xs bg-white border border-[#D8DFDA] rounded-md px-2.5 py-1.5 cursor-pointer"
                            >
                              <option value="pending">{t('অপেক্ষমাণ', 'Pending')}</option>
                              <option value="accepted">{t('গৃহীত', 'Accepted')}</option>
                              <option value="declined">{t('প্রত্যাখ্যাত', 'Declined')}</option>
                              <option value="revoked">{t('বাতিল', 'Revoked')}</option>
                            </select>
                            {confirmDeleteKey === delKey ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await adminDeleteInvitation(inv.id);
                                    setConfirmDeleteKey(null);
                                    if (ok) await loadData();
                                  }}
                                  className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#D92338] rounded-md cursor-pointer"
                                >
                                  {t('নিশ্চিত করুন', 'Confirm')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="px-2 py-1.5 text-xs text-[#2E3531] cursor-pointer"
                                >
                                  {t('বাতিল', 'Cancel')}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(delKey)}
                                className="p-1.5 text-[#D92338] hover:bg-[#FDF0F1] rounded-md cursor-pointer"
                                aria-label={t('আমন্ত্রণ মুছুন', 'Delete invitation')}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 6: USERS & ADMIN ACCESS */}
            {activeTab === 'users' && (
              <div className="space-y-6">
                {/* Registered Users */}
                <section className="bg-white border border-[#D8DFDA] rounded-lg">
                  <div className="px-6 py-4 border-b border-[#D8DFDA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h1 className="font-display text-lg font-bold text-[#0A0C0B]">
                        {t('নিবন্ধিত অ্যাকাউন্টসমূহ', 'Registered Accounts')} ({filteredUsers.length})
                      </h1>
                      <p className="text-xs text-[#2E3531]">
                        {t(
                          'ইউজারদের ওয়ার্কস্পেস রোল পরিবর্তন করুন এবং অ্যাডমিন নিয়োগের জন্য UID কপি করুন।',
                          'Manage user workspace roles and copy UIDs to delegate admin access.'
                        )}
                      </p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-[#4A524D] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder={t('নাম বা UID খুঁজুন...', 'Search name or UID...')}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                      />
                    </div>
                  </div>

                  {filteredUsers.length === 0 ? (
                    <div className="p-8 text-sm text-[#2E3531]">
                      {t('কোনো নিবন্ধিত ইউজার পাওয়া যায়নি।', 'No registered users found.')}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#D8DFDA]">
                      {filteredUsers.map((u) => (
                        <div
                          key={u.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-display text-sm font-bold text-[#0A0C0B]">
                              {u.displayName}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#2E3531] mt-0.5">
                              <span className="font-mono text-[11px]">{u.id}</span>
                              <button
                                type="button"
                                onClick={() => copyUid(u.id)}
                                className="inline-flex items-center gap-1 text-[#006A4E] hover:underline cursor-pointer"
                              >
                                {copiedUid === u.id ? (
                                  <>
                                    <Check className="w-3 h-3" /> {t('কপি হয়েছে', 'Copied')}
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" /> {t('UID কপি', 'Copy UID')}
                                  </>
                                )}
                              </button>
                              <span>·</span>
                              <span>
                                {t('অনবোর্ডিং:', 'Onboarding:')}{' '}
                                {u.onboardingCompleted
                                  ? t('সম্পন্ন', 'Completed')
                                  : t('অপেক্ষমাণ', 'Pending')}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              aria-label={`Workspace role for ${u.displayName}`}
                              value={u.activeRole}
                              onChange={async (e) => {
                                const ok = await adminUpdateUserRole(
                                  u.id,
                                  e.target.value as WorkspaceRole
                                );
                                if (ok) await loadData();
                              }}
                              className="text-xs font-medium bg-white border border-[#D8DFDA] rounded-md px-2.5 py-1.5 cursor-pointer"
                            >
                              <option value="client">{t('ক্লায়েন্ট রোল', 'Client Role')}</option>
                              <option value="freelancer">
                                {t('ফ্রিল্যান্সার রোল', 'Freelancer Role')}
                              </option>
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Delegated Admins Registry */}
                <section className="bg-white border border-[#D8DFDA] rounded-lg">
                  <div className="px-6 py-4 border-b border-[#D8DFDA]">
                    <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                      {t('সুপার অ্যাডমিন ও সহকারী অ্যাডমিন', 'Super Admin & Delegated Admins')}
                    </h2>
                    <p className="text-xs text-[#2E3531] mt-0.5">
                      {t('প্রধান মালিক অ্যাকাউন্ট:', 'Primary owner account:')}{' '}
                      <span className="font-mono">{SUPER_ADMIN_EMAIL}</span>।{' '}
                      {t(
                        'ফায়ারবেস UID ব্যবহার করে অতিরিক্ত ভেরিফাইড অ্যাকাউন্টে অ্যাডমিন অ্যাক্সেস দিন।',
                        'Grant additional verified accounts admin access by Firebase UID.'
                      )}
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => void handleAddAdmin(e)}
                    className="p-6 border-b border-[#D8DFDA] grid grid-cols-1 sm:grid-cols-12 gap-3"
                  >
                    <input
                      type="text"
                      required
                      value={newAdminUid}
                      onChange={(e) => setNewAdminUid(e.target.value)}
                      placeholder={t('ফায়ারবেস ইউজার UID', 'Firebase User UID')}
                      className="sm:col-span-5 px-3 py-2 text-xs font-mono border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={newAdminName}
                      onChange={(e) => setNewAdminName(e.target.value)}
                      placeholder={t('অ্যাডমিনের নাম', 'Admin display name')}
                      className="sm:col-span-4 px-3 py-2 text-xs border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                    <button
                      type="submit"
                      disabled={addingAdmin}
                      className="sm:col-span-3 px-4 py-2 text-xs font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      {addingAdmin
                        ? t('যোগ হচ্ছে...', 'Adding...')
                        : t('অ্যাডমিন অনুমতি দিন', 'Grant Admin Access')}
                    </button>
                  </form>

                  <div className="divide-y divide-[#D8DFDA]">
                    {(data?.admins ?? []).length === 0 ? (
                      <div className="px-6 py-5 text-xs text-[#2E3531]">
                        {t(
                          'এখনো কোনো অতিরিক্ত সহকারী অ্যাডমিন যোগ করা হয়নি।',
                          'No additional delegated admins added yet.'
                        )}
                      </div>
                    ) : (
                      (data?.admins ?? []).map((adm) => (
                        <div
                          key={adm.uid}
                          className="px-6 py-4 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0A0C0B]">
                              {adm.displayName}
                            </p>
                            <p className="font-mono text-[11px] text-[#2E3531] truncate">
                              UID: {adm.uid}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await adminRemoveDelegatedAdmin(adm.uid);
                              if (ok) await loadData();
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-[#D92338] hover:bg-[#FDF0F1] rounded-md cursor-pointer"
                          >
                            {t('অ্যাক্সেস বাতিল', 'Revoke')}
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
