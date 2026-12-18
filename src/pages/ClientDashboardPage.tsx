import { useState } from 'react';
import {
  Plus,
  Briefcase,
  Users,
  Mail,
  MessageSquare,
  CreditCard,
  Settings,
  Shield,
  CheckCircle2,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { CATEGORIES, SUGGESTED_SKILLS } from '../data/catalog';
import { IdentityVerificationCenter } from '../components/IdentityVerificationCenter';
import { VerificationBadge, VerifiedBlueTick } from '../components/VerificationBadge';
import {
  SCHEMA_LIMITS,
  type AppRoute,
  type BudgetType,
  type ExperienceLevel,
  type JobStatus,
} from '../types/marketplace';

interface ClientDashboardPageProps {
  onNavigate: (route: AppRoute, id?: string) => void;
}

export function ClientDashboardPage({ onNavigate }: ClientDashboardPageProps) {
  const {
    user,
    account,
    privateInfo,
    myKycVerification,
    isAdmin,
    platformSettings,
    myClientJobs,
    incomingClientProposals,
    sentInvitations,
    paymentMethods,
    unreadMessagesCount,
    signInWithGoogle,
    createJob,
    updateJobStatus,
    updateProposalStatus,
    startOrOpenConversation,
  } = useMarketplace();
  const {
    t,
    formatTaka,
    formatBudgetRange,
    translateCategory,
    translateStatus,
    translateDuration,
  } = useLanguage();
  const canPostJobs = platformSettings.allowJobPostings || isAdmin;

  const [workspaceView, setWorkspaceView] = useState<'overview' | 'verification'>('overview');
  const [showPostModal, setShowPostModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [jobTab, setJobTab] = useState<'all' | 'open' | 'in_progress' | 'closed'>('all');

  // Post a Job form state (BDT Taka defaults)
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [budgetType, setBudgetType] = useState<BudgetType>('fixed');
  const [budgetMin, setBudgetMin] = useState('25000');
  const [budgetMax, setBudgetMax] = useState('45000');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('expert');
  const [duration, setDuration] = useState('1 to 3 months');
  const [clientLocation, setClientLocation] = useState(
    privateInfo?.city && privateInfo?.country
      ? `${privateInfo.city}, ${privateInfo.country}`
      : 'Dhaka, Bangladesh'
  );
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['React', 'TypeScript']);
  const [customSkill, setCustomSkill] = useState('');
  const [description, setDescription] = useState('');

  const filteredJobs = myClientJobs.filter((j) => (jobTab === 'all' ? true : j.status === jobTab));
  const openCount = myClientJobs.filter((j) => j.status === 'open').length;
  const hiredCount = incomingClientProposals.filter((p) => p.status === 'hired').length;
  const activeProposalsCount = incomingClientProposals.filter(
    (p) => p.status === 'submitted' || p.status === 'shortlisted'
  ).length;

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : prev.length < 10 ? [...prev, skill] : prev
    );
  };

  const addCustomSkill = () => {
    const clean = customSkill.trim().slice(0, 40);
    if (!clean) return;
    if (!selectedSkills.includes(clean) && selectedSkills.length < 10) {
      setSelectedSkills((prev) => [...prev, clean]);
    }
    setCustomSkill('');
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const createdId = await createJob({
        title,
        description,
        category,
        budgetType,
        budgetMin: Number(budgetMin),
        budgetMax: Number(budgetMax),
        experienceLevel,
        duration,
        skills: selectedSkills,
        clientLocation,
      });
      if (createdId) {
        setTitle('');
        setDescription('');
        setShowPostModal(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Workspace Sidebar */}
          <aside className="lg:col-span-3 space-y-6">
            <div className="bg-white border border-[#D8DFDA] rounded-lg p-5">
              <p className="text-xs text-slate-500">{t('ক্লায়েন্ট ওয়ার্কস্পেস', 'Client Workspace')}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <h2 className="font-display text-lg font-bold text-[#0A0C0B] truncate">
                  {privateInfo?.companyName || account?.displayName || t('হায়ারিং টিম', 'Hiring Team')}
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
              <p className="text-xs text-slate-500 mt-2">
                {paymentMethods.some((m) => m.purpose === 'billing')
                  ? t('বিলিং মাধ্যম ভেরিফাইড', 'Billing method verified')
                  : t('ভেরিফাই করতে বিলিং মাধ্যম যোগ করুন', 'Add a billing method to verify')}
              </p>

              <nav className="mt-5 pt-4 border-t border-slate-100 space-y-1 text-sm">
                <button
                  type="button"
                  onClick={() => setWorkspaceView('overview')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg font-medium cursor-pointer ${
                    workspaceView === 'overview'
                      ? 'bg-[#E8F4EF] text-[#00503A] font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Briefcase className="w-4 h-4 shrink-0" />
                  {t('ড্যাশবোর্ড ও জবসমূহ', 'Dashboard & Jobs')}
                </button>
                <button
                  type="button"
                  onClick={() => setWorkspaceView('verification')}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg font-medium cursor-pointer ${
                    workspaceView === 'verification'
                      ? 'bg-[#E8F5FE] text-[#0369A1] font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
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
                  onClick={() => onNavigate('search-talent')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  <Users className="w-4 h-4 shrink-0 text-slate-500" />
                  {t('ট্যালেন্ট খুঁজুন', 'Search Talent')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('invitations')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Mail className="w-4 h-4 shrink-0 text-slate-500" />
                    {t('বিওয়াইও ও আমন্ত্রণ', 'BYO & Invitations')}
                  </span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {sentInvitations.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('messages')}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <MessageSquare className="w-4 h-4 shrink-0 text-slate-500" />
                    {t('মেসেজ', 'Messages')}
                  </span>
                  {unreadMessagesCount > 0 && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-[3px] bg-[#D92338] text-white font-mono text-[11px] font-bold tabular-nums">
                      {unreadMessagesCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('billing')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  <CreditCard className="w-4 h-4 shrink-0 text-slate-500" />
                  {t('বিলিং ও পেমেন্ট', 'Billing & Deposits')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('client-info')}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
                >
                  <Settings className="w-4 h-4 shrink-0 text-slate-500" />
                  {t('ক্লায়েন্ট তথ্য', 'Client Info')}
                </button>
                {isAdmin && (
                  <div className="pt-2 mt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onNavigate('super-admin')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#FDF0F1] text-[#D92338] hover:bg-[#FCE2E5] text-xs font-semibold cursor-pointer"
                    >
                      <Shield className="w-4 h-4 shrink-0" />
                      {t('সুপার অ্যাডমিন ড্যাশবোর্ড', 'Super Admin Dashboard')}
                    </button>
                  </div>
                )}
              </nav>
            </div>

            {/* Quick Setup Checklist */}
            <div className="bg-white border border-[#D8DFDA] rounded-lg p-5">
              <h3 className="font-display text-sm font-semibold text-[#0A0C0B] mb-3">
                {t('হায়ারিং প্রস্তুতি', 'Hiring readiness')}
              </h3>
              <ul className="space-y-3 text-xs text-slate-600">
                <li className="flex items-start justify-between gap-2">
                  <span>{t('কোম্পানি প্রোফাইল ও ঠিকানা', 'Company profile & address')}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('client-info')}
                    className="font-medium text-[#00503A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {privateInfo?.companyName ? t('সম্পন্ন', 'Completed') : t('সেটআপ করুন', 'Set up')}
                  </button>
                </li>
                <li className="flex items-start justify-between gap-2">
                  <span>{t('বিলিং ডিপোজিট মাধ্যম', 'Billing deposit method')}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('billing')}
                    className="font-medium text-[#00503A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {paymentMethods.some((m) => m.purpose === 'billing')
                      ? t('ভেরিফাইড', 'Verified')
                      : t('যোগ করুন', 'Add')}
                  </button>
                </li>
                <li className="flex items-start justify-between gap-2">
                  <span>{t('প্রথম জব পোস্ট প্রকাশিত', 'First job brief published')}</span>
                  <span className="font-mono text-[#0A0C0B] tabular-nums">
                    {myClientJobs.length > 0 ? t('সম্পন্ন', 'Done') : t('বাকি', 'Pending')}
                  </span>
                </li>
              </ul>
            </div>
          </aside>

          {/* Main Dashboard Viewport */}
          <main className="lg:col-span-9 space-y-6">
            {workspaceView === 'verification' ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {t('ক্লায়েন্ট হাব / পরিচয় ভেরিফিকেশন', 'Client Hub / Identity Verification')}
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight mt-0.5">
                    {t('ক্লায়েন্ট ভেরিফিকেশন ও Blue Tick সেন্টার', 'Client Verification & Blue Tick Center')}
                  </h1>
                </div>
                <IdentityVerificationCenter role="client" />
              </div>
            ) : (
              <>
            {/* Header Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {t('ক্লায়েন্ট হাব / ওভারভিউ', 'Client Hub / Overview')}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight mt-0.5">
                  {t('ক্লায়েন্ট ড্যাশবোর্ড', 'Client Dashboard')}
                </h1>
              </div>
              {user ? (
                <button
                  type="button"
                  disabled={!canPostJobs}
                  onClick={() => setShowPostModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#D92338] hover:bg-[#B81B2E] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {canPostJobs
                    ? t('নতুন জব পোস্ট করুন', 'Post a Job')
                    : t('জব পোস্ট স্থগিত', 'Job Postings Paused')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('জব পোস্ট করতে সাইন ইন করুন', 'Sign In to Post Jobs')}
                </button>
              )}
            </div>

            {!canPostJobs && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-5 py-3.5 text-xs text-amber-900">
                {t(
                  'নতুন জব পোস্ট করা সাময়িকভাবে DownWorksUp অ্যাডমিনিস্ট্রেটর দ্বারা স্থগিত রাখা হয়েছে। বিদ্যমান জব ও প্রস্তাবনা পর্যালোচনা চালু রয়েছে।',
                  'New job postings are temporarily paused by the DownWorksUp administrator. Existing job briefs and proposal reviews remain active.'
                )}
              </div>
            )}

            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 bg-white border border-[#D8DFDA] rounded-lg divide-y md:divide-y-0 md:divide-x divide-[#D8DFDA]">
              <div className="p-5">
                <p className="text-xs text-slate-500">{t('খোলা জব পোস্ট', 'Open Job Postings')}</p>
                <p className="font-mono text-2xl font-semibold text-[#0A0C0B] tabular-nums mt-1">
                  {openCount}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-slate-500">
                  {t('রিভিউয়ের অপেক্ষায় প্রস্তাবনা', 'Proposals to Review')}
                </p>
                <p className="font-mono text-2xl font-semibold text-[#0A0C0B] tabular-nums mt-1">
                  {activeProposalsCount}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-slate-500">{t('সক্রিয় কন্ট্রাক্ট', 'Active Contracts')}</p>
                <p className="font-mono text-2xl font-semibold text-[#0A0C0B] tabular-nums mt-1">
                  {hiredCount}
                </p>
              </div>
              <div className="p-5">
                <p className="text-xs text-slate-500">{t('অপেক্ষমাণ আমন্ত্রণ', 'Pending Invitations')}</p>
                <p className="font-mono text-2xl font-semibold text-[#0A0C0B] tabular-nums mt-1">
                  {sentInvitations.filter((i) => i.status === 'pending').length}
                </p>
              </div>
            </div>

            {/* Sign-in Prompt Banner if Guest */}
            {!user && (
              <div className="bg-white border border-[#D8DFDA] rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0A0C0B]">
                    {t(
                      'লাইভ জব প্রকাশ ও প্রস্তাবনা ট্র্যাক করতে সাইন ইন করুন',
                      'Sign in to publish live jobs and track proposals'
                    )}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    {t(
                      'আপনার পোস্ট করা জব, শর্টলিস্টেড প্রস্তাবনা, বিওয়াইও আমন্ত্রণ ও বিলিং মাধ্যম আপনার DownWorksUp অ্যাকাউন্টে নিরাপদে সংরক্ষিত থাকে।',
                      'Your posted job briefs, shortlisted proposals, BYO invitations, and billing methods sync privately to your DownWorksUp account.'
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#004432] hover:bg-[#003628] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('গুগল দিয়ে চালিয়ে যান', 'Continue with Google')}
                </button>
              </div>
            )}

            {/* Your Job Postings */}
            <section className="bg-white border border-[#D8DFDA] rounded-lg">
              <div className="px-6 py-4 border-b border-[#D8DFDA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-display text-base font-semibold text-[#0A0C0B]">
                  {t('আপনার জব পোস্টসমূহ', 'Your job postings')}
                </h2>
                <div className="flex items-center gap-1 p-1 bg-[#EDF1EE] rounded-lg w-fit">
                  {(['all', 'open', 'in_progress', 'closed'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setJobTab(tab)}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        jobTab === tab
                          ? 'bg-white text-[#0A0C0B] shadow-xs'
                          : 'text-slate-600 hover:text-[#0A0C0B]'
                      }`}
                    >
                      {tab === 'all' ? t('সব', 'All') : translateStatus(tab)}
                    </button>
                  ))}
                </div>
              </div>

              {filteredJobs.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="font-display text-base font-semibold text-[#0A0C0B]">
                    {t('এখনো কোনো জব পোস্ট নেই', 'No job postings yet')}
                  </p>
                  <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                    {t(
                      'DownWorksUp-এ দক্ষ স্বাধীন বিশেষজ্ঞদের কাছ থেকে প্রস্তাবনা পেতে আপনার প্রথম প্রজেক্ট ব্রিফ প্রকাশ করুন।',
                      'Publish your first project brief to start receiving tailored proposals from independent specialists on DownWorksUp.'
                    )}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => (user ? setShowPostModal(true) : void signInWithGoogle())}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t('প্রথম জব পোস্ট করুন', 'Post Your First Job')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('search-talent')}
                      className="px-4 py-2 text-sm font-medium text-slate-700 border border-[#D8DFDA] hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t('ট্যালেন্ট ডিরেক্টরি দেখুন', 'Browse Talent Directory')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[#D8DFDA]">
                  {filteredJobs.map((job) => {
                    const jobProposals = incomingClientProposals.filter((p) => p.jobId === job.id);
                    return (
                      <div
                        key={job.id}
                        className="px-6 py-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mb-1">
                            <span
                              className={`font-medium ${
                                job.status === 'open'
                                  ? 'text-[#00503A]'
                                  : job.status === 'in_progress'
                                    ? 'text-amber-700'
                                    : 'text-slate-500'
                              }`}
                            >
                              {translateStatus(job.status)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{translateCategory(job.category)}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatBudgetRange(job.budgetMin, job.budgetMax, job.budgetType)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {jobProposals.length}{' '}
                              {t('প্রস্তাবনা', jobProposals.length === 1 ? 'proposal' : 'proposals')}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate('job-detail', job.id)}
                            className="font-display text-base font-semibold text-[#0A0C0B] hover:text-[#00503A] text-left inline-flex items-center gap-1 cursor-pointer"
                          >
                            {job.title}
                            <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                          <p className="text-xs text-slate-500 mt-1 truncate">
                            {job.skills.join(' · ')}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {job.status !== 'closed' && (
                            <select
                              aria-label={`Change status for ${job.title}`}
                              value={job.status}
                              onChange={(e) =>
                                void updateJobStatus(job.id, e.target.value as JobStatus)
                              }
                              className="text-xs font-medium text-slate-700 bg-white border border-[#D8DFDA] rounded-lg px-2.5 py-2 cursor-pointer focus:outline-none focus:border-slate-400"
                            >
                              <option value="open">{t('খোলা', 'Open')}</option>
                              <option value="in_progress">{t('চলমান', 'In Progress')}</option>
                              <option value="closed">{t('জব বন্ধ করুন', 'Close Job')}</option>
                            </select>
                          )}
                          <button
                            type="button"
                            onClick={() => onNavigate('job-detail', job.id)}
                            className="px-3 py-2 text-xs font-medium text-slate-700 border border-[#D8DFDA] hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t('বিস্তারিত দেখুন', 'View Brief')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Incoming Proposals Review Table */}
            <section className="bg-white border border-[#D8DFDA] rounded-lg">
              <div className="px-6 py-4 border-b border-[#D8DFDA] flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0A0C0B]">
                    {t('আগত ফ্রিল্যান্সার প্রস্তাবনা', 'Incoming freelancer proposals')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t(
                      'প্রার্থীদের শর্টলিস্ট করুন অথবা সরাসরি নিয়োগের সিদ্ধান্ত নিন।',
                      'Shortlist candidates or issue a direct hire decision.'
                    )}
                  </p>
                </div>
              </div>

              {incomingClientProposals.length === 0 ? (
                <div className="px-6 py-8 text-sm text-slate-500">
                  {t(
                    'আপনার লাইভ জবগুলোতে ফ্রিল্যান্সাররা প্রস্তাবনা জমা দিলে তা এখানে রিয়েল-টাইমে দেখা যাবে।',
                    'Proposals submitted by freelancers to your live jobs will appear here in real time.'
                  )}
                </div>
              ) : (
                <div className="divide-y divide-[#D8DFDA]">
                  {incomingClientProposals.map((proposal) => (
                    <div key={proposal.id} className="px-6 py-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                            <span className="font-semibold text-[#0A0C0B]">
                              {proposal.freelancerName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{proposal.jobTitle}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-slate-700">
                              {t('অবস্থা:', 'Status:')} {translateStatus(proposal.status)}
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                            {proposal.coverLetter}
                          </p>
                        </div>
                        <div className="sm:text-right shrink-0">
                          <p className="font-mono text-sm font-semibold text-[#0A0C0B] tabular-nums">
                            {formatTaka(proposal.bidAmount, {
                              perHour: proposal.bidType === 'hourly',
                            })}
                            {proposal.bidType === 'fixed' ? t(' (ফিক্সড)', ' fixed') : ''}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {translateDuration(proposal.estimatedDuration)}
                          </p>
                        </div>
                      </div>

                      {(proposal.status === 'submitted' || proposal.status === 'shortlisted') && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={async () => {
                              const convId = await startOrOpenConversation({
                                otherUserId: proposal.freelancerId,
                                otherUserName: proposal.freelancerName,
                                otherUserRole: 'Freelancer',
                                jobTitle: proposal.jobTitle,
                              });
                              if (convId) onNavigate('messages', convId);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#00503A] border border-[#006A4E]/40 bg-[#E8F4EF] hover:bg-[#D9EFE6] rounded-lg cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            {t('মেসেজ', 'Message')}
                          </button>
                          {proposal.status === 'submitted' && (
                            <button
                              type="button"
                              onClick={() => void updateProposalStatus(proposal, 'shortlisted')}
                              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-[#D8DFDA] hover:bg-slate-50 rounded-lg cursor-pointer"
                            >
                              {t('শর্টলিস্ট করুন', 'Shortlist')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void updateProposalStatus(proposal, 'hired')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#006A4E] hover:bg-[#00503A] rounded-lg cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {t('ফ্রিল্যান্সার নিয়োগ দিন', 'Hire Freelancer')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void updateProposalStatus(proposal, 'declined')}
                            className="px-3 py-1.5 text-xs font-medium text-[#D92338] hover:bg-[#FDF0F1] rounded-lg cursor-pointer"
                          >
                            {t('প্রত্যাখ্যান করুন', 'Decline')}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
              </>
            )}
          </main>
        </div>
      </div>

      {/* Post a Job Modal */}
      {showPostModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-job-title"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#D8DFDA] rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-[#D8DFDA] flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 id="post-job-title" className="font-display text-lg font-bold text-[#0A0C0B]">
                {t('নতুন জব ব্রিফ পোস্ট করুন', 'Post a new job brief')}
              </h2>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                aria-label={t('বন্ধ করুন', 'Close dialog')}
                className="p-1.5 text-slate-500 hover:text-[#0A0C0B] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateJob(e)} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                  {t('জবের শিরোনাম', 'Job title')}
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t(
                    'যেমন: অ্যানালিটিক্স পোর্টালের জন্য সিনিয়র ফ্রন্টএন্ড ইঞ্জিনিয়ার',
                    'e.g., Senior Frontend Engineer for Analytics Portal'
                  )}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('ক্যাটাগরি', 'Category')}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {translateCategory(c)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('অভিজ্ঞতার স্তর', 'Experience level')}
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                  >
                    <option value="entry">{t('নতুন (Entry)', 'Entry')}</option>
                    <option value="intermediate">{t('মধ্যম (Intermediate)', 'Intermediate')}</option>
                    <option value="expert">{t('বিশেষজ্ঞ (Expert)', 'Expert')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('বিলিং মডেল', 'Billing model')}
                  </label>
                  <div className="flex items-center gap-1 p-1 bg-[#EDF1EE] rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setBudgetType('fixed');
                        setBudgetMin('25000');
                        setBudgetMax('45000');
                      }}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        budgetType === 'fixed'
                          ? 'bg-white text-[#0A0C0B] shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {t('ফিক্সড-প্রাইস', 'Fixed-price')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBudgetType('hourly');
                        setBudgetMin('1500');
                        setBudgetMax('2800');
                      }}
                      className={`flex-1 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                        budgetType === 'hourly'
                          ? 'bg-white text-[#0A0C0B] shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {t('ঘণ্টাভিত্তিক', 'Hourly')}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {budgetType === 'hourly'
                      ? t('সর্বনিম্ন রেট (ন্যূনতম ৳১০০/ঘণ্টা)', 'Min Rate (Min ৳100/hr)')
                      : t('সর্বনিম্ন বাজেট (ন্যূনতম ৳৫০০)', 'Min Budget (Min ৳500)')}
                  </label>
                  <input
                    type="number"
                    required
                    min={
                      budgetType === 'fixed'
                        ? SCHEMA_LIMITS.FIXED_BUDGET_MIN
                        : SCHEMA_LIMITS.HOURLY_BUDGET_MIN
                    }
                    max={SCHEMA_LIMITS.BUDGET_MAX}
                    value={budgetMin}
                    onChange={(e) => setBudgetMin(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {budgetType === 'hourly'
                      ? t('সর্বোচ্চ রেট (৳/ঘণ্টা)', 'Max Rate (৳/hr)')
                      : t('সর্বোচ্চ বাজেট (৳)', 'Max Budget (৳)')}
                  </label>
                  <input
                    type="number"
                    required
                    min={
                      budgetType === 'fixed'
                        ? SCHEMA_LIMITS.FIXED_BUDGET_MIN
                        : SCHEMA_LIMITS.HOURLY_BUDGET_MIN
                    }
                    max={SCHEMA_LIMITS.BUDGET_MAX}
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('সম্ভাব্য সময়কাল', 'Expected duration')}
                  </label>
                  <select
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                  >
                    <option value="Less than 1 month">{t('১ মাসের কম', 'Less than 1 month')}</option>
                    <option value="1 to 3 months">{t('১ থেকে ৩ মাস', '1 to 3 months')}</option>
                    <option value="3 to 6 months">{t('৩ থেকে ৬ মাস', '3 to 6 months')}</option>
                    <option value="More than 6 months">{t('৬ মাসের বেশি', 'More than 6 months')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('টিমের অবস্থান', 'Team location')}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={clientLocation}
                    onChange={(e) => setClientLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                  {t('প্রয়োজনীয় দক্ষতা', 'Required skills')} ({selectedSkills.length}/10)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {SUGGESTED_SKILLS.slice(0, 14).map((skill) => {
                    const active = selectedSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#E8F4EF] border-[#006A4E] text-[#00503A]'
                            : 'bg-white border-[#D8DFDA] text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomSkill();
                      }
                    }}
                    placeholder={t('নিজস্ব দক্ষতা যোগ করুন...', 'Add custom skill...')}
                    className="flex-1 px-3 py-2 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                  <button
                    type="button"
                    onClick={addCustomSkill}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-[#D8DFDA] hover:bg-slate-50 rounded-lg cursor-pointer"
                  >
                    {t('যোগ করুন', 'Add')}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                  {t('প্রজেক্টের বিবরণ ও ডেলিভারেবলস', 'Project scope & deliverables')}
                </label>
                <textarea
                  required
                  minLength={20}
                  maxLength={4000}
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t(
                    'প্রজেক্টের প্রেক্ষাপট, মূল মাইলস্টোন, টেকনিক্যাল স্ট্যাক এবং প্রত্যাশিত ফলাফল বিস্তারিত লিখুন...',
                    'Describe the context, key milestones, technical stack, and success criteria...'
                  )}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#D8DFDA]">
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-[#EDF1EE] rounded-lg cursor-pointer"
                >
                  {t('বাতিল', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {submitting
                    ? t('প্রকাশ হচ্ছে...', 'Publishing...')
                    : t('জব ব্রিফ প্রকাশ করুন', 'Publish Job Brief')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
