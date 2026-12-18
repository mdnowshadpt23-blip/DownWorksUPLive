import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Database,
  LayoutGrid,
  MapPin,
  Megaphone,
  Palette,
  Sparkles,
  PenTool,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { CATEGORIES, CATEGORY_ARTWORKS, HERO_FREELANCER_MOSAIC } from '../data/catalog';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { BangladeshPaymentLogosStrip } from '../components/BangladeshPaymentLogos';
import { RoyalSmartSearchBar } from '../components/RoyalSmartSearchBar';
import type { AppRoute } from '../types/marketplace';

interface HomePageProps {
  onNavigate: (route: AppRoute, id?: string) => void;
  onSearchRedirect: (mode: 'jobs' | 'talent', query: string) => void;
}

const CATEGORY_STRIP_LINKS = [
  { bn: 'ওয়েব ডেভ', en: 'Web Dev', query: 'Web & Mobile Development' },
  { bn: 'মোবাইল অ্যাপ', en: 'Mobile Dev', query: 'Mobile' },
  { bn: 'ডিজাইন', en: 'Design', query: 'Design & Creative' },
  { bn: 'রাইটিং', en: 'Writing', query: 'Writing & Strategy' },
  { bn: 'ডেটা ও অ্যানালিটিক্স', en: 'Data & Analytics', query: 'Data Science & Analytics' },
  { bn: 'এআই ও অটোমেশন', en: 'AI & Automation', query: 'AI & Machine Learning' },
  { bn: 'মার্কেটিং', en: 'Marketing', query: 'Sales & Marketing' },
  { bn: 'সকল ক্যাটাগরি', en: 'See All Categories', query: '' },
] as const;

const CATEGORY_ICONS = [Code2, Palette, Database, Sparkles, Megaphone, PenTool];

export function HomePage({ onNavigate, onSearchRedirect }: HomePageProps) {
  const { user, activeRole, allFreelancers, allJobs, platformSettings } = useMarketplace();
  const {
    t,
    formatNumber,
    formatTaka,
    formatBudgetRange,
    translateCategory,
    translateExperience,
    translateDuration,
    localizeFreelancer,
    localizeJob,
  } = useLanguage();
  const [showPromoBar, setShowPromoBar] = useState(true);

  const isClientAccount = Boolean(user && activeRole === 'client');
  const isFreelancerAccount = Boolean(user && activeRole === 'freelancer');

  const featuredFreelancers = useMemo(
    () => allFreelancers.slice(0, 4).map((fl) => localizeFreelancer(fl)),
    [allFreelancers, localizeFreelancer]
  );
  const featuredJobs = useMemo(
    () => allJobs.slice(0, 3).map((j) => localizeJob(j)),
    [allJobs, localizeJob]
  );

  // Build 24 tiles (3 rows x 8 cols on desktop) of default freelancer portraits staggered so adjacent faces never repeat
  const heroMosaicTiles = useMemo(() => {
    const base = HERO_FREELANCER_MOSAIC;
    const order = [
      0, 1, 2, 3, 4, 5, 6, 7,
      8, 9, 4, 0, 6, 1, 9, 2,
      3, 5, 7, 8, 2, 4, 0, 6,
    ];
    return order.map((idx, tileIndex) => ({
      ...base[idx % base.length],
      tileKey: `${base[idx % base.length].id}_${tileIndex}`,
    }));
  }, []);

  return (
    <div className="bg-white dark:bg-[#070E09] text-[#0A0C0B] dark:text-[#F1F7F3] pb-36">
      {/* 1. Clean White Category Strip */}
      <div className="bg-white border-b border-slate-200 dark:border-[#1B3A26]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-start md:justify-center lg:justify-between gap-5 overflow-x-auto no-scrollbar">
          {CATEGORY_STRIP_LINKS.map((item) => (
            <button
              key={item.en}
              type="button"
              onClick={() =>
                item.query
                  ? onSearchRedirect(isFreelancerAccount ? 'jobs' : 'talent', item.query)
                  : onNavigate(isFreelancerAccount ? 'find-work' : 'search-talent')
              }
              className="text-sm font-medium text-[#141816] hover:text-[#15803D] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {t(item.bn, item.en)}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Subtle Announcement Strip (Upwork-style slim notice above hero) */}
      {showPromoBar && (
        <div className="bg-[#F2F6F3] border-b border-[#D8DFDA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2 sm:gap-4 text-sm">
            <div className="flex-1 flex flex-wrap items-center justify-center text-center gap-x-2.5 gap-y-1 text-[#0A0C0B]">
              <span className="font-normal">
                {t(
                  'ফিক্সড প্রজেক্ট ৳৫০০ এবং ঘণ্টাভিত্তিক কাজ ন্যূনতম ৳১০০/ঘণ্টা থেকে · বিকাশ, নগদ, রকেট, উপায়, ব্যাংক ও ক্যাশ পিকআপ সুবিধা।',
                  'Fixed projects from ৳500 & hourly rates from ৳100/hr · bKash, Nagad, Rocket, Upay, Bank & Cash Pickup supported.'
                )}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('billing')}
                className="font-medium text-[#006A4E] hover:underline whitespace-nowrap cursor-pointer"
              >
                {t('পেমেন্ট মাধ্যম দেখুন', 'View payment options')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowPromoBar(false)}
              aria-label={t('বন্ধ করুন', 'Dismiss')}
              className="p-1 text-[#4A524D] hover:text-[#0A0C0B] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 3. Full-Width, Full-Height Freelancer Portrait Mosaic Backdrop Hero with Overlaid Copy & Search */}
      <section className="relative overflow-x-clip bg-[#002E22] text-white border-b-2 border-[#D92338] min-h-[580px] lg:min-h-[640px] flex flex-col justify-between">
        {/* Clipped Background Layer (Full-Bleed Freelancer Portrait Wall + Directional Scrims) */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 w-full h-full grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 grid-rows-3 gap-[2px] bg-[#00241A]">
            {heroMosaicTiles.map((tile) => (
              <div key={tile.tileKey} className="relative w-full h-full overflow-hidden bg-[#003124]">
                <ImageWithFallback
                  src={tile.imageUrl}
                  alt={`${tile.name}, ${tile.specialty}`}
                  fallbackLabel={tile.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            ))}
          </div>

          {/* Bangladesh Bottle-Green Directional Scrim — Keeps Portraits Visible While Ensuring Crisp Text Contrast */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#00261C]/92 via-[#003829]/78 to-[#002B20]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#002017]/88 via-transparent to-[#002017]/45" />
        </div>

        {/* Foreground Content Layered Directly Over the Full-Width Freelancer Photo Background */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-28 sm:pt-12 sm:pb-24 lg:pt-16 lg:pb-16 w-full flex flex-col justify-between flex-1">
          <div className="max-w-2xl mx-auto lg:mx-0 space-y-5 text-center lg:text-left">
            <h1
              className="font-display font-bold tracking-tight leading-[1.12] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
              style={{ fontSize: 'clamp(2.2rem, 4.6vw, 3.85rem)', textWrap: 'balance' }}
            >
              <span className="block text-[#5CE6A0]">
                {t('দক্ষ ফ্রিল্যান্সার', 'In-demand talent')}
              </span>
              <span className="block text-[#5CE6A0]">
                {t('যেকোনো সময়।', 'on demand.')}
              </span>
              <span className="block text-white mt-1">
                {t('DownWorksUp-এ সহজেই।', 'DownWorksUp is how.')}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#F0F8F4] leading-relaxed max-w-xl mx-auto lg:mx-0 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
              {t(
                'যাচাইকৃত দক্ষ ফ্রিল্যান্সারদের সাথে আত্মবিশ্বাসের সাথে কাজ করুন — স্বচ্ছ টাকা (৳) বিডিং, বিকাশ/নগদ/রকেট/উপায়/ব্যাংক/ক্যাশ পিকআপ পেমেন্ট, ন্যূনতম ৳১০০/ঘণ্টা এবং ৳৫০০ থেকে ফিক্সড প্রজেক্ট।',
                'Hire proven independent specialists with confidence — transparent BDT (৳) terms, bKash, Nagad, Rocket, Upay, Bank & Cash Pickup payouts, hourly from ৳100/hr & fixed from ৳500.'
              )}
            </p>

            {/* Strictly Role-Aware CTA Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-1">
              {!user ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    className="px-6 py-3 text-sm font-semibold text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('শুরু করুন — ফ্রি!', 'Get Started')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('search-talent')}
                    className="px-6 py-3 text-sm font-semibold text-[#004432] bg-white hover:bg-[#E8F4EF] rounded-md shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('ফ্রিল্যান্সার দেখুন', 'Browse Talent')}
                  </button>
                </>
              ) : isClientAccount ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('client-dashboard')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('ক্লায়েন্ট ড্যাশবোর্ড খুলুন', 'Open Client Hub')}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('search-talent')}
                    className="px-6 py-3 text-sm font-semibold text-[#004432] bg-white hover:bg-[#E8F4EF] rounded-md shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('ট্যালেন্ট খুঁজুন', 'Search Talent')}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate('freelancer-dashboard')}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('ফ্রিল্যান্সার ড্যাশবোর্ড খুলুন', 'Open Freelancer Hub')}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('find-work')}
                    className="px-6 py-3 text-sm font-semibold text-[#004432] bg-white hover:bg-[#E8F4EF] rounded-md shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {t('নতুন কাজ খুঁজুন', 'Find Work')}
                  </button>
                </>
              )}
            </div>

            {/* Trust Checkmarks & Active Talent Metric */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs font-medium text-[#E4F2EC] drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#5CE6A0] shrink-0" />
                {t('ফিক্সড ৳৫০০ · ঘণ্টাভিত্তিক ৳১০০/ঘণ্টা', 'Fixed from ৳500 · Hourly from ৳100/hr')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#5CE6A0] shrink-0" />
                {t('বিকাশ · নগদ · রকেট · উপায় · ব্যাংক · ক্যাশ পিকআপ', 'bKash · Nagad · Rocket · Upay · Bank · Cash Pickup')}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <CheckCircle2 className="w-4 h-4 text-[#E5C784] shrink-0" />
                {t(
                  `${formatNumber(platformSettings.platformFeePercent)}% প্ল্যাটফর্ম ফি`,
                  `${platformSettings.platformFeePercent}% flat fee`
                )}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[#E5C784] tabular-nums">
                {formatNumber(allFreelancers.length)}+ {t('ট্যালেন্ট সক্রিয়', 'active pros')}
              </span>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#004432] via-[#C69C4B] to-[#D92338]" />
      </section>

      {/* Fixed Bottom-Center Docked Royal Smart Search & Bangladesh Six-Season Snow Frost Bar */}
      <div className="fixed bottom-2.5 sm:bottom-4 inset-x-0 z-30 px-3 sm:px-6 pointer-events-none flex justify-center overflow-x-clip">
        <div className="w-full max-w-3xl pointer-events-auto">
          <RoyalSmartSearchBar
            mode={isFreelancerAccount ? 'jobs' : 'talent'}
            onSearch={onSearchRedirect}
            avatarUrl={HERO_FREELANCER_MOSAIC[1]?.imageUrl}
            centered
          />
        </div>
      </div>

      {/* 4. Upwork-Style "Find quality talent or specialists" Category Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col lg:flex-row items-center lg:items-end justify-between text-center lg:text-left gap-4 mb-7">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight">
              {t('মানসম্মত ট্যালেন্ট ও ক্যাটাগরি খুঁজুন', 'Find quality talent or specialists')}
            </h2>
            <p className="text-sm text-[#262B28] mt-1">
              {t(
                'ছয়টি বিশেষায়িত ক্ষেত্রে যাচাইকৃত দক্ষ ফ্রিল্যান্সার ব্রাউজ করুন।',
                'Explore vetted practitioners across six specialized operating tracks.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(isFreelancerAccount ? 'find-work' : 'search-talent')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#006A4E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFreelancerAccount
              ? t('সকল কাজ দেখুন', 'Browse all open work')
              : t('ট্যালেন্ট ডিরেক্টরি দেখুন', 'Open talent directory')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CATEGORIES.map((category, idx) => {
            const Icon = CATEGORY_ICONS[idx % CATEGORY_ICONS.length] || LayoutGrid;
            const artworkUrl = CATEGORY_ARTWORKS[category];
            return (
              <button
                key={category}
                type="button"
                onClick={() =>
                  onSearchRedirect(isFreelancerAccount ? 'jobs' : 'talent', category)
                }
                className="group text-center lg:text-left bg-white border border-slate-200 hover:border-[#84CC16] rounded-xl shadow-[0_8px_24px_-16px_rgba(10,12,11,0.16)] hover:shadow-[0_14px_30px_-14px_rgba(20,83,45,0.24)] overflow-hidden transition-all cursor-pointer flex flex-col"
              >
                <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-[#0F2618] border-b-2 border-[#84CC16]/80">
                  <img
                    src={artworkUrl}
                    alt={translateCategory(category)}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09140E]/65 via-transparent to-black/5"
                  />
                  <div className="absolute inset-x-4 bottom-3 flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-[#09140E]/80 backdrop-blur-sm border border-[#84CC16]/55 flex items-center justify-center text-[#97EA3B] shadow-md">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#09140E]/75 backdrop-blur-sm border border-[#84CC16]/45 flex items-center justify-center text-[#97EA3B] group-hover:bg-[#14532D] group-hover:scale-105 transition-all shadow-md">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>
                </div>
                <div className="p-5 flex-1">
                  <h3 className="font-display text-base font-bold text-[#0A0C0B] group-hover:text-[#15803D] dark:group-hover:text-[#97EA3B] transition-colors">
                    {translateCategory(category)}
                  </h3>
                  <p className="text-xs text-[#3C4440] dark:text-[#BED4C8] mt-1.5 leading-relaxed">
                    {t(
                      'ন্যূনতম ৳৫০০ ফিক্সড বা ৳১০০/ঘণ্টা চুক্তিতে যাচাইকৃত স্পেশালিস্ট',
                      'Verified specialists for fixed-price (min ৳500) and hourly (min ৳100/hr)'
                    )}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Royal Quantitative Proof Strip */}
        <div className="mt-12 pt-8 border-t border-[#DFD8C4] grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8 text-center lg:text-left">
          <div className="min-w-0">
            <p className="font-mono text-xl sm:text-3xl font-bold text-[#003B2B] tabular-nums">
              {t('৳১০০ / ৳৫০০', '৳100 / ৳500')}
            </p>
            <p className="text-xs sm:text-sm text-[#262B28] mt-1">
              {t('ন্যূনতম ঘণ্টাভিত্তিক ও ফিক্সড বাজেট', 'Min hourly rate & fixed-price budget')}
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-xl sm:text-3xl font-bold text-[#006A4E] tabular-nums">
              {formatNumber('96.4')}%
            </p>
            <p className="text-xs sm:text-sm text-[#262B28] mt-1">
              {t('সময়মতো মাইলস্টোন সম্পন্ন হওয়ার হার', 'On-time milestone completion rate')}
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-lg sm:text-2xl lg:text-3xl font-bold text-[#0A0C0B] tabular-nums break-words">
              {t('৪৫+ ব্যাংক ও মোবাইল ব্যাংকিং', '45+ BD Banks & MFS')}
            </p>
            <p className="text-xs sm:text-sm text-[#262B28] mt-1">
              {t('বিকাশ, রকেট, নগদ ও সকল ব্যাংক', 'bKash, Rocket, Nagad & all local banks')}
            </p>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-xl sm:text-3xl font-bold text-[#D92338] tabular-nums">
              {formatNumber(platformSettings.byoFeePercent)}%
            </p>
            <p className="text-xs sm:text-sm text-[#262B28] mt-1">
              {t('নিজস্ব ট্যালেন্ট (বিওয়াইও) ইনভাইটে ফি', 'Sourcing fee on Bring-Your-Own invites')}
            </p>
          </div>
        </div>
      </section>

      {/* 5. Featured Specialists Roster */}
      <section className="border-t border-[#D8DFDA] bg-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center lg:items-end justify-between text-center lg:text-left gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight">
                {t('সেরা দক্ষ ফ্রিল্যান্সারগণ', 'Featured independent specialists')}
              </h2>
              <p className="text-sm text-[#262B28] mt-1">
                {t(
                  'যাচাইকৃত কাজের ইতিহাস, ক্লায়েন্ট ফিডব্যাক ও রেট দেখে সরাসরি যোগাযোগ করুন।',
                  'Inspect verified work history, client feedback, and hourly rates.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('search-talent')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#006A4E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('সকল স্পেশালিস্ট দেখুন', 'View all specialists')}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {featuredFreelancers.map((fl) => (
              <article
                key={fl.id}
                onClick={() => onNavigate('freelancer-profile', fl.id)}
                className="group bg-[#FCFBF7] hover:bg-[#F3F7F4] border border-[#DFD8C4] hover:border-[#C69C4B] rounded-xl p-6 shadow-[0_6px_22px_-14px_rgba(0,44,32,0.14)] transition-all cursor-pointer"
              >
                <div className="flex flex-col lg:flex-row items-center lg:items-start text-center lg:text-left gap-4">
                  <ImageWithFallback
                    src={fl.avatarUrl}
                    alt={fl.displayName}
                    fallbackLabel={fl.displayName}
                    className="w-16 h-16 rounded-lg object-cover object-top shrink-0 border border-[#DFD8C4]"
                  />
                  <div className="min-w-0 flex-1 w-full">
                    <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center lg:justify-between gap-1.5 lg:gap-3">
                      <div className="min-w-0 max-w-full">
                        <h3 className="font-display text-base font-bold text-[#0A0C0B] group-hover:text-[#004432] transition-colors truncate">
                          {fl.displayName}
                        </h3>
                        <p className="text-sm text-[#1E2421] truncate mt-0.5">{fl.title}</p>
                      </div>
                      <p className="font-mono text-sm font-bold text-[#004432] tabular-nums whitespace-nowrap shrink-0">
                        {formatTaka(fl.hourlyRate, { perHour: true })}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2 gap-y-1 text-xs text-[#4A524D] mt-2">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#D92338]" />
                        {fl.location}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums text-[#006A4E] font-medium">
                        {formatNumber(fl.jobSuccess ?? 98)}% {t('সফলতা', 'Job Success')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums text-[#0A0C0B] font-medium">
                        {fl.totalEarned ? formatNumber(fl.totalEarned) : t('নতুন ট্যালেন্ট', 'New Talent')}
                      </span>
                    </div>

                    <p className="text-sm text-[#262B28] line-clamp-2 mt-3 leading-relaxed">
                      {fl.overview}
                    </p>

                    <div className="flex flex-wrap items-center justify-center lg:justify-start gap-1.5 mt-3">
                      {fl.skills.slice(0, 5).map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center px-3 py-1 rounded-full bg-[#D7F0E4] dark:bg-[#123B2D] text-[#004432] dark:text-[#7CF0BE] text-xs font-bold font-['Lato',Arial,sans-serif] tracking-normal"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Active Client Briefs Ledger */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col lg:flex-row items-center lg:items-end justify-between text-center lg:text-left gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight">
              {t('চলমান ক্লায়েন্ট প্রজেক্টসমূহ', 'Active client briefs')}
            </h2>
            <p className="text-sm text-[#262B28] mt-1">
              {t(
                'যাচাইকৃত প্রতিষ্ঠানসমূহ এখনই ফ্রিল্যান্সারদের প্রপোজাল পর্যালোচনা করছে।',
                'Verified organizations currently reviewing independent proposals.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('find-work')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#006A4E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t('সব কাজ দেখুন', 'Browse all briefs')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-white border border-[#DFD8C4] rounded-xl shadow-[0_10px_30px_-18px_rgba(0,44,32,0.14)] divide-y divide-[#EAE4D4] overflow-hidden">
          {featuredJobs.map((job) => (
            <article
              key={job.id}
              onClick={() => onNavigate('job-detail', job.id)}
              className="p-6 hover:bg-[#FCFBF7] transition-colors cursor-pointer"
            >
              <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between text-center lg:text-left gap-4">
                <div className="max-w-3xl">
                  <p className="text-xs text-[#5A5445] mb-1.5">
                    {job.postedLabel || t('লাইভ প্রজেক্ট', 'Live Marketplace Brief')} ·{' '}
                    {translateCategory(job.category)} · {translateExperience(job.experienceLevel)}
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#0A0C0B] hover:text-[#004432] transition-colors">
                    {job.title}
                  </h3>
                  <p className="text-sm text-[#262B28] line-clamp-2 mt-2 leading-relaxed">
                    {job.description}
                  </p>
                  <p className="font-mono text-xs text-[#5A5445] mt-3">{job.skills.join(' · ')}</p>
                </div>
                <div className="text-center lg:text-right shrink-0">
                  <p className="font-mono text-sm font-bold text-[#004432] tabular-nums">
                    {formatBudgetRange(job.budgetMin, job.budgetMax, job.budgetType)}
                  </p>
                  <p className="text-xs text-[#4A524D] mt-1">
                    {job.budgetType === 'hourly' ? t('ঘণ্টাভিত্তিক', 'Hourly') : t('ফিক্সড বাজেট', 'Fixed-price')} ·{' '}
                    {translateDuration(job.duration)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 6.5 Official Bangladesh Payment Logos Showcase */}
      <BangladeshPaymentLogosStrip
        variant="home"
        onViewAllClick={() => onNavigate('billing')}
      />

      {/* 7. Dark Forest Green & Lime Architectural Footer (Strictly Role-Isolated) */}
      <footer className="relative bg-gradient-to-r from-[#09140E] via-[#0F2618] to-[#08120C] text-[#D8EADF] py-10">
        <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#EF0000] via-[#14532D] to-[#84CC16]" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between text-center lg:text-left gap-6">
          <div className="flex flex-col items-center lg:items-start">
            <img
              src="./assets/aistudio/Night_Mode_Logo_Down_Works_UP_105a0cd6.png"
              alt="DownWorksUp — Work · Talent · Growth"
              className="h-9 sm:h-10 w-auto object-contain"
            />
            <p className="text-xs text-[#B7D4C2] mt-2">
              © {formatNumber(new Date().getFullYear())}{' '}
              {t(
                'ডাউনওয়ার্কসআপ — প্রিমিয়াম স্বাধীন ফ্রিল্যান্সিং মার্কেটপ্লেস।',
                'DownWorksUp Independent Talent Marketplace.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center lg:justify-end gap-6 text-xs font-medium text-[#D6E8E0]">
            {!isClientAccount && (
              <button
                type="button"
                onClick={() => onNavigate('find-work')}
                className="hover:text-white cursor-pointer"
              >
                {t('কাজ খুঁজুন', 'Find Work')}
              </button>
            )}
            {!isFreelancerAccount && (
              <button
                type="button"
                onClick={() => onNavigate('search-talent')}
                className="hover:text-white cursor-pointer"
              >
                {t('ট্যালেন্ট খুঁজুন', 'Find Talent')}
              </button>
            )}
            {(!user || isClientAccount) && (
              <button
                type="button"
                onClick={() => onNavigate('client-dashboard')}
                className="hover:text-white cursor-pointer"
              >
                {t('ক্লায়েন্ট হাব', 'Client Hub')}
              </button>
            )}
            {(!user || isFreelancerAccount) && (
              <button
                type="button"
                onClick={() => onNavigate('freelancer-dashboard')}
                className="hover:text-white cursor-pointer"
              >
                {t('ফ্রিল্যান্সার হাব', 'Freelancer Hub')}
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={() => onNavigate('messages')}
                className="hover:text-white cursor-pointer"
              >
                {t('মেসেজ', 'Messages')}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="hover:text-white cursor-pointer"
            >
              {t('বিলিং ও পেমেন্ট', 'Billing & Deposits')}
            </button>
            {isClientAccount && (
              <button
                type="button"
                onClick={() => onNavigate('client-info')}
                className="hover:text-white cursor-pointer"
              >
                {t('অ্যাকাউন্ট তথ্য', 'Account Info')}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[#E5C784] hover:text-white font-semibold transition-colors cursor-pointer"
            >
              {t('Contact DownWorksUp', 'Contact DownWorksUp')}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
