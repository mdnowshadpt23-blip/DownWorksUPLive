import { useState } from 'react';
import { ArrowLeft, Bookmark, CheckCircle2, MapPin, Send } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import {
  formatAccountLiveDate,
  formatOnlineForDuration,
  formatRelativeDuration,
  getClientPresence,
  usePresenceMinuteTick,
} from '../data/presenceTracker';
import { VerificationBadge } from '../components/VerificationBadge';
import { SCHEMA_LIMITS, type AppRoute } from '../types/marketplace';

interface JobDetailPageProps {
  jobId: string;
  onNavigate: (route: AppRoute, id?: string) => void;
}

export function JobDetailPage({ jobId, onNavigate }: JobDetailPageProps) {
  const {
    user,
    platformSettings,
    allJobs,
    myClientJobs,
    savedJobIds,
    mySubmittedProposals,
    getVerificationBadge,
    signInWithGoogle,
    toggleSaveJob,
    submitProposal,
  } = useMarketplace();
  const {
    lang,
    t,
    formatTaka,
    formatBudgetRange,
    translateCategory,
    translateExperience,
    translateStatus,
    translateDuration,
    localizeJob,
  } = useLanguage();
  const presenceTick = usePresenceMinuteTick();

  const rawJob = allJobs.find((j) => j.id === jobId) || myClientJobs.find((j) => j.id === jobId);
  const job = rawJob ? localizeJob(rawJob) : undefined;

  const [bidAmount, setBidAmount] = useState<string>(
    job ? String(Math.round((job.budgetMin + job.budgetMax) / 2)) : '1500'
  );
  const [estimatedDuration, setEstimatedDuration] = useState(job?.duration || '1 to 3 months');
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!job) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
          {t('প্রজেক্টটি পাওয়া যায়নি', 'Job brief not found')}
        </h1>
        <p className="text-sm text-[#262B28] mt-2">
          {t(
            'এই প্রজেক্টটি হয়তো বন্ধ হয়ে গেছে অথবা মুছে ফেলা হয়েছে।',
            'This posting may have been closed or removed.'
          )}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('find-work')}
          className="mt-6 px-4 py-2 text-sm font-medium text-white bg-[#004432] rounded-lg cursor-pointer"
        >
          {t('কাজের তালিকায় ফিরুন', 'Back to Find Work')}
        </button>
      </div>
    );
  }

  const isSaved = savedJobIds.includes(job.id);
  const isOwnJob = user?.uid === job.clientId;
  const existingProposal = mySubmittedProposals.find(
    (p) => p.jobId === job.id && p.status !== 'withdrawn'
  );

  const numericBid = Math.max(0, Number(bidAmount) || 0);
  const feePercent = platformSettings.platformFeePercent;
  const serviceFee = Math.round(numericBid * (feePercent / 100) * 100) / 100;
  const netReceive = Math.max(0, Math.round((numericBid - serviceFee) * 100) / 100);

  const handleProposalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      void signInWithGoogle();
      return;
    }
    setSubmitting(true);
    try {
      const ok = await submitProposal(job, {
        bidAmount: numericBid,
        estimatedDuration,
        coverLetter,
      });
      if (ok) {
        setCoverLetter('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          type="button"
          onClick={() => onNavigate('find-work')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#262B28] hover:text-[#0A0C0B] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('কাজের তালিকায় ফিরুন', 'Back to Find Work')}
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Job Brief & Proposal Composer */}
          <div className="lg:col-span-8 space-y-6">
            <article className="bg-white border border-[#D8DFDA] rounded-lg divide-y divide-[#D8DFDA]">
              <div className="p-6 sm:p-8">
                <p className="text-xs text-[#4A524D] mb-2">
                  {job.postedLabel || t('লাইভ ক্লায়েন্ট পোস্ট', 'Live Client Post')} ·{' '}
                  {translateCategory(job.category)} · {translateExperience(job.experienceLevel)}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight leading-snug">
                  {job.title}
                </h1>
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0A0C0B] mb-2">
                    {t('প্রজেক্টের বিবরণ', 'Project overview')}
                  </h2>
                  <p className="text-sm text-[#141816] leading-relaxed whitespace-pre-line">
                    {job.description}
                  </p>
                </div>

                {job.deliverables && job.deliverables.length > 0 && (
                  <div className="pt-2">
                    <h3 className="font-display text-sm font-semibold text-[#0A0C0B] mb-2.5">
                      {t('প্রত্যাশিত ডেলিভারেবলস', 'Expected deliverables')}
                    </h3>
                    <ul className="space-y-2 text-sm text-[#141816]">
                      {job.deliverables.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#006A4E] mt-0.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <p className="font-mono text-base font-semibold text-[#0A0C0B] tabular-nums">
                    {formatBudgetRange(job.budgetMin, job.budgetMax, job.budgetType)}
                  </p>
                  <p className="text-xs text-[#4A524D] mt-0.5">
                    {job.budgetType === 'hourly'
                      ? t('ঘণ্টাভিত্তিক রেট সীমা', 'Hourly rate range')
                      : t('ফিক্সড বাজেট (টাকা)', 'Fixed-price budget (BDT)')}
                  </p>
                </div>
                <div>
                  <p className="text-base font-semibold text-[#0A0C0B]">
                    {translateExperience(job.experienceLevel)}
                  </p>
                  <p className="text-xs text-[#4A524D] mt-0.5">
                    {t('অভিজ্ঞতার স্তর', 'Experience level')}
                  </p>
                </div>
                <div>
                  <p className="text-base font-semibold text-[#0A0C0B]">
                    {translateDuration(job.duration)}
                  </p>
                  <p className="text-xs text-[#4A524D] mt-0.5">
                    {t('প্রজেক্টের সময়সীমা', 'Project timeline')}
                  </p>
                </div>
              </div>

              <div className="p-6 sm:p-8">
                <h3 className="font-display text-sm font-semibold text-[#0A0C0B] mb-2">
                  {t('প্রয়োজনীয় দক্ষতা', 'Skills and expertise')}
                </h3>
                <p className="text-sm text-[#262B28]">{job.skills.join(' · ')}</p>
              </div>
            </article>

            {/* Submit Proposal Section */}
            <section className="bg-white border border-[#D8DFDA] rounded-lg p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-[#0A0C0B] mb-1">
                {t('প্রপোজাল জমা দিন', 'Submit a proposal')}
              </h2>
              <p className="text-sm text-[#262B28] mb-6">
                {t(
                  'আপনার বাজেট প্রস্তাব করুন এবং এই কাজের জন্য আপনার প্রাসঙ্গিক অভিজ্ঞতা তুলে ধরুন।',
                  'Propose your BDT terms and explain your relevant experience for this brief.'
                )}
              </p>

              {isOwnJob ? (
                <div className="p-4 bg-[#F6F7F5] border border-[#D8DFDA] rounded-lg text-sm text-[#141816]">
                  {t(
                    'এই জবটি আপনি পোস্ট করেছেন। আগত প্রপোজালগুলো দেখতে যান',
                    'You posted this job brief. Manage incoming proposals from your'
                  )}{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('client-dashboard')}
                    className="font-medium text-[#00503A] hover:underline cursor-pointer"
                  >
                    {t('ক্লায়েন্ট ড্যাশবোর্ড', 'Client Dashboard')}
                  </button>
                  ।
                </div>
              ) : existingProposal ? (
                <div className="p-5 bg-[#E8F4EF] border border-[#006A4E]/30 rounded-lg space-y-2">
                  <p className="text-sm font-semibold text-[#00503A]">
                    {t('প্রপোজাল জমা দেওয়া হয়েছে', 'Proposal already submitted')} (
                    {translateStatus(existingProposal.status)})
                  </p>
                  <p className="text-xs text-[#141816] font-mono tabular-nums">
                    {t('আপনার বিড:', 'Your bid:')}{' '}
                    {formatTaka(existingProposal.bidAmount, {
                      perHour: existingProposal.bidType === 'hourly',
                    })}
                    {existingProposal.bidType === 'fixed' ? ` ${t('ফিক্সড', 'fixed')}` : ''} ·{' '}
                    {translateDuration(existingProposal.estimatedDuration)}
                  </p>
                  <p className="text-sm text-[#141816] pt-1">{existingProposal.coverLetter}</p>
                </div>
              ) : job.status !== 'open' ? (
                <p className="text-sm text-[#262B28]">
                  {t(
                    `এই জব পোস্টটি বর্তমানে ${translateStatus(job.status)} অবস্থায় রয়েছে এবং নতুন প্রপোজাল গ্রহণ করছে না।`,
                    `This job posting is currently ${job.status.replace('_', ' ')} and not accepting new proposals.`
                  )}
                </p>
              ) : (
                <form onSubmit={(e) => void handleProposalSubmit(e)} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                        {job.budgetType === 'hourly'
                          ? t('প্রস্তাবিত ঘণ্টাভিত্তিক রেট (ন্যূনতম ৳১০০/ঘণ্টা)', 'Proposed hourly rate (Min ৳100/hr)')
                          : t('প্রস্তাবিত ফিক্সড বিড (ন্যূনতম ৳৫০০)', 'Proposed fixed bid (Min ৳500)')}
                      </label>
                      <input
                        type="number"
                        required
                        min={
                          job.budgetType === 'fixed'
                            ? SCHEMA_LIMITS.FIXED_BUDGET_MIN
                            : SCHEMA_LIMITS.HOURLY_BUDGET_MIN
                        }
                        max={SCHEMA_LIMITS.BUDGET_MAX}
                        value={bidAmount}
                        onChange={(e) => setBidAmount(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                        {t('সম্ভাব্য ডেলিভারি সময়', 'Estimated delivery window')}
                      </label>
                      <select
                        value={estimatedDuration}
                        onChange={(e) => setEstimatedDuration(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                      >
                        <option value="Less than 1 month">{translateDuration('Less than 1 month')}</option>
                        <option value="1 to 3 months">{translateDuration('1 to 3 months')}</option>
                        <option value="3 to 6 months">{translateDuration('3 to 6 months')}</option>
                        <option value="More than 6 months">{translateDuration('More than 6 months')}</option>
                      </select>
                    </div>
                  </div>

                  {/* Transparent Fee Breakdown */}
                  <div className="bg-[#F6F7F5] border border-[#D8DFDA] rounded-lg p-4 grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <p className="text-[#4A524D]">{t('ক্লায়েন্ট দেবেন', 'Client Pays')}</p>
                      <p className="font-mono text-sm font-semibold text-[#0A0C0B] tabular-nums mt-0.5">
                        {formatTaka(numericBid, { perHour: job.budgetType === 'hourly' })}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#4A524D]">
                        {t(`${feePercent}% সার্ভিস ফি`, `${feePercent}% Service Fee`)}
                      </p>
                      <p className="font-mono text-sm font-medium text-[#D92338] tabular-nums mt-0.5">
                        -{formatTaka(serviceFee, { perHour: job.budgetType === 'hourly' })}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#4A524D]">{t('আপনি পাবেন', 'You Receive')}</p>
                      <p className="font-mono text-sm font-semibold text-[#00503A] tabular-nums mt-0.5">
                        {formatTaka(netReceive, { perHour: job.budgetType === 'hourly' })}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                      {t('কভার লেটার', 'Cover letter')}
                    </label>
                    <textarea
                      required
                      minLength={20}
                      maxLength={3000}
                      rows={5}
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder={t(
                        'কাজটি কীভাবে সম্পন্ন করবেন, আপনার পূর্বের অভিজ্ঞতা এবং সাপ্তাহিক সময়সূচি সংক্ষেপে লিখুন...',
                        'Outline how you would approach the deliverables, share relevant shipped work, and note your weekly availability...'
                      )}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    {!user && (
                      <p className="text-xs text-[#4A524D]">
                        {t(
                          'প্রপোজাল জমা দিতে Google দিয়ে সাইন ইন করতে হবে।',
                          'You will sign in with Google to submit your proposal.'
                        )}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      {submitting
                        ? t('জমা হচ্ছে...', 'Submitting...')
                        : t('প্রপোজাল জমা দিন', 'Submit Proposal')}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>

          {/* Right Client Context Panel */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-[#D8DFDA] rounded-lg p-6 space-y-4">
              <button
                type="button"
                onClick={() => void toggleSaveJob(job.id)}
                className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                  isSaved
                    ? 'border-[#006A4E] bg-[#E8F4EF] text-[#00503A]'
                    : 'border-[#D8DFDA] text-[#141816] hover:bg-[#F3F8F5]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                {isSaved ? t('সেভ করা হয়েছে', 'Saved Job') : t('কাজটি সেভ করুন', 'Save Job')}
              </button>

              <div className="pt-4 border-t border-[#D8DFDA] space-y-3">
                <h3 className="font-display text-sm font-semibold text-[#0A0C0B]">
                  {t('ক্লায়েন্ট সম্পর্কে', 'About the client')}
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-bold text-[#0A0C0B]">{job.clientName}</p>
                  <VerificationBadge
                    badge={getVerificationBadge(job.clientId, 'client')}
                    variant="icon"
                  />
                  <VerificationBadge badge={getVerificationBadge(job.clientId, 'client')} />
                </div>
                {(() => {
                  const clientPresence = getClientPresence(
                    job.clientId,
                    job.clientName,
                    job.clientLocation,
                    user?.uid,
                    presenceTick
                  );
                  return (
                    <div className="space-y-1.5 text-xs">
                      {clientPresence.isOnline ? (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 text-[#00503A] dark:text-emerald-300 font-semibold">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          {t('ক্লায়েন্ট এখন অনলাইন', 'Client online now')} ·{' '}
                          {formatOnlineForDuration(clientPresence.onlineDurationMinutes, lang)}
                        </div>
                      ) : (
                        <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F3F5F4] dark:bg-[#132920] border border-[#D8DFDA] dark:border-[#1E4435] text-[#4A524D] dark:text-[#A9C2B6]">
                          <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                          <span>
                            {t(
                              `${formatRelativeDuration(clientPresence.offlineMinutesAgo, 'bn')} অফলাইনে গেছেন · সর্বশেষ অনলাইন ${formatRelativeDuration(clientPresence.offlineMinutesAgo, 'bn')}`,
                              `Went offline ${formatRelativeDuration(clientPresence.offlineMinutesAgo, 'en')} · Last online ${formatRelativeDuration(clientPresence.offlineMinutesAgo, 'en')}`
                            )}
                          </span>
                        </div>
                      )}
                      <p className="text-[11px] text-[#6B5016] dark:text-[#E5C784] font-medium">
                        {t('অ্যাকাউন্ট লাইভ:', 'Account live:')}{' '}
                        <span className="font-mono tabular-nums">
                          {formatAccountLiveDate(clientPresence.accountLiveIso, lang)}
                        </span>
                      </p>
                    </div>
                  );
                })()}
                <div className="space-y-2 text-xs text-[#262B28]">
                  <p className="inline-flex items-center gap-1.5 text-[#0A0C0B] font-medium">
                    <CheckCircle2 className="w-4 h-4 text-[#006A4E]" />
                    {job.paymentVerified !== false
                      ? t('পেমেন্ট মাধ্যম ভেরিফায়েড', 'Payment method verified')
                      : t('নিবন্ধিত ক্লায়েন্ট', 'Client registered')}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#D92338]" />
                    {job.clientLocation}
                  </p>
                  {job.clientTotalSpent && (
                    <p className="font-mono tabular-nums">
                      {job.clientTotalSpent} {t('মোট ব্যয়', 'spent')}
                    </p>
                  )}
                  {job.clientHireRate && <p className="tabular-nums">{job.clientHireRate}</p>}
                  {job.proposalsCount !== undefined && (
                    <p className="tabular-nums">
                      {t('প্রাপ্ত প্রপোজাল:', 'Proposals received:')} {job.proposalsCount}–
                      {job.proposalsCount + 4}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
