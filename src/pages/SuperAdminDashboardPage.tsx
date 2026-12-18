import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  Briefcase,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Headphones,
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
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SUPER_ADMIN_EMAIL, useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { useSupport } from '../context/SupportContext';
import { VerificationBadge } from '../components/VerificationBadge';
import { AdminSupportManager } from '../components/AdminSupportManager';
import { toBnDigits } from '../data/supportCatalog';
import {
  SCHEMA_LIMITS,
  type AdminOverviewData,
  type AnnouncementTone,
  type AppRoute,
  type AvailabilityOption,
  type InvitationStatus,
  type JobStatus,
  type ProposalStatus,
  type VerificationStatus,
  type WorkspaceRole,
} from '../types/marketplace';

interface SuperAdminDashboardPageProps {
  onNavigate: (route: AppRoute, id?: string) => void;
}

type AdminTab = 'overview' | 'support' | 'controls' | 'kyc' | 'jobs' | 'talent' | 'activity' | 'users';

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
    adminReviewKycVerification,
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
  const {
    tokens: supportTokens,
    tickets: supportTickets,
    auditLogs,
    waitingCount: supportWaitingCount,
    openTicketsCount: supportOpenTicketsCount,
    alertSoundEnabled,
    setAlertSoundEnabled,
    recordAuditLog,
  } = useSupport();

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
  const [kycNoteDrafts, setKycNoteDrafts] = useState<Record<string, string>>({});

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
      await recordAuditLog(
        'PLATFORM_SETTINGS_UPDATED',
        `প্ল্যাটফর্ম ফি (${feePercent}% / BYO ${byoPercent}%) ও গ্লোবাল কন্ট্রোল আপডেট করা হয়েছে।`,
        `Platform fees (${feePercent}% / BYO ${byoPercent}%) and global controls updated.`
      );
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

  const pendingKycCount = (data?.kycVerifications ?? []).filter((k) => k.status === 'in_review').length;
  const verifiedKycCount = (data?.kycVerifications ?? []).filter((k) => k.status === 'verified').length;
  const totalSupportAlerts = supportWaitingCount + supportOpenTicketsCount;
  const clientUsersCount = (data?.users ?? []).filter((u) => u.activeRole === 'client').length;
  const freelancerUsersCount = (data?.users ?? []).filter((u) => u.activeRole === 'freelancer').length;
  const openJobsCount = (data?.jobs ?? []).filter((j) => j.status === 'open').length;
  const pendingApprovalsCount =
    (data?.proposals ?? []).filter((p) => p.status === 'submitted').length +
    (data?.invitations ?? []).filter((i) => i.status === 'pending').length;

  const estimatedEscrowVolume = (data?.jobs ?? []).reduce(
    (sum, job) => sum + Math.round(((job.budgetMin || 0) + (job.budgetMax || 0)) / 2),
    0
  );

  const distributionRows = [
    {
      label: t('ফ্রিল্যান্সার প্রোফাইল', 'Freelancer Profiles'),
      count: data?.freelancers.length ?? 0,
    },
    {
      label: t('ক্লায়েন্ট অ্যাকাউন্ট', 'Client Accounts'),
      count: clientUsersCount,
    },
    {
      label: t('লাইভ ক্লায়েন্ট জব', 'Live Client Jobs'),
      count: data?.jobs.length ?? 0,
    },
    {
      label: t('Blue Tick ভেরিফায়েড', 'Blue Tick Verified'),
      count: verifiedKycCount,
    },
    {
      label: t('সাপোর্ট টোকেন ও টিকিট', 'Support Tokens & Tickets'),
      count: supportTokens.length + supportTickets.length,
    },
  ];
  const distributionTotal = Math.max(
    1,
    distributionRows.reduce((acc, r) => acc + r.count, 0)
  );

  const navItems: {
    id: AdminTab;
    label: string;
    icon: typeof Shield;
    count?: number;
    alertCount?: number;
  }[] = [
    { id: 'overview', label: t('অ্যানালিটিক্স ও রিপোর্ট', 'Analytics & Reports'), icon: BarChart3 },
    {
      id: 'talent',
      label: t('সব ফ্রিল্যান্সার ও কন্ট্রোল', 'All Talent & Control'),
      icon: UserCheck,
      count: data?.freelancers.length ?? 0,
    },
    {
      id: 'jobs',
      label: t('জব ও প্রজেক্ট মডারেশন', 'Jobs & Projects'),
      icon: Briefcase,
      count: data?.jobs.length ?? 0,
    },
    {
      id: 'controls',
      label: t('ওয়েবসাইট কন্ট্রোল, ফি ও ব্যানার', 'Platform Controls & Fees'),
      icon: Sliders,
    },
    {
      id: 'activity',
      label: t('প্রস্তাবনা ও রিকোয়েস্ট অনুমোদন', 'Proposals & Requests'),
      icon: FileText,
      alertCount: pendingApprovalsCount,
    },
    {
      id: 'kyc',
      label: t('এনআইডি ও ফেস KYC যাচাই', 'NID & Face KYC Review'),
      icon: Shield,
      alertCount: pendingKycCount,
      count: data?.kycVerifications?.length ?? 0,
    },
    {
      id: 'support',
      label: t('সাপোর্ট, লাইভ চ্যাট ও টোকেন মনিটর', 'Support, Live Chat & Token Monitor'),
      icon: Headphones,
      alertCount: totalSupportAlerts,
    },
    {
      id: 'users',
      label: t('ইউজার ও অ্যাডমিন কন্ট্রোল', 'Users & Admin Roles'),
      icon: Users,
      count: data?.users.length ?? 0,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7FAFF] text-[#0A0C0B] flex flex-col">
      <div className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 space-y-6">
        {/* Image 4 Style Gradient Super Admin Console Banner */}
        <header className="rounded-2xl bg-gradient-to-r from-[#A50F4B] via-[#591F7A] to-[#1346A8] text-white p-5 sm:p-7 shadow-[0_14px_34px_-12px_rgba(25,52,140,0.45)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold text-pink-200 tracking-wide">
              {t('সিস্টেম অ্যাডমিনিস্ট্রেটর কনসোল · DownWorksUp', 'System Administrator Console · DownWorksUp')}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white mt-1 leading-snug">
              {t(
                'ডাউনওয়ার্কসআপ অনুমোদন, লাইভ সাপোর্ট ও অ্যানালিটিক্স',
                'DownWorksUp Approvals, Live Support & Analytics'
              )}
            </h1>
            <p className="text-xs text-blue-100/90 mt-1 font-mono truncate">
              {user.email} · {t('সুপার অ্যাডমিন পূর্ণ নিয়ন্ত্রণ', 'Full Super Admin Clearance')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl cursor-pointer transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'bn' ? 'English' : 'বাংলা'}
            </button>

            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#1D7BFF] hover:bg-[#1666DB] disabled:opacity-50 rounded-xl shadow-sm cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>{t('ডেটা রিফ্রেশ', 'Refresh Data')}</span>
            </button>

            <button
              type="button"
              onClick={() => setAlertSoundEnabled(!alertSoundEnabled)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl cursor-pointer transition-colors"
            >
              {alertSoundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>
                {alertSoundEnabled
                  ? t('অ্যালার্ট সাউন্ড চালু', 'Alert Sound ON')
                  : t('অ্যালার্ট সাউন্ড বন্ধ', 'Alert Sound OFF')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('মার্কেটপ্লেস', 'Marketplace')}</span>
            </button>

            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#0F2458]/80 hover:bg-[#0B1A40] border border-white/20 rounded-xl cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('অ্যাডমিন লগআউট', 'Admin Logout')}</span>
            </button>
          </div>
        </header>

        {/* Image 4 Style Wrapped Multi-Row Pill Navigation */}
        <nav className="flex flex-wrap items-center gap-2.5 pb-4 border-b border-slate-200/90">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            const hasAlert = Boolean(item.alertCount && item.alertCount > 0);
            const pillStyle = active
              ? 'bg-[#1D5BFF] text-white shadow-[0_6px_16px_-4px_rgba(29,91,255,0.45)]'
              : hasAlert
                ? 'bg-[#EA1D25] hover:bg-[#D1161E] text-white shadow-[0_6px_14px_-4px_rgba(234,29,37,0.4)]'
                : 'bg-[#F0F5FF] hover:bg-[#E1ECFF] text-[#1E293B] border border-slate-200/70';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSearchTerm('');
                  setConfirmDeleteKey(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${pillStyle}`}
              >
                <span>
                  {item.label}
                  {!hasAlert && item.count !== undefined
                    ? ` (${lang === 'bn' ? toBnDigits(item.count) : item.count})`
                    : ''}
                </span>
                {hasAlert && (
                  <span className="min-w-5 h-5 px-1.5 rounded-full bg-white text-[#EA1D25] text-[11px] font-black inline-flex items-center justify-center tabular-nums">
                    {lang === 'bn' ? toBnDigits(item.alertCount!) : item.alertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Main Operational Viewport */}
        <main className="space-y-6">
          {loadError && (
            <div className="bg-[#FDF0F1] border border-[#D92338]/30 rounded-xl p-4 flex items-center justify-between gap-4 text-xs text-[#9B1626]">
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

          {/* TAB 1: ANALYTICS & REPORTS (Exact Image 4 Layout) */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4 Clean White KPI Cards Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-2xs">
                  <p className="text-xs font-semibold text-slate-500">
                    {t('মোট ক্লায়েন্ট ও ফ্রিল্যান্সার', 'Total Clients & Freelancers')}
                  </p>
                  <p className="text-2xl font-extrabold text-[#1D4ED8] mt-2 tabular-nums">
                    {lang === 'bn'
                      ? `${toBnDigits(clientUsersCount)} ক্লায়েন্ট / ${toBnDigits(data?.freelancers.length ?? freelancerUsersCount)} ফ্রিল্যান্সার`
                      : `${clientUsersCount} Clients / ${data?.freelancers.length ?? freelancerUsersCount} Pros`}
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-2xs">
                  <p className="text-xs font-semibold text-slate-500">
                    {t('এনআইডি ও ফেস KYC ভেরিফায়েড', 'NID & Face KYC Verified')}
                  </p>
                  <p className="text-2xl font-extrabold text-[#1D4ED8] mt-2 tabular-nums">
                    {lang === 'bn'
                      ? `${toBnDigits(verifiedKycCount)} / ${toBnDigits(data?.kycVerifications?.length ?? 0)}`
                      : `${verifiedKycCount} / ${data?.kycVerifications?.length ?? 0}`}
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-2xs">
                  <p className="text-xs font-semibold text-slate-500">
                    {t('সক্রিয় জব / লাইভ সাপোর্ট কিউ', 'Open Jobs / Support Queue')}
                  </p>
                  <p className="text-2xl font-extrabold text-[#1D4ED8] mt-2 tabular-nums">
                    {lang === 'bn'
                      ? `${toBnDigits(openJobsCount)} / ${toBnDigits(supportWaitingCount)}`
                      : `${openJobsCount} / ${supportWaitingCount}`}
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-blue-100 p-5 shadow-2xs">
                  <p className="text-xs font-semibold text-slate-500">
                    {t('মোট প্রজেক্ট এসক্রো ভলিউম', 'Total Project Escrow Volume')}
                  </p>
                  <p className="text-2xl font-extrabold text-[#1D4ED8] mt-2 tabular-nums">
                    {formatTaka(estimatedEscrowVolume)}
                  </p>
                </div>
              </div>

              {/* 2-Column Analytics Distribution + Live System Audit Log (Exact Image 4 Match) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Left: Marketplace Distribution Bars */}
                <div className="lg:col-span-6 bg-white rounded-2xl border border-blue-100 p-6 shadow-2xs space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-[#0A0C0B] inline-flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-[#1D5BFF]" />
                      {t('মার্কেটপ্লেস প্ল্যাটফর্ম বণ্টন', 'Marketplace Platform Distribution')}
                    </h2>
                    <span className="text-xs font-mono text-slate-500">
                      {t(`সার্ভিস ফি ${toBnDigits(platformSettings.platformFeePercent)}%`, `Service Fee ${platformSettings.platformFeePercent}%`)}
                    </span>
                  </div>

                  <div className="space-y-4">
                    {distributionRows.map((row) => {
                      const pct = Math.round((row.count / distributionTotal) * 100);
                      return (
                        <div key={row.label} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                            <span>{row.label}</span>
                            <span className="tabular-nums text-slate-500">
                              {lang === 'bn'
                                ? `${toBnDigits(row.count)} টি (${toBnDigits(pct)}%)`
                                : `${row.count} (${pct}%)`}
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-[#EDF3FF] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#E11D48] transition-all duration-500"
                              style={{ width: `${Math.max(6, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('support')}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D5BFF] hover:underline cursor-pointer"
                    >
                      {t('লাইভ সাপোর্ট ও টোকেন মনিটর খুলুন', 'Open Live Support & Token Monitor')}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('controls')}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803D] hover:underline cursor-pointer"
                    >
                      {t('প্ল্যাটফর্ম ফি ও কন্ট্রোল', 'Platform Fees & Controls')}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Right: Recent System Audit Log */}
                <div className="lg:col-span-6 bg-white rounded-2xl border border-pink-200/80 p-6 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                      {t('সাম্প্রতিক সিস্টেম অডিট লগ', 'Recent System Audit Log')}
                    </h2>
                    <span className="text-[11px] font-bold text-slate-400">
                      {lang === 'bn' ? `${toBnDigits(auditLogs.length)} এন্ট্রি` : `${auditLogs.length} entries`}
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 pr-1">
                    {auditLogs.map((entry) => (
                      <div key={entry.id} className="py-3 first:pt-0">
                        <p className="text-xs font-extrabold tracking-wide uppercase text-[#BE123C]">
                          {entry.action}
                        </p>
                        <p className="text-xs sm:text-sm text-slate-700 mt-0.5 leading-snug">
                          {lang === 'bn' ? entry.detailBn : entry.detailEn}
                        </p>
                        <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {entry.actorEmail} · {new Date(entry.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* NEW TAB: LIVE SUPPORT, AI CHAT & TOKEN QUEUE MONITOR */}
          {activeTab === 'support' && <AdminSupportManager />}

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

            {/* TAB: KYC & BLUE TICK VERIFICATION QUEUE */}
            {activeTab === 'kyc' && (
              <div className="space-y-6">
                <div className="bg-white border border-[#D8DFDA] rounded-xl p-6">
                  <h2 className="font-display text-xl font-bold text-[#0A0C0B]">
                    {t('KYC ও Blue Tick ভেরিফিকেশন রিভিউ কিউ', 'KYC & Blue Tick Verification Queue')}
                  </h2>
                  <p className="text-xs text-[#4A524D] mt-1">
                    {t(
                      'ফ্রিল্যান্সার ও ক্লায়েন্টদের জমা দেওয়া ফেস লাইভনেস, সরকারি আইডি কার্ড ও ঠিকানার ডকুমেন্ট যাচাই করে Blue Tick অনুমোদন করুন।',
                      'Review submitted Face Liveness, Government ID, and Address proofs to grant or revoke official Blue Tick badges.'
                    )}
                  </p>
                </div>

                {(data?.kycVerifications ?? []).length === 0 ? (
                  <div className="bg-white border border-[#D8DFDA] rounded-xl p-10 text-center text-sm text-[#4A524D]">
                    {t('এখনো কোনো KYC ভেরিফিকেশন আবেদন জমা পড়েনি।', 'No KYC verification submissions yet.')}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {(data?.kycVerifications ?? []).map((item) => (
                      <div
                        key={item.ownerId}
                        className="bg-white border border-[#D8DFDA] rounded-xl p-6 space-y-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <h3 className="font-display text-lg font-bold text-[#0A0C0B]">
                                {item.displayName}
                              </h3>
                              <span className="px-2 py-0.5 rounded-md bg-[#E8F4EF] text-[#00503A] text-xs font-semibold uppercase">
                                {item.role}
                              </span>
                              <VerificationBadge
                                status={item.status}
                                progress={item.progress}
                                showProgress
                              />
                            </div>
                            <p className="text-xs text-[#4A524D] mt-1">
                              Submission ID: {item.submissionId || item.ownerId} · Legal Name:{' '}
                              {item.idLegalName || '—'} · Doc: {item.idDocumentType} (
                              {item.idDocumentNumberMasked || '—'})
                            </p>
                            <p className="text-xs text-[#4A524D] mt-0.5">
                              Address: {item.addressLine || '—'}, {item.addressCity || '—'}{' '}
                              {item.addressPostalCode || ''} · GPS:{' '}
                              {item.addressGpsVerified ? item.addressCoordinates || 'Yes' : 'No'}
                            </p>
                          </div>
                        </div>

                        {/* Proof Thumbnails */}
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          {[
                            {
                              label: `${t('ফেস লাইভনেস', 'Face Liveness')} (${item.faceLivenessScore}%)`,
                              src: item.faceSnapshotUrl,
                            },
                            {
                              label: `${t('আইডি ফ্রন্ট', 'ID Front')} (OCR ${item.idOcrConfidence}%)`,
                              src: item.idFrontImageUrl,
                            },
                            { label: t('আইডি ব্যাক', 'ID Back'), src: item.idBackImageUrl },
                            { label: t('ঠিকানার প্রমাণ', 'Address Proof'), src: item.addressProofImageUrl },
                          ].map((thumb) => (
                            <div
                              key={thumb.label}
                              className="rounded-lg border border-[#E2E8E4] p-2 bg-[#FAF9F4]"
                            >
                              <p className="text-[11px] font-semibold text-[#262B28] mb-1.5 truncate">
                                {thumb.label}
                              </p>
                              {thumb.src ? (
                                <img
                                  src={thumb.src}
                                  alt={thumb.label}
                                  className="w-full h-24 object-cover rounded"
                                />
                              ) : (
                                <div className="w-full h-24 rounded bg-slate-100 flex items-center justify-center text-[11px] text-slate-400">
                                  {t('ছবি নেই', 'Not uploaded')}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Admin Decision Bar */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-3 border-t border-[#ECEFE9]">
                          <input
                            type="text"
                            value={kycNoteDrafts[item.ownerId] ?? item.reviewNote ?? ''}
                            onChange={(e) =>
                              setKycNoteDrafts((prev) => ({
                                ...prev,
                                [item.ownerId]: e.target.value,
                              }))
                            }
                            placeholder={t(
                              'রিভিউ নোট লিখুন (ঐচ্ছিক বা বাতিলের কারণ)...',
                              'Review note (optional or rejection reason)...'
                            )}
                            className="flex-1 px-3 py-2 text-xs border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            {(
                              [
                                {
                                  status: 'verified' as VerificationStatus,
                                  label: t('Blue Tick অনুমোদন', 'Approve Blue Tick'),
                                  cls: 'bg-[#1D9BF0] hover:bg-[#1684D1] text-white',
                                },
                                {
                                  status: 'in_review' as VerificationStatus,
                                  label: t('রিভিউতে রাখুন', 'Mark In Review'),
                                  cls: 'bg-amber-100 hover:bg-amber-200 text-amber-900',
                                },
                                {
                                  status: 'rejected' as VerificationStatus,
                                  label: t('বাতিল করুন', 'Reject'),
                                  cls: 'bg-[#FDF0F1] hover:bg-[#FCE2E5] text-[#D92338]',
                                },
                              ] as const
                            ).map((act) => (
                              <button
                                key={act.status}
                                type="button"
                                onClick={async () => {
                                  const ok = await adminReviewKycVerification(
                                    item.ownerId,
                                    act.status,
                                    kycNoteDrafts[item.ownerId] ?? item.reviewNote ?? ''
                                  );
                                  if (ok) await loadData();
                                }}
                                className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${act.cls}`}
                              >
                                {act.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>
    );
  }
