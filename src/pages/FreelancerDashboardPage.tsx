import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  BarChart3,
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  Download,
  FileSpreadsheet,
  HelpCircle,
  Lightbulb,
  Mail,
  MessageSquare,
  Monitor,
  Search,
  Shield,
  User as UserIcon,
  XCircle,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { BILLING_HISTORY_LEDGER } from '../data/catalog';
import {
  loadTrackedSessions,
  TimeTrackerWidget,
  type TrackedSession,
  type TrackerContractOption,
} from '../components/TimeTrackerWidget';
import {
  WeeklySummaryAndTimesheetPanel,
  WindowsTimeTrackerStudio,
  WorkDiaryPanel,
} from '../components/WorkDiaryAndSummary';
import { IdentityVerificationCenter } from '../components/IdentityVerificationCenter';
import { VerificationBadge, VerifiedBlueTick } from '../components/VerificationBadge';
import type { AppRoute, ProposalStatus } from '../types/marketplace';

interface FreelancerDashboardPageProps {
  initialSection?: string;
  onNavigate: (route: AppRoute, id?: string) => void;
}

type DashboardSection =
  | 'jobs'
  | 'contracts'
  | 'stats'
  | 'reports'
  | 'work-diary'
  | 'time-tracker'
  | 'weekly-summary'
  | 'verification';
type ContractTab = 'all' | 'active-milestones' | 'awaiting' | 'payment-requests';
type ReportTab = 'in-progress' | 'in-review' | 'pending' | 'available';

function normalizeSection(raw?: string): DashboardSection {
  if (
    raw === 'stats' ||
    raw === 'contracts' ||
    raw === 'reports' ||
    raw === 'work-diary' ||
    raw === 'time-tracker' ||
    raw === 'weekly-summary' ||
    raw === 'verification' ||
    raw === 'jobs'
  ) {
    return raw;
  }
  return 'jobs';
}

export function FreelancerDashboardPage({
  initialSection,
  onNavigate,
}: FreelancerDashboardPageProps) {
  const {
    user,
    account,
    isAdmin,
    myFreelancerProfile,
    myKycVerification,
    allJobs,
    savedJobIds,
    mySubmittedProposals,
    receivedInvitations,
    paymentMethods,
    unreadMessagesCount,
    toggleSaveJob,
    updateProposalStatus,
    updateInvitationStatus,
    pushToast,
  } = useMarketplace();
  const {
    t,
    formatTaka,
    formatBudgetRange,
    translateCategory,
    translateStatus,
    translateDuration,
    translateAvailability,
  } = useLanguage();

  const [section, setSection] = useState<DashboardSection>(() =>
    normalizeSection(initialSection)
  );
  const [contractTab, setContractTab] = useState<ContractTab>('all');
  const [contractSearch, setContractSearch] = useState('');
  const [includeClosed, setIncludeClosed] = useState(true);
  const [reportTab, setReportTab] = useState<ReportTab>('in-progress');
  const [proposalFilter, setProposalFilter] = useState<'all' | ProposalStatus>('all');
  const [submittedMilestoneIds, setSubmittedMilestoneIds] = useState<string[]>([]);

  // Windows Time Tracker + Work Diary + Weekly Summary shared persisted sessions
  const [trackedSessions, setTrackedSessions] = useState<TrackedSession[]>(() =>
    loadTrackedSessions()
  );
  const [floatingTrackerOpen, setFloatingTrackerOpen] = useState(false);

  useEffect(() => {
    setSection(normalizeSection(initialSection));
  }, [initialSection]);

  const switchSection = (next: DashboardSection) => {
    setSection(next);
    if (next === 'jobs') onNavigate('freelancer-dashboard');
    else onNavigate('freelancer-dashboard', next);
  };

  // Contracts derived from live hired proposals + freelancer work history
  const liveContracts = useMemo(() => {
    const hiredItems = mySubmittedProposals
      .filter((p) => p.status === 'hired')
      .map((p) => ({
        id: p.id,
        title: p.jobTitle,
        client: p.clientName || t('ক্লায়েন্ট', 'Client'),
        budget: p.bidAmount,
        paid: 0,
        milestoneLabel: submittedMilestoneIds.includes(p.id)
          ? t('মাইলস্টোন জমা দেওয়া হয়েছে (রিভিউতে)', 'Milestone submitted (In review)')
          : t('প্রথম মাইলস্টোন সক্রিয়', 'Milestone 1: Active Deliverable'),
        status: 'active' as const,
        hasPaymentRequest: submittedMilestoneIds.includes(p.id),
        hasActiveMilestone: !submittedMilestoneIds.includes(p.id),
        dateLabel: t('চলমান', 'Active now'),
      }));

    const completedItems = (myFreelancerProfile?.workHistory || []).map((w) => ({
      id: w.id,
      title: w.title,
      client: w.client,
      budget: w.earnedAmount || 15000,
      paid: w.earnedAmount || 15000,
      milestoneLabel: t('সম্পন্ন কন্ট্রাক্ট', 'Completed contract'),
      status: 'completed' as const,
      hasPaymentRequest: false,
      hasActiveMilestone: false,
      dateLabel: w.dateRange,
    }));

    return [...hiredItems, ...completedItems];
  }, [mySubmittedProposals, myFreelancerProfile?.workHistory, submittedMilestoneIds, t]);

  const activeContractsOnly = useMemo(
    () => liveContracts.filter((c) => c.status === 'active'),
    [liveContracts]
  );

  const filteredActiveContracts = useMemo(() => {
    const q = contractSearch.trim().toLowerCase();
    return activeContractsOnly.filter((c) => {
      if (contractTab === 'active-milestones' && !c.hasActiveMilestone) return false;
      if (contractTab === 'payment-requests' && !c.hasPaymentRequest) return false;
      if (contractTab === 'awaiting' && (c.hasActiveMilestone || c.hasPaymentRequest)) return false;
      if (!q) return true;
      return `${c.title} ${c.client}`.toLowerCase().includes(q);
    });
  }, [activeContractsOnly, contractTab, contractSearch]);

  const filteredAllContracts = useMemo(() => {
    const q = contractSearch.trim().toLowerCase();
    return liveContracts.filter((c) => {
      if (!includeClosed && c.status === 'completed') return false;
      if (!q) return true;
      return `${c.title} ${c.client}`.toLowerCase().includes(q);
    });
  }, [liveContracts, includeClosed, contractSearch]);

  // Financial figures in BDT (৳) for Reports tabs (Images 13, 14, 15)
  const workInProgressTotal = useMemo(
    () =>
      activeContractsOnly
        .filter((c) => c.hasActiveMilestone)
        .reduce((sum, c) => sum + c.budget, 0),
    [activeContractsOnly]
  );
  const inReviewTotal = useMemo(
    () =>
      activeContractsOnly
        .filter((c) => c.hasPaymentRequest)
        .reduce((sum, c) => sum + c.budget, 0),
    [activeContractsOnly]
  );
  const availableEarnings = useMemo(() => {
    const histEarned = (myFreelancerProfile?.workHistory || []).reduce(
      (sum, item) => sum + (item.earnedAmount || 0),
      0
    );
    return histEarned > 0 ? Math.min(histEarned, 32500) : 0;
  }, [myFreelancerProfile?.workHistory]);

  const twelveMonthEarnings = useMemo(() => {
    const histEarned = (myFreelancerProfile?.workHistory || []).reduce(
      (sum, item) => sum + (item.earnedAmount || 0),
      0
    );
    return histEarned + workInProgressTotal + inReviewTotal;
  }, [myFreelancerProfile?.workHistory, workInProgressTotal, inReviewTotal]);

  const payoutMethodReady = paymentMethods.some((m) => m.purpose === 'payout');
  const filteredProposals = mySubmittedProposals.filter((p) =>
    proposalFilter === 'all' ? true : p.status === proposalFilter
  );
  const savedJobs = allJobs.filter((j) => savedJobIds.includes(j.id));

  const repliedInvitesCount = receivedInvitations.filter((i) => i.status !== 'pending').length;
  const totalInvitesCount = receivedInvitations.length;
  const replyRatioPercent =
    totalInvitesCount > 0 ? Math.round((repliedInvitesCount / totalInvitesCount) * 100) : 92;

  // Profile views weekly series for My Stats SVG chart (Image 5)
  const profileViewsSeries = [
    { label: 'W1', count: 7 },
    { label: 'W2', count: 2 },
    { label: 'W3', count: 4 },
    { label: 'W4', count: 10 },
    { label: 'W5', count: 5 },
    { label: 'W6', count: 8 },
  ];

  const handleSubmitMilestone = (contractId: string, title: string) => {
    if (!submittedMilestoneIds.includes(contractId)) {
      setSubmittedMilestoneIds((prev) => [...prev, contractId]);
    }
    pushToast(
      'success',
      t(
        `"${title}" মাইলস্টোন পেমেন্টের জন্য জমা দেওয়া হয়েছে।`,
        `Work submitted for payment on "${title}".`
      )
    );
  };

  const handleDownloadContractsCsv = () => {
    const header = 'Contract,Client,Budget (BDT),Status,Date\n';
    const rows = filteredAllContracts
      .map(
        (c) =>
          `"${c.title.replace(/"/g, '""')}","${c.client.replace(/"/g, '""')}",${c.budget},${c.status},"${c.dateLabel}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'downworksup-contracts.csv';
    link.click();
    URL.revokeObjectURL(url);
    pushToast('success', t('CSV ফাইল ডাউনলোড হয়েছে।', 'Contracts CSV downloaded.'));
  };

  const trackerContracts = useMemo<TrackerContractOption[]>(() => {
    const baseRate = myFreelancerProfile?.hourlyRate || 1200;
    const fromActive = activeContractsOnly.map((c) => ({
      id: c.id,
      title: c.title,
      client: c.client,
      hourlyRate: baseRate,
      weeklyLimit: 40,
    }));
    if (fromActive.length > 0) return fromActive;
    return [
      {
        id: 'default_win_hourly_1',
        title:
          myFreelancerProfile?.title ||
          t('ফুল-স্ট্যাক ওয়েব ও ইউআই ডেভেলপমেন্ট', 'Full-Stack Web & UI Development'),
        client: t('ঢাকা ডিজিটাল স্টুডিও', 'Dhaka Digital Studio'),
        hourlyRate: baseRate,
        weeklyLimit: 40,
      },
      {
        id: 'default_win_hourly_2',
        title: t('ই-কমার্স স্টোরফ্রন্ট ও বিকাশ ইন্টিগ্রেশন', 'E-Commerce Storefront & bKash Integration'),
        client: t('পদ্মা কমার্স লিমিটেড', 'Padma Commerce Ltd.'),
        hourlyRate: Math.max(800, Math.round(baseRate * 0.9)),
        weeklyLimit: 30,
      },
    ];
  }, [activeContractsOnly, myFreelancerProfile?.hourlyRate, myFreelancerProfile?.title, t]);

  return (
    <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT WORKSPACE SIDEBAR */}
          <aside className="lg:col-span-3 space-y-5">
            <div className="bg-white border border-[#D8DFDA] rounded-md p-5">
              <p className="text-xs text-[#2E3531]">
                {t('ফ্রিল্যান্সার ওয়ার্কস্পেস', 'Freelancer Workspace')}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <h2 className="font-display text-lg font-bold text-[#0A0C0B] truncate">
                  {myFreelancerProfile?.displayName ||
                    account?.displayName ||
                    t('স্বাধীন বিশেষজ্ঞ', 'Independent Specialist')}
                </h2>
                {myKycVerification?.status === 'verified' && <VerifiedBlueTick size="sm" />}
              </div>
              <div className="mt-2">
                <VerificationBadge
                  status={myKycVerification?.status || 'unverified'}
                  progress={myKycVerification?.progress || 0}
                  showProgress
                />
              </div>
              <p className="text-xs text-[#4A524D] mt-2 line-clamp-2">
                {myFreelancerProfile
                  ? myFreelancerProfile.title
                  : t(
                      'ট্যালেন্ট ডিরেক্টরিতে দেখাতে আপনার প্রোফাইল সম্পূর্ণ করুন',
                      'Complete your profile to appear in Search Talent'
                    )}
              </p>

              <nav className="mt-5 pt-4 border-t border-[#E8EEEA] space-y-1 text-sm">
                <button
                  type="button"
                  onClick={() => switchSection('verification')}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md font-medium cursor-pointer ${
                    section === 'verification'
                      ? 'bg-[#E8F5FE] text-[#0369A1] font-semibold'
                      : 'text-[#141816] hover:bg-[#F6F7F5]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Shield className="w-4 h-4 shrink-0 text-[#1D9BF0]" />
                    <span className="truncate">
                      {t('ভেরিফিকেশন (Blue Tick)', 'Verification (Blue Tick)')}
                    </span>
                  </span>
                  <span className="text-[11px] font-bold text-[#0369A1] tabular-nums shrink-0">
                    {myKycVerification?.status === 'verified'
                      ? '✓'
                      : `${myKycVerification?.progress ?? 0}%`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('jobs')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium cursor-pointer ${
                    section === 'jobs'
                      ? 'bg-[#E8F4EF] text-[#006A4E] font-semibold'
                      : 'text-[#141816] hover:bg-[#F6F7F5]'
                  }`}
                >
                  <Briefcase className="w-4 h-4 shrink-0" />
                  {t('আমার কাজ (My Jobs)', 'My Jobs')}
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('contracts')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium cursor-pointer ${
                    section === 'contracts'
                      ? 'bg-[#E8F4EF] text-[#006A4E] font-semibold'
                      : 'text-[#141816] hover:bg-[#F6F7F5]'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  {t('সব কন্ট্রাক্ট', 'All Contracts')}
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('stats')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium cursor-pointer ${
                    section === 'stats'
                      ? 'bg-[#E8F4EF] text-[#006A4E] font-semibold'
                      : 'text-[#141816] hover:bg-[#F6F7F5]'
                  }`}
                >
                  <BarChart3 className="w-4 h-4 shrink-0" />
                  {t('আমার স্ট্যাটাস (My Stats)', 'My Stats')}
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('reports')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium cursor-pointer ${
                    section === 'reports'
                      ? 'bg-[#E8F4EF] text-[#006A4E] font-semibold'
                      : 'text-[#141816] hover:bg-[#F6F7F5]'
                  }`}
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  {t('রিপোর্ট ও আয়', 'Reports & Earnings')}
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('work-diary')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium cursor-pointer ${
                    section === 'work-diary'
                      ? 'bg-[#E8F4EF] text-[#006A4E] font-semibold'
                      : 'text-[#141816] hover:bg-[#F6F7F5]'
                  }`}
                >
                  <Clock className="w-4 h-4 shrink-0" />
                  {t('ওয়ার্ক ডায়েরি', 'Work Diary')}
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('time-tracker')}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md font-medium cursor-pointer ${
                    section === 'time-tracker'
                      ? 'bg-[#E8F4EF] text-[#006A4E] font-semibold'
                      : 'text-[#141816] hover:bg-[#F6F7F5]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Monitor className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {t('টাইম ট্র্যাকার (Windows)', 'Time Tracker (Windows)')}
                    </span>
                  </span>
                  <span className="text-[10px] font-mono font-bold text-[#006A4E] shrink-0">
                    Win11
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => switchSection('weekly-summary')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md font-medium cursor-pointer ${
                    section === 'weekly-summary'
                      ? 'bg-[#E8F4EF] text-[#006A4E] font-semibold'
                      : 'text-[#141816] hover:bg-[#F6F7F5]'
                  }`}
                >
                  <Calendar className="w-4 h-4 shrink-0" />
                  {t('সাপ্তাহিক টাইমশিট ও সামারি', 'Weekly Summary & Timesheet')}
                </button>

                <button
                  type="button"
                  onClick={() => setFloatingTrackerOpen((prev) => !prev)}
                  className="mt-2 w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-[#004432] hover:bg-[#003225] rounded-md transition-colors cursor-pointer"
                >
                  <Monitor className="w-3.5 h-3.5 text-[#5CE6A0] shrink-0" />
                  {floatingTrackerOpen
                    ? t('ফ্লোটিং টাইম ট্র্যাকার বন্ধ করুন', 'Hide Floating Tracker')
                    : t('ফ্লোটিং Windows ট্র্যাকার খুলুন', 'Launch Floating Tracker')}
                </button>

                <div className="my-2 border-t border-[#E8EEEA]" />

                <button
                  type="button"
                  onClick={() => onNavigate('find-work')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[#141816] hover:bg-[#F6F7F5] font-medium cursor-pointer"
                >
                  <Search className="w-4 h-4 shrink-0 text-[#4A524D]" />
                  {t('কাজ খুঁজুন (My Feed)', 'Find Work (My Feed)')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('find-work', 'proposals')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md text-[#141816] hover:bg-[#F6F7F5] font-medium cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Mail className="w-4 h-4 shrink-0 text-[#4A524D]" />
                    {t('প্রপোজালসমূহ', 'My Proposals')}
                  </span>
                  <span className="font-mono text-xs text-[#4A524D] tabular-nums">
                    {mySubmittedProposals.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('messages')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md text-[#141816] hover:bg-[#F6F7F5] font-medium cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <MessageSquare className="w-4 h-4 shrink-0 text-[#4A524D]" />
                    {t('মেসেজ', 'Messages')}
                  </span>
                  {unreadMessagesCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-[3px] bg-[#D92338] text-white font-mono text-[11px] font-bold tabular-nums">
                      {unreadMessagesCount}
                    </span>
                  )}
                </button>
                {myFreelancerProfile ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('freelancer-profile', myFreelancerProfile.id)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[#141816] hover:bg-[#F6F7F5] font-medium cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 shrink-0 text-[#4A524D]" />
                    {t('আমার প্রোফাইল', 'My Profile')}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('onboarding')}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[#141816] hover:bg-[#F6F7F5] font-medium cursor-pointer"
                  >
                    <Compass className="w-4 h-4 shrink-0 text-[#4A524D]" />
                    {t('প্রোফাইল তৈরি করুন', 'Create Profile')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('billing')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-md text-[#141816] hover:bg-[#F6F7F5] font-medium cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <CreditCard className="w-4 h-4 shrink-0 text-[#4A524D]" />
                    {t('বাংলাদেশ পেআউট সেটিংস', 'Get Paid (BD Only)')}
                  </span>
                  <span className="text-[11px] font-semibold text-[#006A4E]">
                    {payoutMethodReady ? t('যুক্ত', 'Ready') : t('যোগ করুন', 'Set Up')}
                  </span>
                </button>
                {isAdmin && (
                  <div className="pt-2 mt-2 border-t border-[#E8EEEA]">
                    <button
                      type="button"
                      onClick={() => onNavigate('super-admin')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md bg-[#FDF0F1] text-[#D92338] hover:bg-[#FCE2E5] text-xs font-semibold cursor-pointer"
                    >
                      <Shield className="w-4 h-4 shrink-0" />
                      {t('সুপার অ্যাডমিন ড্যাশবোর্ড', 'Super Admin Dashboard')}
                    </button>
                  </div>
                )}
              </nav>
            </div>
          </aside>

          {/* MAIN WORKSPACE CONTENT */}
          <main className="lg:col-span-9 space-y-6">
            {section === 'verification' && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-[#4A524D]">
                    {t('ফ্রিল্যান্সার প্রোফাইল / পরিচয় ভেরিফিকেশন', 'Freelancer Profile / Identity Verification')}
                  </p>
                  <h1 className="font-display text-2xl font-bold text-[#0A0C0B] mt-0.5">
                    {t('প্রোফাইল ভেরিফিকেশন ও Blue Tick সেন্টার', 'Profile Verification & Blue Tick Center')}
                  </h1>
                </div>
                <IdentityVerificationCenter role="freelancer" />
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB A: MY STATS (Reference Images 3, 4, 5)                         */}
            {/* ================================================================= */}
            {section === 'stats' && (
              <div className="space-y-6">
                <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
                  {t('আমার স্ট্যাটাস (My Stats)', 'My Stats')}
                </h1>

                {/* Card 1: Client satisfaction (Image 3) */}
                <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E8EEEA]">
                  <div className="lg:col-span-8">
                    <div className="px-6 py-4 border-b border-[#E8EEEA]">
                      <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                        {t('ক্লায়েন্ট সন্তুষ্টি', 'Client satisfaction')}
                      </h2>
                    </div>
                    <div className="p-6 grid grid-cols-1 sm:grid-cols-12 gap-6">
                      {/* Left JSS & Badge */}
                      <div className="sm:col-span-5 space-y-4">
                        <div>
                          <p className="text-sm font-bold text-[#0A0C0B]">
                            {t('জব সাকসেস স্কোর', 'Job Success score')}
                          </p>
                          <p className="text-xs font-semibold text-[#262B28] mt-1 font-mono tabular-nums">
                            {myFreelancerProfile?.jobSuccess ?? 99}%{' '}
                            {t('কাজের সফলতা', 'Job Success')}
                          </p>
                          <div className="w-full h-1.5 bg-[#DCE3DE] rounded-full overflow-hidden mt-1.5">
                            <div
                              className="h-full bg-[#006A4E] rounded-full"
                              style={{ width: `${myFreelancerProfile?.jobSuccess ?? 99}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <p className="text-xs font-bold text-[#0A0C0B] inline-flex items-center gap-1">
                            {t('আমার ব্যাজ', 'My Badges')}
                            <HelpCircle className="w-3.5 h-3.5 text-[#006A4E]" />
                          </p>
                          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A0C0B]">
                            <Award className="w-4 h-4 text-[#D92338]" />
                            {t('টপ রেটেড প্লাস', 'TOP RATED PLUS')}
                          </p>
                        </div>

                        <p className="text-xs text-[#5B6560]">
                          {t('সর্বশেষ আপডেট: আজ', 'Last updated today')}
                        </p>
                      </div>

                      {/* Right Metric Rows */}
                      <div className="sm:col-span-7 space-y-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#262B28] inline-flex items-center gap-1">
                            {t('১২-মাসের আয়', '12-month earnings')}
                            <HelpCircle className="w-3.5 h-3.5 text-[#006A4E]" />
                          </span>
                          <span className="font-mono font-bold text-[#0A0C0B] tabular-nums">
                            {formatTaka(twelveMonthEarnings)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#262B28]">
                            {t('সুপারিশকারী ক্লায়েন্ট', 'Clients who would recommend you')}
                          </span>
                          <span className="font-mono font-bold text-[#0A0C0B] tabular-nums">
                            100%
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#262B28]">
                            {t('দীর্ঘমেয়াদী ক্লায়েন্ট', 'Long-term clients')}
                          </span>
                          <span className="font-mono font-bold text-[#0A0C0B] tabular-nums">
                            65%
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#262B28] inline-flex items-center gap-1">
                            {t('সাম্প্রতিক অ্যাকাউন্ট হোল্ড', 'Recent account holds')}
                            <HelpCircle className="w-3.5 h-3.5 text-[#006A4E]" />
                          </span>
                          <span className="font-mono font-bold text-[#0A0C0B] tabular-nums">0</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#262B28]">
                            {t('টপ রেটেড যোগ্য সপ্তাহ', 'Top Rated eligible weeks')}
                          </span>
                          <span className="font-mono font-bold text-[#0A0C0B] tabular-nums">
                            16 of 16
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Side Info Column */}
                  <div className="lg:col-span-4 p-6 space-y-5 bg-[#FAFBF9]">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#0A0C0B]">
                        {t('জব সাকসেস স্কোর', 'Job Success Score')}
                      </h3>
                      <p className="text-xs text-[#262B28] mt-1.5 leading-relaxed">
                        {t(
                          'আপনি ক্লায়েন্টদের কতটা ভালো ফলাফল দিচ্ছেন তা আপনার জব সাকসেস স্কোরে প্রতিফলিত হয়। এটি প্রতি ২ সপ্তাহে আপডেট হয়।',
                          'Your Job Success Score reflects how well you deliver great results for your clients. It updates every 2 weeks.'
                        )}
                      </p>
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#0A0C0B]">
                        {t('ব্যাজসমূহ', 'Badges')}
                      </h3>
                      <p className="text-xs text-[#262B28] mt-1.5 leading-relaxed">
                        {t(
                          'নিয়মিত মানসম্মত কাজ ও সময়মতো ডেলিভারির মাধ্যমে টপ রেটেড ব্যাজ অর্জন করুন এবং শীর্ষ ক্লায়েন্টদের আস্থা জিতুন।',
                          'Earn and maintain Top Rated badges by consistently delivering great work for your clients.'
                        )}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Card 2: Communication (Image 4) */}
                <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E8EEEA]">
                  <div className="lg:col-span-8">
                    <div className="px-6 py-4 border-b border-[#E8EEEA]">
                      <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                        {t('যোগাযোগ (Communication)', 'Communication')}
                      </h2>
                    </div>
                    <div className="p-6 space-y-5 text-xs">
                      <p className="text-[#1E2421]">
                        {t(
                          `গত ৯০ দিনে আপনি ${totalInvitesCount}টি ইনভাইটেশনের মধ্যে ${repliedInvitesCount}টির উত্তর দিয়েছেন:`,
                          `You replied to ${repliedInvitesCount} of ${totalInvitesCount} invitations to apply in the past 90 days:`
                        )}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <span className="sm:col-span-4 text-[#4A524D]">
                          {t('প্রতিক্রিয়া সময়', 'Responsiveness')}
                        </span>
                        <span className="sm:col-span-8 font-bold text-[#0A0C0B]">
                          {t('< ২৪ ঘণ্টার মধ্যে উত্তর', '< 24 hour response time')}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <span className="sm:col-span-4 text-[#4A524D]">
                          {t('এক দিনের মধ্যে উত্তর', 'You reply within a day')}
                        </span>
                        <div className="sm:col-span-8 space-y-1">
                          <div className="flex justify-between text-[11px] text-[#4A524D]">
                            <span>{t('কখনো না', 'Never')}</span>
                            <span>{t('সর্বদা', 'Always')}</span>
                          </div>
                          <div className="h-2 bg-[#ECEFED] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#006A4E] rounded-full"
                              style={{ width: `${Math.max(65, replyRatioPercent)}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <span className="sm:col-span-4 text-[#4A524D]">
                          {t('প্রতিবার উত্তর দেন', 'You reply every time')}
                        </span>
                        <div className="sm:col-span-8 space-y-1">
                          <div className="flex justify-between text-[11px] text-[#4A524D]">
                            <span>{t('কখনো না', 'Never')}</span>
                            <span>{t('সর্বদা', 'Always')}</span>
                          </div>
                          <div className="h-2 bg-[#ECEFED] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#006A4E] rounded-full"
                              style={{ width: `${Math.max(88, replyRatioPercent)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-4 p-6 space-y-4 bg-[#FAFBF9]">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#0A0C0B]">
                        {t('উত্তর দেওয়ার সময়', 'Response time')}
                      </h3>
                      <p className="text-xs text-[#262B28] mt-1.5 leading-relaxed">
                        {t(
                          'ইনভাইটেশনে দ্রুত সাড়া দিলে কন্ট্রাক্ট দ্রুত শুরু হয় এবং কাজ পাওয়ার সম্ভাবনা বেড়ে যায়।',
                          'Responding to invitations quickly means contracts are started more often and more quickly.'
                        )}
                      </p>
                    </div>
                    <div className="pt-2 space-y-2">
                      <p className="text-xs font-bold text-[#0A0C0B]">
                        {t('উপলব্ধতা', 'Available')}
                      </p>
                      <p className="text-xs text-[#262B28]">
                        {myFreelancerProfile?.availability
                          ? translateAvailability(myFreelancerProfile.availability)
                          : t('প্রয়োজন অনুযায়ী - অফারের জন্য উন্মুক্ত', 'As needed - open to offers')}
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('onboarding')}
                        className="px-3.5 py-1.5 text-xs font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-md cursor-pointer"
                      >
                        {t('পরিবর্তন করুন', 'Change')}
                      </button>
                    </div>
                  </div>
                </section>

                {/* Card 3: Marketing effectiveness + Profile views SVG chart (Image 5) */}
                <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E8EEEA]">
                  <div className="lg:col-span-8">
                    <div className="px-6 py-4 border-b border-[#E8EEEA]">
                      <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                        {t('মার্কেটিং কার্যকারিতা', 'Marketing effectiveness')}
                      </h2>
                    </div>
                    <div className="p-6 space-y-6 text-xs">
                      <p className="text-[#1E2421]">
                        {t(
                          `গত ৯০ দিনে আপনি ${mySubmittedProposals.length}টি কাজে আবেদন করেছেন। আপনার সমপর্যায়ের ফ্রিল্যান্সারদের তুলনায়:`,
                          `You've applied to ${mySubmittedProposals.length} jobs in the past 90 days. Compared to your peers:`
                        )}
                      </p>

                      <div className="space-y-4">
                        <p className="text-center text-[11px] text-[#5B6560]">
                          {t(
                            `ক্যাটাগরি: ${translateCategory(myFreelancerProfile?.category || 'Design & Creative')}`,
                            `Among freelancers in ${myFreelancerProfile?.category || 'Design & Creative'}`
                          )}
                        </p>
                        {[
                          { label: t('আপনার প্রপোজাল দেখা হয়েছে', 'You were viewed'), pct: 56 },
                          { label: t('ইন্টারভিউ পেয়েছেন', 'You were interviewed'), pct: 84 },
                          { label: t('নিয়োগ পেয়েছেন', 'You were hired'), pct: 92 },
                        ].map((metric) => (
                          <div
                            key={metric.label}
                            className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                          >
                            <span className="sm:col-span-4 text-[#4A524D]">{metric.label}</span>
                            <div className="sm:col-span-8 space-y-1">
                              <div className="flex justify-between text-[11px] text-[#4A524D]">
                                <span>{t('কম', 'Less often')}</span>
                                <span>{t('বেশি', 'More often')}</span>
                              </div>
                              <div className="h-2 bg-[#ECEFED] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#006A4E] rounded-full"
                                  style={{ width: `${metric.pct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Profile Views SVG Chart (Image 5) */}
                      <div className="pt-4 border-t border-[#E8EEEA] space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-[#0A0C0B]">
                            {t('প্রোফাইল ভিউ (গত ৬ সপ্তাহ)', 'Profile views')}
                          </p>
                          <span className="font-mono text-xs font-bold text-[#006A4E] tabular-nums">
                            {profileViewsSeries.reduce((s, d) => s + d.count, 0)}{' '}
                            {t('মোট ভিউ', 'total views')}
                          </span>
                        </div>

                        <div className="w-full overflow-x-auto">
                          <svg
                            viewBox="0 0 420 140"
                            className="w-full h-36"
                            role="img"
                            aria-label="Profile views trend chart"
                          >
                            {[0, 3, 6, 9, 12].map((val) => {
                              const y = 115 - (val / 12) * 95;
                              return (
                                <g key={val}>
                                  <line
                                    x1="28"
                                    y1={y}
                                    x2="405"
                                    y2={y}
                                    stroke="#E8EEEA"
                                    strokeWidth="1"
                                  />
                                  <text
                                    x="18"
                                    y={y + 3}
                                    textAnchor="end"
                                    fontSize="9"
                                    fill="#5B6560"
                                  >
                                    {val}
                                  </text>
                                </g>
                              );
                            })}
                            <polygon
                              fill="#006A4E"
                              fillOpacity="0.14"
                              points={`38,115 ${profileViewsSeries
                                .map((pt, i) => {
                                  const x = 38 + i * 71;
                                  const y = 115 - (pt.count / 12) * 95;
                                  return `${x},${y}`;
                                })
                                .join(' ')} 393,115`}
                            />
                            <polyline
                              fill="none"
                              stroke="#006A4E"
                              strokeWidth="2.5"
                              points={profileViewsSeries
                                .map((pt, i) => {
                                  const x = 38 + i * 71;
                                  const y = 115 - (pt.count / 12) * 95;
                                  return `${x},${y}`;
                                })
                                .join(' ')}
                            />
                            {profileViewsSeries.map((pt, i) => {
                              const x = 38 + i * 71;
                              const y = 115 - (pt.count / 12) * 95;
                              return (
                                <g key={pt.label}>
                                  <rect
                                    x={x - 9}
                                    y={y - 16}
                                    width="18"
                                    height="13"
                                    rx="2"
                                    fill="#006A4E"
                                  />
                                  <text
                                    x={x}
                                    y={y - 7}
                                    textAnchor="middle"
                                    fontSize="9"
                                    fontWeight="bold"
                                    fill="#FFFFFF"
                                  >
                                    {pt.count}
                                  </text>
                                  <circle cx={x} cy={y} r="3.5" fill="#006A4E" />
                                  <text
                                    x={x}
                                    y="132"
                                    textAnchor="middle"
                                    fontSize="9"
                                    fill="#4A524D"
                                  >
                                    {pt.label}
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-4 p-6 space-y-3 bg-[#FAFBF9]">
                    <h3 className="font-display text-sm font-bold text-[#0A0C0B]">
                      {t('আবেদন টিপস', 'Applying')}
                    </h3>
                    <p className="text-xs text-[#262B28] leading-relaxed">
                      {t(
                        'আপনার দক্ষতা ও অভিজ্ঞতার স্তরের সাথে সামঞ্জস্যপূর্ণ প্রজেক্টে সুনির্দিষ্ট কভার লেটারসহ আবেদন করুন।',
                        'Look for jobs that match your skill set and experience level with tailored milestone bids.'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('find-work')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      {t('সেরা ম্যাচের কাজ দেখুন', 'Browse matching jobs')}
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB B: REPORTS (Reference Images 13, 14, 15)                       */}
            {/* ================================================================= */}
            {section === 'reports' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
                    {t('আয় ও রিপোর্ট ওভারভিউ', 'Reports & Earnings Overview')}
                  </h1>
                  <button
                    type="button"
                    onClick={() => onNavigate('billing')}
                    className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                  >
                    {t('পেমেন্ট মাধ্যম দেখুন →', 'Payout Methods →')}
                  </button>
                </div>

                {/* 4 Clickable Financial Tabs matching Images 13, 14, 15 */}
                <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                  <div className="grid grid-cols-2 md:grid-cols-4 border-b border-[#D8DFDA] divide-y md:divide-y-0 md:divide-x divide-[#E8EEEA]">
                    {(
                      [
                        {
                          key: 'in-progress',
                          bn: 'চলমান কাজ',
                          en: 'Work in progress',
                          amount: workInProgressTotal,
                        },
                        {
                          key: 'in-review',
                          bn: 'রিভিউতে আছে',
                          en: 'In review',
                          amount: inReviewTotal,
                        },
                        {
                          key: 'pending',
                          bn: 'পেন্ডিং',
                          en: 'Pending',
                          amount: 0,
                        },
                        {
                          key: 'available',
                          bn: 'উত্তোলনযোগ্য',
                          en: 'Available',
                          amount: availableEarnings,
                        },
                      ] as const
                    ).map((tab) => {
                      const active = reportTab === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setReportTab(tab.key)}
                          className={`p-5 text-left transition-colors cursor-pointer border-t-3 ${
                            active
                              ? 'border-t-[#006A4E] bg-white'
                              : 'border-t-transparent bg-[#FAFBF9] hover:bg-white'
                          }`}
                        >
                          <p
                            className={`text-xs font-semibold inline-flex items-center gap-1 ${
                              active ? 'text-[#006A4E]' : 'text-[#262B28]'
                            }`}
                          >
                            {t(tab.bn, tab.en)}
                            <HelpCircle className="w-3.5 h-3.5 opacity-70" />
                          </p>
                          <p className="font-mono text-2xl font-bold text-[#0A0C0B] tabular-nums mt-2">
                            {formatTaka(tab.amount)}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Report Tab Content */}
                  <div className="p-6 space-y-6">
                    {reportTab === 'available' ? (
                      <>
                        <div className="border border-[#D8DFDA] rounded-md p-5 space-y-4">
                          <p className="text-sm text-[#1E2421]">
                            {t(
                              'ন্যূনতম ৳৫০০ টাকা হলে বিকাশ, নগদ, রকেট বা বাংলাদেশের যেকোনো ব্যাংক অ্যাকাউন্টে সরাসরি উত্তোলন করতে পারবেন।',
                              'Balances of ৳500 or more can be withdrawn directly via bKash, Nagad, Rocket, or any Bangladesh Bank Account.'
                            )}
                          </p>
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onNavigate('billing')}
                              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                            >
                              {t('এখনই উত্তোলন করুন', 'Get Paid Now')}
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate('billing')}
                              className="px-5 py-2.5 text-sm font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#F3F8F5] rounded-md cursor-pointer"
                            >
                              {t('পেমেন্ট সেটিংস দেখুন', 'View Payment Settings')}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                            {t('সাম্প্রতিক লেনদেন (গত ৩০ দিন)', 'Recent transactions (last 30 days)')}
                          </h2>
                          <div className="overflow-x-auto border border-[#E8EEEA] rounded-md">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-[#F6F7F5] border-b border-[#E8EEEA] text-[#4A524D]">
                                  <th className="py-3 px-4">{t('তারিখ', 'Date')}</th>
                                  <th className="py-3 px-4">{t('ধরন', 'Type')}</th>
                                  <th className="py-3 px-4">{t('বিবরণ', 'Description')}</th>
                                  <th className="py-3 px-4 text-right">{t('পরিমাণ (৳)', 'Amount')}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#E8EEEA]">
                                {BILLING_HISTORY_LEDGER.map((row) => (
                                  <tr key={row.id} className="hover:bg-[#FAFBF9]">
                                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                                      {row.date}
                                    </td>
                                    <td className="py-3 px-4 whitespace-nowrap">{row.method}</td>
                                    <td className="py-3 px-4 font-medium text-[#0A0C0B]">
                                      {row.description}
                                    </td>
                                    <td className="py-3 px-4 text-right font-mono font-bold text-[#0A0C0B] tabular-nums whitespace-nowrap">
                                      {row.amount}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                            {reportTab === 'in-progress'
                              ? t('চলমান ফিক্সড-প্রাইস মাইলস্টোন', 'Fixed price milestones in progress')
                              : reportTab === 'in-review'
                                ? t('রিভিউতে থাকা মাইলস্টোন', 'Fixed price milestones in review')
                                : t('পেন্ডিং পেমেন্ট', 'Pending funds')}
                          </h2>
                          <button
                            type="button"
                            onClick={() => onNavigate('billing')}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                          >
                            <Lightbulb className="w-3.5 h-3.5" />
                            {t('কখন পেমেন্ট পাবো?', 'When will I get paid?')}
                          </button>
                        </div>

                        {activeContractsOnly.filter((c) =>
                          reportTab === 'in-progress'
                            ? c.hasActiveMilestone
                            : reportTab === 'in-review'
                              ? c.hasPaymentRequest
                              : false
                        ).length === 0 ? (
                          <p className="text-xs text-[#4A524D] py-4">
                            {t(
                              'এই বিভাগে বর্তমানে কোনো মাইলস্টোন নেই।',
                              'No milestones in this status right now.'
                            )}
                          </p>
                        ) : (
                          <div className="overflow-x-auto border border-[#E8EEEA] rounded-md">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-[#F6F7F5] border-b border-[#E8EEEA] text-[#4A524D]">
                                  <th className="py-3 px-4">{t('অবস্থা', 'Assigned')}</th>
                                  <th className="py-3 px-4">{t('জব / মাইলস্টোন', 'Job / Milestone')}</th>
                                  <th className="py-3 px-4 text-right">{t('পরিমাণ (৳)', 'Amount')}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#E8EEEA]">
                                {activeContractsOnly
                                  .filter((c) =>
                                    reportTab === 'in-progress'
                                      ? c.hasActiveMilestone
                                      : c.hasPaymentRequest
                                  )
                                  .map((c) => (
                                    <tr key={c.id}>
                                      <td className="py-3 px-4 text-[#4A524D]">{c.dateLabel}</td>
                                      <td className="py-3 px-4">
                                        <p className="font-semibold text-[#006A4E]">{c.title}</p>
                                        <p className="text-[#4A524D]">{c.milestoneLabel}</p>
                                      </td>
                                      <td className="py-3 px-4 text-right font-mono font-bold text-[#0A0C0B] tabular-nums">
                                        {formatTaka(c.budget)}
                                      </td>
                                    </tr>
                                  ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB C: ALL CONTRACTS (Reference Image 11)                          */}
            {/* ================================================================= */}
            {section === 'contracts' && (
              <div className="space-y-5">
                <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
                  {t('সব কন্ট্রাক্ট (Contracts)', 'Contracts')}
                </h1>

                <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                  <div className="p-6 border-b border-[#E8EEEA] space-y-4">
                    <div className="relative max-w-md">
                      <Search className="w-4 h-4 text-[#4A524D] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={contractSearch}
                        onChange={(e) => setContractSearch(e.target.value)}
                        placeholder={t(
                          'কন্ট্রাক্ট বা ক্লায়েন্টের নাম খুঁজুন',
                          'Search contract, client, or team name'
                        )}
                        className="w-full pl-9 pr-3 py-2 text-sm border border-[#C6D1CA] rounded-md focus:outline-none focus:border-[#006A4E]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="font-mono font-semibold text-[#0A0C0B] tabular-nums">
                          {filteredAllContracts.length} {t('মোট', 'total')}
                        </span>
                        <label className="inline-flex items-center gap-2 cursor-pointer text-[#1E2421]">
                          <input
                            type="checkbox"
                            checked={includeClosed}
                            onChange={(e) => setIncludeClosed(e.target.checked)}
                            className="rounded accent-[#006A4E]"
                          />
                          <span>{t('সম্পন্ন কন্ট্রাক্ট অন্তর্ভুক্ত করুন', 'Include closed contracts')}</span>
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={handleDownloadContractsCsv}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#006A4E] hover:underline cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {t('CSV ডাউনলোড', 'Download CSV')}
                      </button>
                    </div>
                  </div>

                  {filteredAllContracts.length === 0 ? (
                    <div className="p-10 text-center text-sm text-[#4A524D]">
                      {t('কোনো কন্ট্রাক্ট পাওয়া যায়নি।', 'No contracts found.')}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E8EEEA]">
                      {filteredAllContracts.map((c) => (
                        <div
                          key={c.id}
                          className="px-6 py-5 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center hover:bg-[#FAFBF9]"
                        >
                          <div className="sm:col-span-6 min-w-0">
                            <p className="font-display text-sm font-bold text-[#006A4E] truncate">
                              {c.title}
                            </p>
                            <p className="text-xs text-[#262B28] mt-0.5">{c.client}</p>
                            <p className="text-xs text-[#5B6560] mt-0.5">{c.dateLabel}</p>
                          </div>
                          <div className="sm:col-span-4 text-xs">
                            <p className="font-mono font-bold text-[#0A0C0B] tabular-nums">
                              {formatTaka(c.budget)}{' '}
                              <span className="font-sans font-normal text-[#4A524D]">
                                {t('বাজেট', 'Budget')}
                              </span>
                            </p>
                            <p className="text-[#4A524D] mt-0.5">
                              {c.status === 'active'
                                ? t('সক্রিয় কন্ট্রাক্ট', 'Active contract')
                                : t('সম্পন্ন', 'Completed')}
                            </p>
                          </div>
                          <div className="sm:col-span-2 flex sm:justify-end">
                            <button
                              type="button"
                              onClick={() => onNavigate('messages')}
                              className="px-3 py-1.5 text-xs font-semibold text-[#006A4E] border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-md cursor-pointer"
                            >
                              {t('মেসেজ', 'Message')}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB D: UPGRADED WORK DIARY (Synced with Windows 11 Time Tracker)  */}
            {/* ================================================================= */}
            {section === 'work-diary' && (
              <WorkDiaryPanel
                contracts={trackerContracts}
                sessions={trackedSessions}
                onSessionsChange={setTrackedSessions}
                onOpenTimeTracker={() => switchSection('time-tracker')}
              />
            )}

            {/* ================================================================= */}
            {/* TAB D2: WINDOWS 11 TIME TRACKER STUDIO (Windows-Only Edition)     */}
            {/* ================================================================= */}
            {section === 'time-tracker' && (
              <WindowsTimeTrackerStudio
                contracts={trackerContracts}
                sessions={trackedSessions}
                onSessionsChange={setTrackedSessions}
                onOpenWorkDiary={() => switchSection('work-diary')}
                onToggleFloatingTracker={() => setFloatingTrackerOpen((prev) => !prev)}
                floatingOpen={floatingTrackerOpen}
                onNavigate={onNavigate}
              />
            )}

            {/* ================================================================= */}
            {/* TAB D3: WEEKLY SUMMARY & TIMESHEET REPORT                         */}
            {/* ================================================================= */}
            {section === 'weekly-summary' && (
              <WeeklySummaryAndTimesheetPanel
                contracts={trackerContracts}
                sessions={trackedSessions}
                onOpenWorkDiary={() => switchSection('work-diary')}
              />
            )}

            {/* ================================================================= */}
            {/* TAB E (DEFAULT): MY JOBS / ACTIVE CONTRACTS (Images 8, 9, 10)     */}
            {/* ================================================================= */}
            {section === 'jobs' && (
              <div className="space-y-6">
                {/* Header Row matching Images 8–10 + Quick Windows Time Tracker Launch */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight">
                    {t('আমার কাজ (My Jobs)', 'My Jobs')}
                  </h1>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => switchSection('time-tracker')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#004432] hover:bg-[#003225] rounded-md transition-colors cursor-pointer"
                    >
                      <Monitor className="w-3.5 h-3.5 text-[#5CE6A0]" />
                      {t('Windows টাইম ট্র্যাকার', 'Windows Time Tracker')}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchSection('reports')}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#0A0C0B] hover:text-[#006A4E] cursor-pointer"
                    >
                      <span>{t('বর্তমানে উত্তোলনযোগ্য আয়:', 'Earnings available now:')}</span>
                      <span className="font-mono text-base font-bold text-[#006A4E] tabular-nums">
                        {formatTaka(availableEarnings)}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Guest Sign-In Prompt */}
                {!user && (
                  <div className="bg-white border border-[#D8DFDA] rounded-md p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#0A0C0B]">
                        {t(
                          'আপনার কন্ট্রাক্ট, প্রপোজাল ও আয় দেখতে সাইন ইন করুন',
                          'Sign in to track contracts, proposals, and BDT earnings'
                        )}
                      </h2>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onNavigate('login')}
                        className="px-4 py-2 text-sm font-medium text-[#0A0C0B] border border-[#D8DFDA] hover:bg-[#F6F7F5] rounded-md cursor-pointer"
                      >
                        {t('লগইন', 'Log In')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('signup')}
                        className="px-4 py-2 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                      >
                        {t('সাইন আপ', 'Sign Up')}
                      </button>
                    </div>
                  </div>
                )}

                {/* Active Contracts Card (Exact Images 8, 9, 10) */}
                <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                  <div className="px-6 pt-5 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <h2 className="font-display text-xl font-bold text-[#0A0C0B]">
                      {t('সক্রিয় কন্ট্রাক্ট', 'Active contracts')}
                    </h2>
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-[#4A524D] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={contractSearch}
                        onChange={(e) => setContractSearch(e.target.value)}
                        placeholder={t('কন্ট্রাক্ট খুঁজুন', 'Search contracts')}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-[#C6D1CA] rounded-md focus:outline-none focus:border-[#006A4E]"
                      />
                    </div>
                  </div>

                  {/* Underline Tabs: All | Active Milestones | Awaiting Milestones | Payment Requests */}
                  <div className="px-6 border-b border-[#D8DFDA] flex items-center gap-6 overflow-x-auto text-xs font-semibold">
                    {(
                      [
                        { key: 'all', label: t('সব', 'All') },
                        {
                          key: 'active-milestones',
                          label: `${t('সক্রিয় মাইলস্টোন', 'Active Milestones')} (${activeContractsOnly.filter((c) => c.hasActiveMilestone).length})`,
                        },
                        {
                          key: 'awaiting',
                          label: `${t('অপেক্ষমাণ মাইলস্টোন', 'Awaiting Milestones')} (0)`,
                        },
                        {
                          key: 'payment-requests',
                          label: `${t('পেমেন্ট অনুরোধ', 'Payment Requests')} (${activeContractsOnly.filter((c) => c.hasPaymentRequest).length})`,
                        },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setContractTab(tab.key)}
                        className={`pb-3 border-b-2 whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                          contractTab === tab.key
                            ? 'border-[#006A4E] text-[#006A4E]'
                            : 'border-transparent text-[#262B28] hover:text-[#0A0C0B]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {filteredActiveContracts.length === 0 ? (
                    <div className="p-10 text-center space-y-2">
                      <p className="font-display text-sm font-bold text-[#0A0C0B]">
                        {t('কোনো সক্রিয় কন্ট্রাক্ট নেই', 'No active contracts in this tab')}
                      </p>
                      <p className="text-xs text-[#4A524D]">
                        {t(
                          'আমার ফিড থেকে প্রপোজাল জমা দিন — ক্লায়েন্ট হায়ার করলে কন্ট্রাক্ট এখানে দেখাবে।',
                          'Submit proposals from My Feed — once a client hires you, your funded milestones appear here.'
                        )}
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E8EEEA]">
                      {filteredActiveContracts.map((c) => (
                        <div
                          key={c.id}
                          className="px-6 py-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                        >
                          <div className="md:col-span-5 min-w-0">
                            <p className="font-display text-sm font-bold text-[#006A4E] truncate">
                              {c.title}
                            </p>
                            <p className="text-xs text-[#4A524D] mt-0.5">
                              {t('ক্লায়েন্ট:', 'Hired by')} {c.client}
                            </p>
                          </div>
                          <div className="md:col-span-4 text-xs space-y-0.5">
                            <p className="font-mono font-bold text-[#0A0C0B] tabular-nums">
                              {formatTaka(c.budget)}{' '}
                              <span className="font-sans font-normal text-[#4A524D]">
                                {t('ফান্ডেড', 'funded')}
                              </span>
                            </p>
                            <p className="text-[#262B28]">{c.milestoneLabel}</p>
                            <p className="text-[#5B6560] font-mono tabular-nums">
                              {formatTaka(c.paid)} {t('পরিশোধিত', 'paid of')}{' '}
                              {formatTaka(c.budget)}
                            </p>
                          </div>
                          <div className="md:col-span-3 flex flex-wrap md:justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => switchSection('weekly-summary')}
                              className="px-3 py-2 text-xs font-semibold text-[#006A4E] border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-md whitespace-nowrap cursor-pointer"
                            >
                              {t('টাইমশিট দেখুন', 'See Timesheet')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSubmitMilestone(c.id, c.title)}
                              className="px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md whitespace-nowrap cursor-pointer"
                            >
                              {c.hasPaymentRequest
                                ? t('কাজ রিভিউ/পুনরায় জমা', 'Review or Resubmit Work')
                                : t('পেমেন্টের জন্য কাজ জমা দিন', 'Submit Work for Payment')}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-4 border-t border-[#E8EEEA] flex justify-center">
                    <button
                      type="button"
                      onClick={() => switchSection('contracts')}
                      className="px-4 py-2 text-xs font-semibold text-[#006A4E] border border-[#C6D1CA] hover:bg-[#F3F8F5] rounded-md cursor-pointer"
                    >
                      {t('সব কন্ট্রাক্ট দেখুন', 'View All Contracts')}
                    </button>
                  </div>
                </section>

                {/* Received Client Invitations */}
                <section className="bg-white border border-[#D8DFDA] rounded-md">
                  <div className="px-6 py-4 border-b border-[#D8DFDA] flex items-center justify-between gap-4">
                    <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                      {t('প্রাপ্ত ক্লায়েন্ট আমন্ত্রণ', 'Received client invitations')}
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('find-work', 'proposals')}
                      className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                    >
                      {t('সব প্রপোজাল দেখুন', 'Open My Proposals')}
                    </button>
                  </div>

                  {receivedInvitations.length === 0 ? (
                    <div className="px-6 py-6 text-xs text-[#4A524D]">
                      {t('এখনো কোনো সরাসরি আমন্ত্রণ আসেনি।', 'No direct client invitations yet.')}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E8EEEA]">
                      {receivedInvitations.map((inv) => (
                        <div
                          key={inv.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-display text-sm font-bold text-[#006A4E]">
                              {inv.jobTitle}
                            </p>
                            <p className="text-xs text-[#4A524D] mt-0.5">
                              {inv.clientName} · {translateStatus(inv.status)}
                            </p>
                          </div>
                          {inv.status === 'pending' && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => void updateInvitationStatus(inv.id, 'accepted')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {t('গ্রহণ করুন', 'Accept')}
                              </button>
                              <button
                                type="button"
                                onClick={() => void updateInvitationStatus(inv.id, 'declined')}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#D92338] hover:bg-[#FDF0F1] rounded-md cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                {t('প্রত্যাখ্যান', 'Decline')}
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Submitted Proposals Summary */}
                <section className="bg-white border border-[#D8DFDA] rounded-md">
                  <div className="px-6 py-4 border-b border-[#D8DFDA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                      {t('আপনার জমা দেওয়া প্রস্তাবনা', 'Your submitted proposals')}
                    </h2>
                    <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EDF1EE] rounded-md w-fit">
                      {(['all', 'submitted', 'shortlisted', 'hired', 'withdrawn'] as const).map(
                        (tab) => (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => setProposalFilter(tab)}
                            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                              proposalFilter === tab
                                ? 'bg-white text-[#0A0C0B] shadow-xs'
                                : 'text-[#2E3531] hover:text-[#0A0C0B]'
                            }`}
                          >
                            {tab === 'all' ? t('সব', 'All') : translateStatus(tab)}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {filteredProposals.length === 0 ? (
                    <div className="p-8 text-center text-xs text-[#4A524D]">
                      {t('এই বিভাগে কোনো প্রস্তাবনা নেই।', 'No proposals in this view.')}
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E8EEEA]">
                      {filteredProposals.map((proposal) => (
                        <div
                          key={proposal.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onNavigate('job-detail', proposal.jobId)}
                              className="font-display text-sm font-bold text-[#006A4E] hover:underline inline-flex items-center gap-1 text-left cursor-pointer"
                            >
                              {proposal.jobTitle}
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                            <p className="text-xs text-[#4A524D] mt-0.5">
                              {translateStatus(proposal.status)} ·{' '}
                              {translateDuration(proposal.estimatedDuration)}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-mono text-xs font-bold text-[#0A0C0B] tabular-nums">
                              {formatTaka(proposal.bidAmount, {
                                perHour: proposal.bidType === 'hourly',
                              })}
                            </span>
                            {proposal.status === 'submitted' && (
                              <button
                                type="button"
                                onClick={() => void updateProposalStatus(proposal, 'withdrawn')}
                                className="px-2.5 py-1 text-xs font-medium text-[#D92338] hover:bg-[#FDF0F1] rounded cursor-pointer"
                              >
                                {t('প্রত্যাহার', 'Withdraw')}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Saved Jobs Quick Strip */}
                {savedJobs.length > 0 && (
                  <section className="bg-white border border-[#D8DFDA] rounded-md">
                    <div className="px-6 py-4 border-b border-[#D8DFDA] flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                        {t('সেভ করা কাজ', 'Saved jobs')} ({savedJobs.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => onNavigate('find-work', 'saved')}
                        className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                      >
                        {t('সব দেখুন', 'View all')}
                      </button>
                    </div>
                    <div className="divide-y divide-[#E8EEEA]">
                      {savedJobs.slice(0, 3).map((job) => (
                        <div
                          key={job.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onNavigate('job-detail', job.id)}
                              className="font-display text-sm font-semibold text-[#0A0C0B] hover:text-[#006A4E] text-left cursor-pointer"
                            >
                              {job.title}
                            </button>
                            <p className="text-xs text-[#4A524D] mt-0.5 font-mono tabular-nums">
                              {translateCategory(job.category)} ·{' '}
                              {formatBudgetRange(job.budgetMin, job.budgetMax, job.budgetType)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onNavigate('job-detail', job.id)}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                            >
                              {t('আবেদন করুন', 'Apply')}
                            </button>
                            <button
                              type="button"
                              onClick={() => void toggleSaveJob(job.id)}
                              aria-label="Remove saved job"
                              className="p-1.5 text-[#4A524D] hover:text-[#D92338] border border-[#D8DFDA] rounded-md cursor-pointer"
                            >
                              <Bookmark className="w-3.5 h-3.5 fill-current" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Floating Docked Windows 11 Time Tracker App Overlay */}
      {floatingTrackerOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[348px] max-w-[calc(100vw-2rem)] drop-shadow-2xl">
          <TimeTrackerWidget
            contractOptions={trackerContracts}
            onSessionSaved={(next) => setTrackedSessions(next)}
            onOpenWorkDiary={() => switchSection('work-diary')}
            onOpenManualTime={() => switchSection('work-diary')}
            onClose={() => setFloatingTrackerOpen(false)}
            onNavigate={onNavigate}
          />
        </div>
      )}
    </div>
  );
}
