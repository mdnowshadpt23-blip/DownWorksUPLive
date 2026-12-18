import { useMemo, useState } from 'react';
import { Search, MapPin, X } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { CATEGORIES } from '../data/catalog';
import { ImageWithFallback } from '../components/ImageWithFallback';
import type { AppRoute, FreelancerProfile } from '../types/marketplace';

interface SearchTalentPageProps {
  initialQuery?: string;
  onNavigate: (route: AppRoute, id?: string) => void;
}

const MAX_RATE_CEILING = 15000;

export function SearchTalentPage({ initialQuery = '', onNavigate }: SearchTalentPageProps) {
  const { allFreelancers, myClientJobs, user, signInWithGoogle, sendInvitation } = useMarketplace();
  const {
    t,
    formatNumber,
    formatTaka,
    translateCategory,
    translateAvailability,
    localizeFreelancer,
  } = useLanguage();
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [maxRate, setMaxRate] = useState<number>(MAX_RATE_CEILING);
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('All');

  // Invite modal state
  const [inviteTarget, setInviteTarget] = useState<FreelancerProfile | null>(null);
  const [inviteJobTitle, setInviteJobTitle] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);

  const filteredFreelancers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allFreelancers
      .filter((fl) => {
        if (selectedCategory !== 'All' && fl.category !== selectedCategory) return false;
        if (fl.hourlyRate > maxRate) return false;
        if (availabilityFilter !== 'All' && fl.availability !== availabilityFilter) return false;
        if (!q) return true;
        const localized = localizeFreelancer(fl);
        const hay = `${fl.displayName} ${localized.displayName} ${fl.title} ${localized.title} ${fl.category} ${fl.specialty} ${fl.overview} ${localized.overview} ${fl.skills.join(' ')} ${fl.location} ${localized.location}`.toLowerCase();
        return hay.includes(q);
      })
      .map((fl) => localizeFreelancer(fl));
  }, [allFreelancers, searchQuery, selectedCategory, maxRate, availabilityFilter, localizeFreelancer]);

  const openInviteModal = (fl: FreelancerProfile) => {
    if (!user) {
      void signInWithGoogle();
      return;
    }
    setInviteTarget(fl);
    setInviteJobTitle(myClientJobs[0]?.title || `${fl.specialty} Project`);
    setInviteMessage(
      t(
        `প্রিয় ${fl.displayName.split(' ')[0]}, DownWorksUp-এ আপনার প্রোফাইল দেখে আমরা আমাদের আসন্ন প্রজেক্ট নিয়ে আপনার সাথে আলোচনা করতে আগ্রহী।`,
        `Hi ${fl.displayName.split(' ')[0]}, we reviewed your DownWorksUp profile and would love to discuss an upcoming ${fl.specialty.toLowerCase()} project with our team.`
      )
    );
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteTarget) return;
    setSendingInvite(true);
    try {
      const ok = await sendInvitation({
        inviteType: 'platform',
        freelancerId: inviteTarget.isCatalog ? '' : inviteTarget.ownerId,
        recipientName: inviteTarget.displayName,
        recipientEmail: '',
        jobTitle: inviteJobTitle,
        message: inviteMessage,
      });
      if (ok) {
        setInviteTarget(null);
      }
    } finally {
      setSendingInvite(false);
    }
  };

  return (
    <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs text-[#4A524D]">
              {t('মার্কেটপ্লেস / ট্যালেন্ট ডিরেক্টরি', 'Marketplace / Talent Directory')}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight mt-0.5">
              {t('দক্ষ ট্যালেন্ট খুঁজুন', 'Search Talent')}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('invitations')}
            className="text-sm font-medium text-[#00503A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('নিজস্ব ট্যালেন্ট ইনভাইট করুন (BYO)', 'Bring Your Own Talent Instead')}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-3 space-y-5">
            <div className="bg-white border border-[#D8DFDA] rounded-lg p-5 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#0A0C0B] mb-2">
                  {t('ক্যাটাগরি', 'Category')}
                </label>
                <div className="space-y-1">
                  {['All', ...CATEGORIES].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`w-full text-left px-2.5 py-1.5 text-sm rounded-md transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-[#E8F4EF] text-[#00503A] font-medium'
                          : 'text-[#262B28] hover:bg-[#F3F8F5] hover:text-[#0A0C0B]'
                      }`}
                    >
                      {cat === 'All' ? t('সকল ক্যাটাগরি', 'All') : translateCategory(cat)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E8EEEA]">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-[#0A0C0B]">
                    {t('সর্বোচ্চ ঘণ্টাভিত্তিক রেট', 'Max Hourly Rate')}
                  </span>
                  <span className="font-mono font-semibold text-[#0A0C0B] tabular-nums">
                    {formatTaka(maxRate, { perHour: true })}
                  </span>
                </div>
                <input
                  type="range"
                  min={500}
                  max={MAX_RATE_CEILING}
                  step={250}
                  value={maxRate}
                  onChange={(e) => setMaxRate(Number(e.target.value))}
                  className="w-full accent-[#006A4E] cursor-pointer"
                />
              </div>

              <div className="pt-4 border-t border-[#E8EEEA]">
                <label className="block text-xs font-semibold text-[#0A0C0B] mb-2">
                  {t('সাপ্তাহিক সময়', 'Availability')}
                </label>
                <select
                  value={availabilityFilter}
                  onChange={(e) => setAvailabilityFilter(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                >
                  <option value="All">{t('যেকোনো সময়', 'Any availability')}</option>
                  <option value="More than 30 hrs/week">
                    {translateAvailability('More than 30 hrs/week')}
                  </option>
                  <option value="Less than 30 hrs/week">
                    {translateAvailability('Less than 30 hrs/week')}
                  </option>
                  <option value="As needed">{translateAvailability('As needed')}</option>
                </select>
              </div>
            </div>
          </aside>

          {/* Search Bar & Results List */}
          <main className="lg:col-span-9 space-y-5">
            <div className="bg-white border border-[#D8DFDA] rounded-lg p-2 flex items-center gap-2">
              <Search className="w-4 h-4 text-[#4A524D] ml-2.5 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'দক্ষতা, পদবি, নাম বা শহর লিখে খুঁজুন...',
                  'Search by skill, role, name, or location...'
                )}
                className="flex-1 py-2 text-sm text-[#0A0C0B] placeholder:text-[#5B6560] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-2.5 py-1 text-xs text-[#4A524D] hover:text-[#0A0C0B] cursor-pointer"
                >
                  {t('মুছুন', 'Clear')}
                </button>
              )}
            </div>

            <p className="text-xs text-[#4A524D] tabular-nums">
              {t(
                `${formatNumber(filteredFreelancers.length)} জন দক্ষ ফ্রিল্যান্সার পাওয়া গেছে`,
                `Showing ${filteredFreelancers.length} specialist${filteredFreelancers.length === 1 ? '' : 's'}`
              )}
            </p>

            {filteredFreelancers.length === 0 ? (
              <div className="bg-white border border-[#D8DFDA] rounded-lg p-10 text-center">
                <p className="font-display text-base font-semibold text-[#0A0C0B]">
                  {t('কোনো ফ্রিল্যান্সার পাওয়া যায়নি', 'No matching specialists found')}
                </p>
                <p className="text-sm text-[#262B28] mt-1">
                  {t(
                    'সর্বোচ্চ রেট সীমা বাড়ান অথবা ফিল্টার রিসেট করে আবার চেষ্টা করুন।',
                    'Try widening your hourly rate ceiling or clearing the search filter.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setMaxRate(MAX_RATE_CEILING);
                    setAvailabilityFilter('All');
                  }}
                  className="mt-4 px-4 py-2 text-sm font-medium text-[#0A0C0B] border border-[#D8DFDA] hover:bg-[#F3F8F5] rounded-lg cursor-pointer"
                >
                  {t('ফিল্টার রিসেট করুন', 'Reset Filters')}
                </button>
              </div>
            ) : (
              <div className="bg-white border border-[#D8DFDA] rounded-lg divide-y divide-[#D8DFDA]">
                {filteredFreelancers.map((fl) => (
                  <article
                    key={fl.id}
                    className="p-6 hover:bg-[#F3F8F5]/60 transition-colors flex flex-col sm:flex-row gap-5"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate('freelancer-profile', fl.id)}
                      className="shrink-0 self-start cursor-pointer"
                    >
                      <ImageWithFallback
                        src={fl.avatarUrl}
                        alt={fl.displayName}
                        fallbackLabel={fl.displayName}
                        className="w-16 h-16 rounded-full object-cover"
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <button
                            type="button"
                            onClick={() => onNavigate('freelancer-profile', fl.id)}
                            className="font-display text-lg font-semibold text-[#0A0C0B] hover:text-[#00503A] text-left cursor-pointer"
                          >
                            {fl.displayName}
                          </button>
                          <p className="text-sm font-medium text-[#141816] mt-0.5">{fl.title}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openInviteModal(fl)}
                            className="px-4 py-2 text-xs font-medium text-white bg-[#006A4E] hover:bg-[#00503A] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t('কাজে ইনভাইট করুন', 'Invite to Job')}
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate('freelancer-profile', fl.id)}
                            className="px-3.5 py-2 text-xs font-medium text-[#141816] border border-[#D8DFDA] hover:bg-[#F3F8F5] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {t('প্রোফাইল দেখুন', 'View Profile')}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#4A524D] mt-2.5">
                        <span className="font-mono font-semibold text-[#0A0C0B] tabular-nums">
                          {formatTaka(fl.hourlyRate, { perHour: true })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#D92338]" />
                          {fl.location}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-[#006A4E] font-medium">
                          {formatNumber(fl.jobSuccess ?? 98)}% {t('সফলতা', 'Job Success')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {fl.totalEarned
                            ? formatNumber(fl.totalEarned)
                            : t('নতুন ট্যালেন্ট', 'Published Talent')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{translateAvailability(fl.availability)}</span>
                      </div>

                      <p className="text-sm text-[#262B28] mt-3 leading-relaxed line-clamp-2">
                        {fl.overview}
                      </p>

                      <p className="text-xs text-[#4A524D] mt-3">{fl.skills.join(' · ')}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Invite Specialist Modal */}
      {inviteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#D8DFDA] rounded-lg max-w-lg w-full">
            <div className="px-6 py-4 border-b border-[#D8DFDA] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                {t(`${inviteTarget.displayName}-কে ইনভাইট করুন`, `Invite ${inviteTarget.displayName}`)}
              </h2>
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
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
                  {t('ব্যক্তিগত বার্তা', 'Personal message')}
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
                  onClick={() => setInviteTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-[#141816] hover:bg-[#EDF1EE] rounded-lg cursor-pointer"
                >
                  {t('বাতিল', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={sendingInvite}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  {sendingInvite
                    ? t('পাঠানো হচ্ছে...', 'Sending...')
                    : t('ইনভাইট পাঠান', 'Send Invitation')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
