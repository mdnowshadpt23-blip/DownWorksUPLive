import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  FolderPlus,
  Globe,
  Heart,
  HelpCircle,
  LayoutList,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Rss,
  Search,
  Star,
  ThumbsDown,
  X,
} from 'lucide-react';
import type { Timestamp } from 'firebase/firestore';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { CATEGORIES } from '../data/catalog';
import {
  formatRelativeDuration,
  getClientPresence,
  usePresenceMinuteTick,
} from '../data/presenceTracker';
import type {
  AppRoute,
  BudgetType,
  ExperienceLevel,
  JobPosting,
} from '../types/marketplace';

interface FindWorkPageProps {
  initialView?: string;
  initialQuery?: string;
  searchVersion?: number;
  onNavigate: (route: AppRoute, id?: string) => void;
}

type ActiveView = 'feed' | 'search' | 'saved' | 'proposals';
type FeedSubTab = 'my-feed' | 'best-matches' | 'recommended';
type ProposalBucket = 'lt5' | '5to10' | '10to15' | '15to20' | '20to50';
type SortOption = 'newest' | 'highest-budget' | 'fewest-proposals';

const RECENT_SEARCHES_KEY = 'downworksup_recent_searches';
const DEFAULT_RECENT_SEARCHES = [
  'React',
  'UI/UX Design',
  'Content Writing',
  'Data Analytics',
  'SEO',
];
const JOBS_PER_PAGE = 6;

function normalizeView(raw?: string): ActiveView {
  if (raw === 'search' || raw === 'saved' || raw === 'proposals' || raw === 'feed') {
    return raw;
  }
  return 'feed';
}

function loadRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return DEFAULT_RECENT_SEARCHES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 6);
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_RECENT_SEARCHES;
}

function saveRecentSearch(term: string, current: string[]): string[] {
  const clean = term.trim();
  if (!clean) return current;
  const next = [clean, ...current.filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage access errors
  }
  return next;
}

function matchesProposalBucket(count: number, bucket: ProposalBucket): boolean {
  if (bucket === 'lt5') return count < 5;
  if (bucket === '5to10') return count >= 5 && count <= 10;
  if (bucket === '10to15') return count > 10 && count <= 15;
  if (bucket === '15to20') return count > 15 && count <= 20;
  return count > 20;
}

function getProposalRangeLabel(count: number, t: (bn: string, en: string) => string): string {
  if (count < 5) return t('৫টির কম', 'Less than 5');
  if (count <= 10) return t('৫ থেকে ১০টি', '5 to 10');
  if (count <= 15) return t('১০ থেকে ১৫টি', '10 to 15');
  if (count <= 20) return t('১৫ থেকে ২০টি', '15 to 20');
  return t('২০ থেকে ৫০টি', '20 to 50');
}

function formatDateMeta(
  ts: Timestamp | undefined,
  lang: 'bn' | 'en',
  t: (bn: string, en: string) => string
): { formatted: string; relative: string } {
  const d = ts && typeof ts.toDate === 'function' ? ts.toDate() : new Date();
  const formatted = d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const diffMs = Math.max(0, Date.now() - d.getTime());
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  let relative = t('আজ', 'today');
  if (diffDays === 1) relative = t('১ দিন আগে', '1 day ago');
  else if (diffDays > 1 && diffDays < 30) {
    relative = lang === 'bn' ? `${diffDays} দিন আগে` : `${diffDays} days ago`;
  } else if (diffDays >= 30) {
    const months = Math.floor(diffDays / 30);
    relative =
      months === 1
        ? t('১ মাস আগে', 'a month ago')
        : lang === 'bn'
          ? `${months} মাস আগে`
          : `${months} months ago`;
  }
  return { formatted, relative };
}

export function FindWorkPage({
  initialView,
  initialQuery = '',
  searchVersion = 0,
  onNavigate,
}: FindWorkPageProps) {
  const {
    user,
    account,
    myFreelancerProfile,
    allJobs,
    savedJobIds,
    mySubmittedProposals,
    receivedInvitations,
    toggleSaveJob,
    updateProposalStatus,
    updateInvitationStatus,
    startOrOpenConversation,
    pushToast,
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
    translateAvailability,
    localizeJob,
  } = useLanguage();

  const [activeView, setActiveView] = useState<ActiveView>(() =>
    initialQuery.trim() ? 'search' : normalizeView(initialView)
  );
  const [feedSubTab, setFeedSubTab] = useState<FeedSubTab>('my-feed');
  const [proposalsTab, setProposalsTab] = useState<'active' | 'archived'>('active');

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [appliedQuery, setAppliedQuery] = useState(initialQuery);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());

  // Left Filter By sidebar accordion states (Image 2)
  const [openCat, setOpenCat] = useState(true);
  const [openExp, setOpenExp] = useState(true);
  const [openType, setOpenType] = useState(true);
  const [openProps, setOpenProps] = useState(true);

  const [categorySearch, setCategorySearch] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedExp, setSelectedExp] = useState<ExperienceLevel[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<BudgetType[]>([]);
  const [selectedBuckets, setSelectedBuckets] = useState<ProposalBucket[]>([]);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [minBudgetInput, setMinBudgetInput] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [compactView, setCompactView] = useState(false);
  const [feedMenuOpen, setFeedMenuOpen] = useState(false);
  const [expandedJobIds, setExpandedJobIds] = useState<string[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [searchPage, setSearchPage] = useState(1);
  const [savedPage, setSavedPage] = useState(1);
  const presenceTick = usePresenceMinuteTick();

  // Sync sub-route changes from TopNav dropdown or URL hash
  useEffect(() => {
    const next = normalizeView(initialView);
    setActiveView(next);
  }, [initialView]);

  // Sync incoming search from TopNav or HomePage
  useEffect(() => {
    if (searchVersion > 0) {
      setSearchInput(initialQuery);
      setAppliedQuery(initialQuery);
      setActiveView('search');
      setSearchPage(1);
      if (initialQuery.trim()) {
        setRecentSearches((prev) => saveRecentSearch(initialQuery, prev));
      }
    }
  }, [initialQuery, searchVersion]);

  const switchView = (next: ActiveView) => {
    setActiveView(next);
    setFeedMenuOpen(false);
    if (next === 'feed') onNavigate('find-work');
    else onNavigate('find-work', next);
  };

  const openJobs = useMemo(
    () => allJobs.filter((j) => j.status === 'open' && !dismissedIds.includes(j.id)),
    [allJobs, dismissedIds]
  );

  // Live sidebar counts (Image 2)
  const expCounts = useMemo(() => {
    const map: Record<ExperienceLevel, number> = { entry: 0, intermediate: 0, expert: 0 };
    for (const j of openJobs) map[j.experienceLevel] += 1;
    return map;
  }, [openJobs]);

  const typeCounts = useMemo(() => {
    const map: Record<BudgetType, number> = { hourly: 0, fixed: 0 };
    for (const j of openJobs) map[j.budgetType] += 1;
    return map;
  }, [openJobs]);

  const bucketCounts = useMemo(() => {
    const map: Record<ProposalBucket, number> = {
      lt5: 0,
      '5to10': 0,
      '10to15': 0,
      '15to20': 0,
      '20to50': 0,
    };
    for (const j of openJobs) {
      const c = j.proposalsCount ?? 3;
      if (c < 5) map.lt5 += 1;
      else if (c <= 10) map['5to10'] += 1;
      else if (c <= 15) map['10to15'] += 1;
      else if (c <= 20) map['15to20'] += 1;
      else map['20to50'] += 1;
    }
    return map;
  }, [openJobs]);

  const visibleCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return CATEGORIES;
    return CATEGORIES.filter(
      (c) => c.toLowerCase().includes(q) || translateCategory(c).toLowerCase().includes(q)
    );
  }, [categorySearch, translateCategory]);

  // Filtered jobs for Search & My Feed
  const filteredJobs = useMemo(() => {
    const q = appliedQuery.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();
    const minB = Number(minBudgetInput) || 0;

    let list = openJobs.filter((job) => {
      if (selectedCategories.length > 0 && !selectedCategories.includes(job.category)) return false;
      if (selectedExp.length > 0 && !selectedExp.includes(job.experienceLevel)) return false;
      if (selectedTypes.length > 0 && !selectedTypes.includes(job.budgetType)) return false;
      if (selectedBuckets.length > 0) {
        const count = job.proposalsCount ?? 3;
        if (!selectedBuckets.some((b) => matchesProposalBucket(count, b))) return false;
      }
      if (minB > 0 && job.budgetMax < minB) return false;
      if (loc && !job.clientLocation.toLowerCase().includes(loc)) return false;
      if (!q) return true;
      const hay =
        `${job.title} ${job.description} ${job.category} ${job.skills.join(' ')} ${job.clientName}`.toLowerCase();
      return hay.includes(q);
    });

    if (activeView === 'feed') {
      if (feedSubTab === 'best-matches') {
        const mySkills = new Set(
          (myFreelancerProfile?.skills || []).map((s) => s.toLowerCase())
        );
        const myCat = myFreelancerProfile?.category || '';
        list = [...list].sort((a, b) => {
          const scoreA =
            (a.category === myCat ? 4 : 0) +
            a.skills.filter((s) => mySkills.has(s.toLowerCase())).length * 2 +
            (a.paymentVerified !== false ? 1 : 0);
          const scoreB =
            (b.category === myCat ? 4 : 0) +
            b.skills.filter((s) => mySkills.has(s.toLowerCase())).length * 2 +
            (b.paymentVerified !== false ? 1 : 0);
          return scoreB - scoreA;
        });
      } else if (feedSubTab === 'recommended') {
        list = [...list].sort((a, b) => {
          const verDiff = Number(b.paymentVerified !== false) - Number(a.paymentVerified !== false);
          if (verDiff !== 0) return verDiff;
          return b.budgetMax - a.budgetMax;
        });
      }
    } else if (sortBy === 'highest-budget') {
      list = [...list].sort((a, b) => b.budgetMax - a.budgetMax);
    } else if (sortBy === 'fewest-proposals') {
      list = [...list].sort((a, b) => (a.proposalsCount ?? 3) - (b.proposalsCount ?? 3));
    }

    return list;
  }, [
    openJobs,
    selectedCategories,
    selectedExp,
    selectedTypes,
    selectedBuckets,
    minBudgetInput,
    locationFilter,
    appliedQuery,
    activeView,
    feedSubTab,
    myFreelancerProfile,
    sortBy,
  ]);

  // Saved Jobs list (includes closed jobs so we can show "Job is no longer available" just like Image 3!)
  const savedJobsList = useMemo(
    () => allJobs.filter((j) => savedJobIds.includes(j.id)),
    [allJobs, savedJobIds]
  );

  // Pagination slices
  const totalSearchPages = Math.max(1, Math.ceil(filteredJobs.length / JOBS_PER_PAGE));
  const safeSearchPage = Math.min(searchPage, totalSearchPages);
  const pagedSearchJobs = useMemo(
    () =>
      filteredJobs.slice(
        (safeSearchPage - 1) * JOBS_PER_PAGE,
        safeSearchPage * JOBS_PER_PAGE
      ),
    [filteredJobs, safeSearchPage]
  );

  const totalSavedPages = Math.max(1, Math.ceil(savedJobsList.length / JOBS_PER_PAGE));
  const safeSavedPage = Math.min(savedPage, totalSavedPages);
  const pagedSavedJobs = useMemo(
    () =>
      savedJobsList.slice(
        (safeSavedPage - 1) * JOBS_PER_PAGE,
        safeSavedPage * JOBS_PER_PAGE
      ),
    [savedJobsList, safeSavedPage]
  );

  const submittedJobIds = useMemo(
    () => new Set(mySubmittedProposals.filter((p) => p.status !== 'withdrawn').map((p) => p.jobId)),
    [mySubmittedProposals]
  );

  // Proposals breakdown for View 4 ("My proposals" — Images 5 & 6)
  const hiredOffers = useMemo(
    () => mySubmittedProposals.filter((p) => p.status === 'hired'),
    [mySubmittedProposals]
  );
  const activeInvitations = useMemo(
    () => receivedInvitations.filter((inv) => inv.status === 'pending' || inv.status === 'accepted'),
    [receivedInvitations]
  );
  const pendingInvitationsCount = useMemo(
    () => receivedInvitations.filter((inv) => inv.status === 'pending').length,
    [receivedInvitations]
  );
  const activeProposals = useMemo(
    () => mySubmittedProposals.filter((p) => p.status === 'shortlisted'),
    [mySubmittedProposals]
  );
  const submittedProposals = useMemo(
    () => mySubmittedProposals.filter((p) => p.status === 'submitted'),
    [mySubmittedProposals]
  );
  const archivedProposals = useMemo(
    () => mySubmittedProposals.filter((p) => p.status === 'declined' || p.status === 'withdrawn'),
    [mySubmittedProposals]
  );
  const archivedInvitations = useMemo(
    () => receivedInvitations.filter((inv) => inv.status === 'declined'),
    [receivedInvitations]
  );

  const profileCompleteness = useMemo(() => {
    if (!myFreelancerProfile) return 60;
    let score = 40;
    if (myFreelancerProfile.title) score += 15;
    if (myFreelancerProfile.overview && myFreelancerProfile.overview.length >= 40) score += 15;
    if (myFreelancerProfile.skills.length >= 3) score += 15;
    if (myFreelancerProfile.hourlyRate >= 100) score += 15;
    return Math.min(100, score);
  }, [myFreelancerProfile]);

  const profileAvatar = user
    ? myFreelancerProfile?.avatarUrl || user.photoURL || ''
    : '';
  const profileName =
    myFreelancerProfile?.displayName ||
    account?.displayName ||
    user?.displayName ||
    t('আমার প্রোফাইল', 'My Profile');

  const toggleInArray = <T,>(arr: T[], value: T, setter: (next: T[]) => void) => {
    setter(arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value]);
    setSearchPage(1);
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setAppliedQuery('');
    setCategorySearch('');
    setSelectedCategories([]);
    setSelectedExp([]);
    setSelectedTypes([]);
    setSelectedBuckets([]);
    setMinBudgetInput('');
    setLocationFilter('');
    setSearchPage(1);
  };

  const runSearchQuery = (term: string, openAdvanced = false) => {
    const clean = term.trim();
    setSearchInput(clean);
    setAppliedQuery(clean);
    setSearchPage(1);
    if (clean) {
      setRecentSearches((prev) => saveRecentSearch(clean, prev));
    }
    if (openAdvanced) setShowAdvanced(true);
    switchView('search');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearchQuery(searchInput);
  };

  const handleSaveSearch = () => {
    const clean = searchInput.trim();
    if (clean) {
      setRecentSearches((prev) => saveRecentSearch(clean, prev));
    }
    pushToast(
      'success',
      t(
        'আপনার জব সার্চ ফিল্টার সংরক্ষণ করা হয়েছে।',
        'Your job search filter has been saved.'
      )
    );
  };

  const handleMessageClient = async (
    clientId: string,
    clientName: string,
    jobTitle: string
  ) => {
    const convId = await startOrOpenConversation({
      otherUserId: clientId,
      otherUserName: clientName,
      otherUserRole: t('ক্লায়েন্ট', 'Client'),
      jobTitle,
    });
    if (convId) onNavigate('messages', convId);
  };

  const activeFilterChips: { key: string; label: string; onRemove: () => void }[] = [
    ...(appliedQuery.trim()
      ? [
          {
            key: 'query',
            label: `"${appliedQuery.trim()}"`,
            onRemove: () => {
              setSearchInput('');
              setAppliedQuery('');
            },
          },
        ]
      : []),
    ...selectedCategories.map((c) => ({
      key: `cat_${c}`,
      label: translateCategory(c),
      onRemove: () => setSelectedCategories((p) => p.filter((x) => x !== c)),
    })),
    ...selectedExp.map((e) => ({
      key: `exp_${e}`,
      label: translateExperience(e),
      onRemove: () => setSelectedExp((p) => p.filter((x) => x !== e)),
    })),
    ...selectedTypes.map((bt) => ({
      key: `type_${bt}`,
      label: bt === 'hourly' ? t('ঘণ্টাভিত্তিক', 'Hourly') : t('ফিক্সড প্রাইস', 'Fixed Price'),
      onRemove: () => setSelectedTypes((p) => p.filter((x) => x !== bt)),
    })),
    ...selectedBuckets.map((b) => ({
      key: `prop_${b}`,
      label:
        b === 'lt5'
          ? t('৫টির কম প্রপোজাল', 'Less than 5 proposals')
          : b === '5to10'
            ? t('৫–১০ প্রপোজাল', '5 to 10 proposals')
            : b === '10to15'
              ? t('১০–১৫ প্রপোজাল', '10 to 15 proposals')
              : b === '15to20'
                ? t('১৫–২০ প্রপোজাল', '15 to 20 proposals')
                : t('২০–৫০ প্রপোজাল', '20 to 50 proposals'),
      onRemove: () => setSelectedBuckets((p) => p.filter((x) => x !== b)),
    })),
    ...(minBudgetInput
      ? [
          {
            key: 'min_budget',
            label: `${t('ন্যূনতম', 'Min')} ${formatTaka(Number(minBudgetInput) || 0)}`,
            onRemove: () => setMinBudgetInput(''),
          },
        ]
      : []),
    ...(locationFilter.trim()
      ? [
          {
            key: 'loc',
            label: locationFilter.trim(),
            onRemove: () => setLocationFilter(''),
          },
        ]
      : []),
  ];

  // Shared Job Row Renderer for My Feed (Image 1) & Search Results (Image 2)
  const renderJobRow = (rawJob: JobPosting, options: { showFreelancersNeeded?: boolean }) => {
    const job = localizeJob(rawJob);
    const isSaved = savedJobIds.includes(job.id);
    const hasApplied = submittedJobIds.has(job.id);
    const isExpanded = expandedJobIds.includes(job.id);
    const proposalsNum = job.proposalsCount ?? 3;

    return (
      <article
        key={job.id}
        className="p-6 hover:bg-[#FAFBF9] transition-colors space-y-3"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onNavigate('job-detail', job.id)}
              className="font-display text-base sm:text-[17px] font-bold text-[#0A0C0B] hover:text-[#006A4E] hover:underline text-left leading-snug cursor-pointer"
            >
              {job.title}
            </button>
            {hasApplied && (
              <span className="ml-2 text-xs font-semibold text-[#006A4E]">
                · {t('প্রপোজাল জমা দেওয়া হয়েছে', 'Applied')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDismissedIds((p) => [...p, job.id])}
              aria-label={t('এই কাজটি লুকান', 'Not interested')}
              title={t('এই কাজটি লুকান', 'Hide job')}
              className="w-8 h-8 rounded-full border border-[#D8DFDA] bg-white hover:bg-[#FDF0F1] hover:border-[#D92338]/40 text-[#4A524D] hover:text-[#D92338] flex items-center justify-center cursor-pointer transition-colors"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void toggleSaveJob(job.id)}
              aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
              title={isSaved ? t('সেভ করা আছে', 'Saved') : t('সেভ করুন', 'Save job')}
              className={`w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                isSaved
                  ? 'border-[#006A4E] bg-[#E8F4EF] text-[#006A4E]'
                  : 'border-[#D8DFDA] bg-white text-[#4A524D] hover:text-[#006A4E] hover:border-[#006A4E]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Classic Upwork Meta Line */}
        <p className="text-xs text-[#4A524D] leading-relaxed">
          <span className="font-semibold text-[#0A0C0B]">
            {job.budgetType === 'hourly'
              ? t('ঘণ্টাভিত্তিক:', 'Hourly:')
              : t('ফিক্সড-প্রাইস', 'Fixed-price')}
          </span>{' '}
          - {translateExperience(job.experienceLevel)} -{' '}
          {job.budgetType === 'fixed' ? (
            <>
              {t('সম্ভাব্য বাজেট:', 'Est. Budget:')}{' '}
              <span className="font-mono font-semibold text-[#0A0C0B] tabular-nums">
                {formatBudgetRange(job.budgetMin, job.budgetMax, 'fixed')}
              </span>
            </>
          ) : (
            <>
              <span className="font-mono font-semibold text-[#0A0C0B] tabular-nums">
                {formatBudgetRange(job.budgetMin, job.budgetMax, 'hourly')}
              </span>{' '}
              · {t('সম্ভাব্য সময়:', 'Est. Time:')} {translateDuration(job.duration)}
            </>
          )}{' '}
          - {job.postedLabel || t('সদ্য প্রকাশিত', 'Posted recently')}
        </p>

        {/* Description with inline "... more" */}
        {!compactView && (
          <div className="text-sm text-[#1E2421] leading-relaxed">
            <p className={isExpanded ? '' : 'line-clamp-3'}>{job.description}</p>
            {job.description.length > 140 && (
              <button
                type="button"
                onClick={() =>
                  setExpandedJobIds((prev) =>
                    prev.includes(job.id)
                      ? prev.filter((id) => id !== job.id)
                      : [...prev, job.id]
                  )
                }
                className="text-xs font-semibold text-[#006A4E] hover:underline mt-0.5 cursor-pointer"
              >
                {isExpanded ? t('কম দেখুন', 'less') : t('... আরও দেখুন', '... more')}
              </button>
            )}
          </div>
        )}

        {/* Clickable Skill Tags */}
        <div className="flex flex-wrap items-center gap-1.5">
          {job.skills.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => runSearchQuery(skill)}
              className="px-3 py-1 border-0 bg-[#D7F0E4] dark:bg-[#123B2D] hover:bg-[#004432] text-[#004432] dark:text-[#7CF0BE] hover:text-white text-xs font-bold font-['Lato',Arial,sans-serif] rounded-full transition-colors cursor-pointer"
            >
              {skill}
            </button>
          ))}
        </div>

        {/* Proposals + Number of freelancers needed */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#4A524D]">
          <span>
            {t('প্রপোজাল:', 'Proposals:')}{' '}
            <span className="font-semibold text-[#0A0C0B]">
              {getProposalRangeLabel(proposalsNum, t)}
            </span>
          </span>
          {options.showFreelancersNeeded && (
            <span>
              {t('প্রয়োজনীয় ফ্রিল্যান্সার:', 'Number of freelancers needed:')}{' '}
              <span className="font-mono font-semibold text-[#0A0C0B] tabular-nums">1</span>
            </span>
          )}
        </div>

        {/* Bottom Verification + 5 Stars + Total Spent + Location */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4A524D] pt-0.5">
          <span className="inline-flex items-center gap-1 font-medium text-[#0A0C0B]">
            <CheckCircle2
              className={`w-3.5 h-3.5 ${
                job.paymentVerified !== false ? 'text-[#006A4E]' : 'text-[#8C9590]'
              }`}
            />
            {job.paymentVerified !== false
              ? t('পেমেন্ট ভেরিফায়েড', 'Payment verified')
              : t('পেমেন্ট আনভেরিফায়েড', 'Payment unverified')}
          </span>

          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-3.5 h-3.5 ${
                  job.paymentVerified !== false
                    ? 'text-[#006A4E] fill-[#006A4E]'
                    : 'text-slate-300 fill-slate-300'
                }`}
              />
            ))}
          </span>

          <span className="font-mono font-semibold text-[#0A0C0B] tabular-nums">
            {job.clientTotalSpent || '৳0'}{' '}
            <span className="font-sans font-normal text-[#4A524D]">
              {t('ব্যয়', 'spent')}
            </span>
          </span>

          <span className="inline-flex items-center gap-1 text-[#262B28]">
            <MapPin className="w-3.5 h-3.5 text-[#D92338]" />
            {job.clientLocation}
          </span>

          {(() => {
            const clientPresence = getClientPresence(
              job.clientId,
              job.clientName,
              job.clientLocation,
              user?.uid,
              presenceTick
            );
            return clientPresence.isOnline ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 text-[#00503A] dark:text-emerald-300 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {t('ক্লায়েন্ট অনলাইন', 'Client online')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#F3F5F4] dark:bg-[#132920] border border-[#D8DFDA] dark:border-[#1E4435] text-[#4A524D] dark:text-[#A9C2B6]">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                {t(
                  `ক্লায়েন্ট ${formatRelativeDuration(clientPresence.offlineMinutesAgo, 'bn')} অফলাইনে গেছেন`,
                  `Client offline ${formatRelativeDuration(clientPresence.offlineMinutesAgo, 'en')}`
                )}
              </span>
            );
          })()}
        </div>
      </article>
    );
  };

  // Pagination Bar Renderer (Images 2, 3, 4)
  const renderPagination = (
    page: number,
    totalPages: number,
    onPageChange: (next: number) => void
  ) => (
    <div className="px-6 py-4 border-t border-[#E8EEEA] flex items-center justify-end gap-2 text-xs font-medium">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[#4A524D] hover:text-[#006A4E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        {t('পূর্ববর্তী', 'Previous')}
      </button>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          className={`w-7 h-7 font-mono tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
            p === page
              ? 'font-bold text-[#006A4E] border-b-2 border-[#006A4E]'
              : 'text-[#262B28] hover:text-[#006A4E]'
          }`}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[#006A4E] hover:underline disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        {t('পরবর্তী', 'Next')}
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  // =========================================================================
  // VIEW 4: MY PROPOSALS (Images 5 & 6 — Active | Archived + 4 Stacked Cards)
  // =========================================================================
  if (activeView === 'proposals') {
    return (
      <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
              {t('আমার প্রপোজালসমূহ', 'My proposals')}
            </h1>
            <button
              type="button"
              onClick={() => switchView('feed')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t('আমার ফিডে ফিরুন', 'Back to My Feed')}
            </button>
          </div>

          {/* Underline Tabs: Active | Archived */}
          <div className="border-b border-[#D8DFDA] flex items-center gap-7 text-sm font-semibold">
            <button
              type="button"
              onClick={() => setProposalsTab('active')}
              className={`pb-3 border-b-2 transition-colors cursor-pointer ${
                proposalsTab === 'active'
                  ? 'border-[#006A4E] text-[#006A4E]'
                  : 'border-transparent text-[#262B28] hover:text-[#0A0C0B]'
              }`}
            >
              {t('সক্রিয়', 'Active')}
            </button>
            <button
              type="button"
              onClick={() => setProposalsTab('archived')}
              className={`pb-3 border-b-2 transition-colors cursor-pointer ${
                proposalsTab === 'archived'
                  ? 'border-[#006A4E] text-[#006A4E]'
                  : 'border-transparent text-[#262B28] hover:text-[#0A0C0B]'
              }`}
            >
              {t('আর্কাইভ', 'Archived')} ({archivedProposals.length + archivedInvitations.length})
            </button>
          </div>

          {proposalsTab === 'active' ? (
            <div className="space-y-6">
              {/* Card 1: Offers (N) */}
              <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-[#0A0C0B] tabular-nums">
                    {t('অফার', 'Offers')} ({hiredOffers.length})
                  </h2>
                  <span
                    title={t(
                      'ক্লায়েন্ট যখন আপনাকে হায়ার করে তখন অফার এখানে দেখাবে।',
                      'Direct offers from clients appear here once you are hired.'
                    )}
                    className="text-[#006A4E]"
                  >
                    <HelpCircle className="w-4 h-4" />
                  </span>
                </div>
                {hiredOffers.length === 0 ? (
                  <div className="px-6 py-5 text-xs text-[#4A524D]">
                    {t(
                      'এই মুহূর্তে কোনো নতুন অফার নেই।',
                      'You have no pending offers right now.'
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-[#E8EEEA]">
                    {hiredOffers.map((prop) => {
                      const dt = formatDateMeta(prop.createdAt, lang, t);
                      return (
                        <div
                          key={prop.id}
                          className="px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          <div className="sm:col-span-3 text-xs">
                            <p className="text-[#0A0C0B] font-medium">
                              {t('প্রাপ্ত:', 'Received')} {dt.formatted}
                            </p>
                            <p className="text-[#5B6560] mt-0.5">{dt.relative}</p>
                          </div>
                          <div className="sm:col-span-6 min-w-0">
                            <button
                              type="button"
                              onClick={() => onNavigate('job-detail', prop.jobId)}
                              className="text-sm font-semibold text-[#006A4E] hover:underline text-left cursor-pointer"
                            >
                              {prop.jobTitle}
                            </button>
                            <p className="text-xs text-[#4A524D] mt-0.5 font-mono tabular-nums">
                              {formatTaka(prop.bidAmount, { perHour: prop.bidType === 'hourly' })}{' '}
                              · {translateDuration(prop.estimatedDuration)}
                            </p>
                          </div>
                          <div className="sm:col-span-3 flex sm:justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void handleMessageClient(
                                  prop.clientId,
                                  prop.clientName || t('ক্লায়েন্ট', 'Client'),
                                  prop.jobTitle
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              {t('মেসেজ', 'Message')}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Card 2: Invitations to interview (N) */}
              <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#0A0C0B] tabular-nums">
                      {t('ইন্টারভিউ ইনভাইটেশন', 'Invitations to interview')} (
                      {activeInvitations.length})
                    </h2>
                    <span
                      title={t(
                        'ক্লায়েন্টরা আপনাকে সরাসরি ইন্টারভিউর জন্য ইনভাইট করলে এখানে দেখাবে।',
                        'Clients can invite you directly to interview for their open jobs.'
                      )}
                      className="text-[#006A4E]"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('invitations')}
                    className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                  >
                    {t('সব ইনভাইটেশন দেখুন', 'Manage all invitations')}
                  </button>
                </div>

                {activeInvitations.length === 0 ? (
                  <div className="px-6 py-5 text-xs text-[#4A524D]">
                    {t(
                      'এখনো কোনো ইন্টারভিউ ইনভাইটেশন আসেনি। আপনার প্রোফাইল সম্পূর্ণ রাখুন।',
                      'No interview invitations yet. Keep your profile complete to attract direct client invites.'
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-[#E8EEEA]">
                    {activeInvitations.map((inv) => {
                      const dt = formatDateMeta(inv.createdAt, lang, t);
                      return (
                        <div
                          key={inv.id}
                          className="px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          <div className="sm:col-span-3 text-xs">
                            <p className="text-[#0A0C0B] font-medium">
                              {t('প্রাপ্ত:', 'Received')} {dt.formatted}
                            </p>
                            <p className="text-[#5B6560] mt-0.5">{dt.relative}</p>
                          </div>
                          <div className="sm:col-span-6 min-w-0">
                            <p className="text-sm font-semibold text-[#006A4E] truncate">
                              {inv.jobTitle}
                            </p>
                            <p className="text-xs text-[#4A524D] mt-0.5 truncate">
                              {inv.clientName} · {inv.message}
                            </p>
                          </div>
                          <div className="sm:col-span-3 flex flex-wrap sm:justify-end gap-2">
                            {inv.status === 'pending' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void updateInvitationStatus(inv.id, 'accepted')}
                                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                                >
                                  {t('গ্রহণ করুন', 'Accept')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void updateInvitationStatus(inv.id, 'declined')}
                                  className="px-3 py-1.5 text-xs font-medium text-[#D92338] border border-[#D8DFDA] hover:bg-[#FDF0F1] rounded-md cursor-pointer"
                                >
                                  {t('বাতিল', 'Decline')}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleMessageClient(
                                    inv.clientId,
                                    inv.clientName,
                                    inv.jobTitle
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#006A4E] border border-[#006A4E] hover:bg-[#E8F4EF] rounded-md cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                {t('মেসেজ', 'Message')}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Card 3: Active proposals (N) — Shortlisted / Interviewing */}
              <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-[#0A0C0B] tabular-nums">
                    {t('সক্রিয় প্রপোজাল', 'Active proposals')} ({activeProposals.length})
                  </h2>
                  <span
                    title={t(
                      'ক্লায়েন্ট শর্টলিস্ট করেছে বা কথোপকথন চলছে এমন প্রপোজাল।',
                      'Proposals shortlisted by clients or in active discussion.'
                    )}
                    className="text-[#006A4E]"
                  >
                    <HelpCircle className="w-4 h-4" />
                  </span>
                </div>
                {activeProposals.length === 0 ? (
                  <div className="px-6 py-5 text-xs text-[#4A524D]">
                    {t(
                      'এখনো কোনো শর্টলিস্টেড বা সক্রিয় প্রপোজাল নেই।',
                      'No shortlisted proposals yet.'
                    )}
                  </div>
                ) : (
                  <div className="divide-y divide-[#E8EEEA]">
                    {activeProposals.map((prop) => {
                      const dt = formatDateMeta(prop.createdAt, lang, t);
                      return (
                        <div
                          key={prop.id}
                          className="px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          <div className="sm:col-span-3 text-xs">
                            <p className="text-[#0A0C0B] font-medium">
                              {t('শুরু:', 'Received')} {dt.formatted}
                            </p>
                            <p className="text-[#5B6560] mt-0.5">{dt.relative}</p>
                          </div>
                          <div className="sm:col-span-6 min-w-0">
                            <button
                              type="button"
                              onClick={() => onNavigate('job-detail', prop.jobId)}
                              className="text-sm font-semibold text-[#006A4E] hover:underline text-left cursor-pointer"
                            >
                              {prop.jobTitle}
                            </button>
                            <p className="text-xs text-[#4A524D] mt-0.5 font-mono tabular-nums">
                              {t('বিড:', 'Bid:')}{' '}
                              {formatTaka(prop.bidAmount, { perHour: prop.bidType === 'hourly' })}{' '}
                              · {translateDuration(prop.estimatedDuration)}
                            </p>
                          </div>
                          <div className="sm:col-span-3 flex sm:justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                void handleMessageClient(
                                  prop.clientId,
                                  prop.clientName || t('ক্লায়েন্ট', 'Client'),
                                  prop.jobTitle
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#006A4E] border border-[#006A4E] hover:bg-[#E8F4EF] rounded-md cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              {t('ক্লায়েন্টকে মেসেজ', 'Message Client')}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Card 4: Submitted proposals (N) */}
              <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#0A0C0B] tabular-nums">
                      {t('জমা দেওয়া প্রপোজাল', 'Submitted proposals')} ({submittedProposals.length})
                    </h2>
                    <span
                      title={t(
                        'আপনার জমা দেওয়া প্রপোজাল যেগুলো ক্লায়েন্টের রিভিউর অপেক্ষায় আছে।',
                        'Proposals you have submitted that are awaiting client review.'
                      )}
                      className="text-[#006A4E]"
                    >
                      <HelpCircle className="w-4 h-4" />
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchView('search')}
                    className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                  >
                    {t('নতুন কাজ খুঁজুন', 'Search more jobs')}
                  </button>
                </div>

                {submittedProposals.length === 0 ? (
                  <div className="px-6 py-5 text-xs text-[#4A524D] flex flex-wrap items-center justify-between gap-3">
                    <span>
                      {t(
                        'এখনো কোনো প্রপোজাল জমা দেওয়া হয়নি। আমার ফিড বা সার্চ থেকে প্রপোজাল পাঠান।',
                        'No submitted proposals waiting for review.'
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => switchView('feed')}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                    >
                      {t('আমার ফিড দেখুন', 'Browse My Feed')}
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E8EEEA]">
                    {submittedProposals.map((prop) => {
                      const dt = formatDateMeta(prop.createdAt, lang, t);
                      return (
                        <div
                          key={prop.id}
                          className="px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          <div className="sm:col-span-3 text-xs">
                            <p className="text-[#0A0C0B] font-medium">
                              {t('জমা:', 'Initiated')} {dt.formatted}
                            </p>
                            <p className="text-[#5B6560] mt-0.5">{dt.relative}</p>
                          </div>
                          <div className="sm:col-span-6 min-w-0">
                            <button
                              type="button"
                              onClick={() => onNavigate('job-detail', prop.jobId)}
                              className="text-sm font-semibold text-[#006A4E] hover:underline text-left cursor-pointer"
                            >
                              {prop.jobTitle}
                            </button>
                            <p className="text-xs text-[#4A524D] mt-0.5 font-mono tabular-nums">
                              {t('বিড:', 'Bid:')}{' '}
                              {formatTaka(prop.bidAmount, { perHour: prop.bidType === 'hourly' })}{' '}
                              · {translateDuration(prop.estimatedDuration)}
                            </p>
                          </div>
                          <div className="sm:col-span-3 flex sm:justify-end">
                            <button
                              type="button"
                              onClick={() => void updateProposalStatus(prop, 'withdrawn')}
                              className="px-3 py-1.5 text-xs font-medium text-[#D92338] border border-[#D8DFDA] hover:bg-[#FDF0F1] rounded-md cursor-pointer"
                            >
                              {t('প্রত্যাহার করুন', 'Withdraw')}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-[#0A0C0B] tabular-nums">
                  {t('আর্কাইভ করা প্রপোজাল', 'Archived proposals')} (
                  {archivedProposals.length + archivedInvitations.length})
                </h2>
                <span
                  title={t(
                    'প্রত্যাহারকৃত, বাতিল বা বন্ধ হওয়া কাজের প্রপোজাল এখানে সংরক্ষিত থাকে।',
                    'Proposals that were withdrawn, declined, or closed are archived here.'
                  )}
                  className="text-[#006A4E]"
                >
                  <HelpCircle className="w-4 h-4" />
                </span>
              </div>
              {archivedProposals.length === 0 && archivedInvitations.length === 0 ? (
                <div className="px-6 py-8 text-center text-xs text-[#4A524D]">
                  {t('কোনো আর্কাইভ করা প্রপোজাল নেই।', 'No archived proposals or invitations yet.')}
                </div>
              ) : (
                <div className="divide-y divide-[#E8EEEA]">
                  {archivedProposals.map((prop) => {
                    const dt = formatDateMeta(prop.createdAt, lang, t);
                    return (
                      <div
                        key={prop.id}
                        className="px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center hover:bg-[#FAFBF9]"
                      >
                        <div className="sm:col-span-3 text-xs">
                          <p className="text-[#0A0C0B] font-medium">
                            {t('শুরু:', 'Initiated')} {dt.formatted}
                          </p>
                          <p className="text-[#5B6560] mt-0.5">{dt.relative}</p>
                        </div>
                        <div className="sm:col-span-6 min-w-0">
                          <button
                            type="button"
                            onClick={() => onNavigate('job-detail', prop.jobId)}
                            className="text-sm font-semibold text-[#006A4E] hover:underline text-left cursor-pointer"
                          >
                            {prop.jobTitle}
                          </button>
                          <p className="text-xs text-[#4A524D] mt-0.5 font-mono tabular-nums">
                            {formatTaka(prop.bidAmount, { perHour: prop.bidType === 'hourly' })} ·{' '}
                            {translateDuration(prop.estimatedDuration)}
                          </p>
                        </div>
                        <div className="sm:col-span-3 sm:text-right text-xs font-semibold text-[#5B6560]">
                          {translateStatus(prop.status)}
                        </div>
                      </div>
                    );
                  })}
                  {archivedInvitations.map((inv) => {
                    const dt = formatDateMeta(inv.createdAt, lang, t);
                    return (
                      <div
                        key={inv.id}
                        className="px-6 py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center hover:bg-[#FAFBF9]"
                      >
                        <div className="sm:col-span-3 text-xs">
                          <p className="text-[#0A0C0B] font-medium">
                            {t('প্রাপ্ত:', 'Received')} {dt.formatted}
                          </p>
                          <p className="text-[#5B6560] mt-0.5">{dt.relative}</p>
                        </div>
                        <div className="sm:col-span-6 min-w-0">
                          <p className="text-sm font-semibold text-[#006A4E]">{inv.jobTitle}</p>
                          <p className="text-xs text-[#4A524D] mt-0.5">{inv.clientName}</p>
                        </div>
                        <div className="sm:col-span-3 sm:text-right text-xs font-semibold text-[#D92338]">
                          {t('বাতিল ইনভাইটেশন', 'Declined invitation')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: SAVED JOBS (Image 3 — Clean wide white card with Search | Saved jobs (N))
  // =========================================================================
  if (activeView === 'saved') {
    return (
      <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => switchView('feed')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t('আমার ফিডে ফিরুন', 'Back to My Feed')}
            </button>
          </div>

          <main className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
            {/* Underline Tabs matching Image 3 */}
            <div className="px-6 border-b border-[#D8DFDA] flex items-center gap-7 text-sm font-semibold">
              <button
                type="button"
                onClick={() => switchView('search')}
                className="py-4 border-b-2 border-transparent text-[#262B28] hover:text-[#0A0C0B] cursor-pointer"
              >
                {t('সার্চ', 'Search')}
              </button>
              <button
                type="button"
                onClick={() => switchView('saved')}
                className="py-4 border-b-2 border-[#006A4E] text-[#006A4E] tabular-nums cursor-pointer"
              >
                {t('সেভ করা কাজ', 'Saved jobs')} ({savedJobsList.length})
              </button>
            </div>

            {savedJobsList.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <p className="font-display text-base font-bold text-[#0A0C0B]">
                  {t('কোনো সেভ করা কাজ নেই', 'No saved jobs yet')}
                </p>
                <p className="text-sm text-[#262B28]">
                  {t(
                    'যেকোনো জব কার্ডের হার্ট আইকনে ক্লিক করে এখানে সংরক্ষণ করুন।',
                    'Click the heart icon on any job post in My Feed or Search to keep it here.'
                  )}
                </p>
                <div className="flex items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => switchView('feed')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                  >
                    {t('আমার ফিড দেখুন', 'Go to My Feed')}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchView('search')}
                    className="px-4 py-2 text-xs font-semibold text-[#006A4E] border border-[#006A4E] hover:bg-[#E8F4EF] rounded-md cursor-pointer"
                  >
                    {t('কাজ সার্চ করুন', 'Search Jobs')}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="divide-y divide-[#D8DFDA]">
                  {pagedSavedJobs.map((job) => {
                    const isClosed = job.status !== 'open';
                    const isExpanded = expandedJobIds.includes(job.id);
                    return (
                      <article
                        key={job.id}
                        className="p-6 hover:bg-[#FAFBF9] transition-colors space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            {isClosed && (
                              <p className="text-xs font-semibold text-amber-600">
                                {t('কাজটি আর উন্মুক্ত নেই', 'Job is no longer available')}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => onNavigate('job-detail', job.id)}
                              className="font-display text-base sm:text-[17px] font-bold text-[#0A0C0B] hover:text-[#006A4E] hover:underline text-left leading-snug cursor-pointer"
                            >
                              {job.title}
                            </button>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => void toggleSaveJob(job.id)}
                              aria-label={t('সরিয়ে ফেলুন', 'Dismiss saved job')}
                              title={t('সেভ তালিকা থেকে সরান', 'Remove from saved')}
                              className="w-8 h-8 rounded-full border border-[#D8DFDA] bg-white hover:bg-[#FDF0F1] text-[#4A524D] hover:text-[#D92338] flex items-center justify-center cursor-pointer"
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void toggleSaveJob(job.id)}
                              aria-label={t('আনসেভ করুন', 'Unsave job')}
                              title={t('আনসেভ করুন', 'Remove from saved jobs')}
                              className="w-8 h-8 rounded-full border border-[#006A4E] bg-[#E8F4EF] text-[#006A4E] hover:bg-[#FDF0F1] hover:border-[#D92338] hover:text-[#D92338] flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <Heart className="w-3.5 h-3.5 fill-current" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-[#4A524D]">
                          <span className="font-semibold text-[#0A0C0B]">
                            {job.budgetType === 'hourly'
                              ? t('ঘণ্টাভিত্তিক', 'Hourly')
                              : t('ফিক্সড-প্রাইস', 'Fixed-price')}
                          </span>{' '}
                          - {translateExperience(job.experienceLevel)} -{' '}
                          {t('সম্ভাব্য বাজেট:', 'Est. Budget:')}{' '}
                          <span className="font-mono font-semibold text-[#0A0C0B] tabular-nums">
                            {formatBudgetRange(job.budgetMin, job.budgetMax, job.budgetType)}
                          </span>{' '}
                          - {job.postedLabel || t('সদ্য প্রকাশিত', 'Posted recently')}
                        </p>

                        <div className="text-sm text-[#1E2421] leading-relaxed">
                          <p className={isExpanded ? '' : 'line-clamp-2'}>{job.description}</p>
                          {job.description.length > 120 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedJobIds((prev) =>
                                  prev.includes(job.id)
                                    ? prev.filter((id) => id !== job.id)
                                    : [...prev, job.id]
                                )
                              }
                              className="text-xs font-semibold text-[#006A4E] hover:underline mt-0.5 cursor-pointer"
                            >
                              {isExpanded ? t('কম দেখুন', 'less') : t('... আরও দেখুন', '... more')}
                            </button>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#4A524D] pt-1">
                          <span className="inline-flex items-center gap-1 font-medium text-[#0A0C0B]">
                            <CheckCircle2
                              className={`w-3.5 h-3.5 ${
                                job.paymentVerified !== false
                                  ? 'text-[#006A4E]'
                                  : 'text-[#8C9590]'
                              }`}
                            />
                            {job.paymentVerified !== false
                              ? t('পেমেন্ট ভেরিফায়েড', 'Payment verified')
                              : t('পেমেন্ট আনভেরিফায়েড', 'Payment unverified')}
                          </span>

                          <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  job.paymentVerified !== false
                                    ? 'text-[#006A4E] fill-[#006A4E]'
                                    : 'text-slate-300 fill-slate-300'
                                }`}
                              />
                            ))}
                          </span>

                          <span className="inline-flex items-center gap-1 text-[#262B28]">
                            <MapPin className="w-3.5 h-3.5 text-[#D92338]" />
                            {job.clientLocation}
                          </span>

                          {(() => {
                            const clientPresence = getClientPresence(
                              job.clientId,
                              job.clientName,
                              job.clientLocation,
                              user?.uid,
                              presenceTick
                            );
                            return clientPresence.isOnline ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 text-[#00503A] dark:text-emerald-300 font-semibold">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                {t('ক্লায়েন্ট অনলাইন', 'Client online')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#F3F5F4] dark:bg-[#132920] border border-[#D8DFDA] dark:border-[#1E4435] text-[#4A524D] dark:text-[#A9C2B6]">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                {t(
                                  `ক্লায়েন্ট ${formatRelativeDuration(clientPresence.offlineMinutesAgo, 'bn')} অফলাইনে গেছেন`,
                                  `Client offline ${formatRelativeDuration(clientPresence.offlineMinutesAgo, 'en')}`
                                )}
                              </span>
                            );
                          })()}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {renderPagination(safeSavedPage, totalSavedPages, setSavedPage)}
              </>
            )}
          </main>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: SEARCH RESULTS (Image 2 — 2-column Filter By + Search/Saved + N jobs found)
  // =========================================================================
  if (activeView === 'search') {
    return (
      <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => switchView('feed')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t('আমার ফিডে ফিরুন', 'Back to My Feed')}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* LEFT SIDEBAR: Classic Upwork "Filter By" Accordion Panel (Image 2) */}
            <aside className="lg:col-span-3 space-y-5">
              <h1 className="font-display text-lg font-bold text-[#0A0C0B]">
                {t('ফিল্টার করুন', 'Filter By')}
              </h1>

              {/* Category Accordion */}
              <div className="pb-5 border-b border-[#D8DFDA]">
                <button
                  type="button"
                  onClick={() => setOpenCat((p) => !p)}
                  className="w-full flex items-center justify-between text-sm font-bold text-[#0A0C0B] cursor-pointer"
                >
                  <span>{t('ক্যাটাগরি', 'Category')}</span>
                  {openCat ? (
                    <ChevronUp className="w-4 h-4 text-[#006A4E]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#006A4E]" />
                  )}
                </button>
                {openCat && (
                  <div className="mt-3 space-y-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#4A524D] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={categorySearch}
                        onChange={(e) => setCategorySearch(e.target.value)}
                        placeholder={t('ক্যাটাগরি নির্বাচন করুন', 'Select Categories')}
                        className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#C6D1CA] rounded-md focus:outline-none focus:border-[#006A4E]"
                      />
                    </div>
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {visibleCategories.map((cat) => (
                        <label
                          key={cat}
                          className="flex items-center gap-2 text-xs text-[#1E2421] cursor-pointer hover:text-[#006A4E]"
                        >
                          <input
                            type="checkbox"
                            checked={selectedCategories.includes(cat)}
                            onChange={() =>
                              toggleInArray(selectedCategories, cat, setSelectedCategories)
                            }
                            className="rounded border-[#C6D1CA] accent-[#006A4E]"
                          />
                          <span className="truncate">{translateCategory(cat)}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Experience Level Accordion */}
              <div className="pb-5 border-b border-[#D8DFDA]">
                <button
                  type="button"
                  onClick={() => setOpenExp((p) => !p)}
                  className="w-full flex items-center justify-between text-sm font-bold text-[#0A0C0B] cursor-pointer"
                >
                  <span>{t('অভিজ্ঞতার স্তর', 'Experience Level')}</span>
                  {openExp ? (
                    <ChevronUp className="w-4 h-4 text-[#006A4E]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#006A4E]" />
                  )}
                </button>
                {openExp && (
                  <div className="mt-3 space-y-2.5 text-xs text-[#1E2421]">
                    {(
                      [
                        { key: 'entry', bn: 'নতুন (Entry) - ৳', en: 'Entry Level - ৳' },
                        {
                          key: 'intermediate',
                          bn: 'মধ্যম (Intermediate) - ৳৳',
                          en: 'Intermediate - ৳৳',
                        },
                        { key: 'expert', bn: 'বিশেষজ্ঞ (Expert) - ৳৳৳', en: 'Expert - ৳৳৳' },
                      ] as const
                    ).map((item) => (
                      <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedExp.includes(item.key)}
                          onChange={() => toggleInArray(selectedExp, item.key, setSelectedExp)}
                          className="rounded border-[#C6D1CA] accent-[#006A4E]"
                        />
                        <span>
                          {t(item.bn, item.en)}{' '}
                          <span className="text-[#5B6560] font-mono tabular-nums">
                            ({expCounts[item.key]})
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Job Type Accordion */}
              <div className="pb-5 border-b border-[#D8DFDA]">
                <button
                  type="button"
                  onClick={() => setOpenType((p) => !p)}
                  className="w-full flex items-center justify-between text-sm font-bold text-[#0A0C0B] cursor-pointer"
                >
                  <span>{t('কাজের ধরন', 'Job Type')}</span>
                  {openType ? (
                    <ChevronUp className="w-4 h-4 text-[#006A4E]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#006A4E]" />
                  )}
                </button>
                {openType && (
                  <div className="mt-3 space-y-2.5 text-xs text-[#1E2421]">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedTypes.includes('hourly')}
                        onChange={() => toggleInArray(selectedTypes, 'hourly', setSelectedTypes)}
                        className="rounded border-[#C6D1CA] accent-[#006A4E]"
                      />
                      <span>
                        {t('ঘণ্টাভিত্তিক (ন্যূনতম ৳১০০/ঘণ্টা)', 'Hourly (Min ৳100/hr)')}{' '}
                        <span className="text-[#5B6560] font-mono tabular-nums">
                          ({typeCounts.hourly})
                        </span>
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedTypes.includes('fixed')}
                        onChange={() => toggleInArray(selectedTypes, 'fixed', setSelectedTypes)}
                        className="rounded border-[#C6D1CA] accent-[#006A4E]"
                      />
                      <span>
                        {t('ফিক্সড প্রাইস (ন্যূনতম ৳৫০০)', 'Fixed-Price (Min ৳500)')}{' '}
                        <span className="text-[#5B6560] font-mono tabular-nums">
                          ({typeCounts.fixed})
                        </span>
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {/* Number of Proposals Accordion (including 20 to 50 matching Image 2) */}
              <div className="pb-2">
                <button
                  type="button"
                  onClick={() => setOpenProps((p) => !p)}
                  className="w-full flex items-center justify-between text-sm font-bold text-[#0A0C0B] cursor-pointer"
                >
                  <span>{t('প্রপোজালের সংখ্যা', 'Number of Proposals')}</span>
                  {openProps ? (
                    <ChevronUp className="w-4 h-4 text-[#006A4E]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#006A4E]" />
                  )}
                </button>
                {openProps && (
                  <div className="mt-3 space-y-2.5 text-xs text-[#1E2421]">
                    {(
                      [
                        { key: 'lt5', bn: '৫টির কম', en: 'Less than 5' },
                        { key: '5to10', bn: '৫ থেকে ১০', en: '5 to 10' },
                        { key: '10to15', bn: '১০ থেকে ১৫', en: '10 to 15' },
                        { key: '15to20', bn: '১৫ থেকে ২০', en: '15 to 20' },
                        { key: '20to50', bn: '২০ থেকে ৫০', en: '20 to 50' },
                      ] as const
                    ).map((item) => (
                      <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedBuckets.includes(item.key)}
                          onChange={() =>
                            toggleInArray(selectedBuckets, item.key, setSelectedBuckets)
                          }
                          className="rounded border-[#C6D1CA] accent-[#006A4E]"
                        />
                        <span>
                          {t(item.bn, item.en)}{' '}
                          <span className="text-[#5B6560] font-mono tabular-nums">
                            ({bucketCounts[item.key]})
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </aside>

            {/* RIGHT MAIN CARD: Search | Saved jobs + Search Input + N jobs found */}
            <main className="lg:col-span-9 bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
              <div className="px-6 border-b border-[#D8DFDA] flex items-center gap-7 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => switchView('search')}
                  className="py-4 border-b-2 border-[#006A4E] text-[#006A4E] whitespace-nowrap cursor-pointer"
                >
                  {t('সার্চ', 'Search')}
                </button>
                <button
                  type="button"
                  onClick={() => switchView('saved')}
                  className="py-4 border-b-2 border-transparent text-[#262B28] hover:text-[#0A0C0B] whitespace-nowrap tabular-nums cursor-pointer"
                >
                  {t('সেভ করা কাজ', 'Saved jobs')} ({savedJobsList.length})
                </button>
              </div>

              {/* Search Input + Save Search + Advanced Search + Active Chips + Count/Sort/View */}
              <div className="p-6 border-b border-[#E8EEEA] space-y-3.5">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                >
                  <div className="flex flex-1 items-stretch border border-[#C6D1CA] rounded-md overflow-hidden focus-within:border-[#006A4E]">
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => {
                        setSearchInput(e.target.value);
                        setAppliedQuery(e.target.value);
                        setSearchPage(1);
                      }}
                      placeholder={t(
                        'কাজের শিরোনাম, দক্ষতা বা কীওয়ার্ড লিখুন...',
                        'Search for jobs'
                      )}
                      className="flex-1 px-3.5 py-2.5 text-sm text-[#0A0C0B] placeholder:text-[#5B6560] focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label={t('খুঁজুন', 'Search')}
                      className="px-4 bg-[#006A4E] hover:bg-[#00503A] text-white flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Search className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveSearch}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#F3F8F5] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FolderPlus className="w-4 h-4 text-[#006A4E]" />
                    {t('সার্চ সেভ করুন', 'Save search')}
                  </button>
                </form>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowAdvanced((p) => !p)}
                    className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                  >
                    {showAdvanced
                      ? t('অ্যাডভান্সড সার্চ লুকান', 'Hide Advanced Search')
                      : t('অ্যাডভান্সড সার্চ', 'Advanced Search')}
                  </button>
                </div>

                {showAdvanced && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-medium text-[#262B28] mb-1">
                        {t('ন্যূনতম বাজেট (৳ টাকা)', 'Minimum Budget (৳ BDT)')}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={minBudgetInput}
                        onChange={(e) => {
                          setMinBudgetInput(e.target.value);
                          setSearchPage(1);
                        }}
                        placeholder="500"
                        className="w-full px-3 py-2 text-xs font-mono border border-[#C6D1CA] rounded-md focus:outline-none focus:border-[#006A4E]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#262B28] mb-1">
                        {t('ক্লায়েন্টের অবস্থান', 'Client Location')}
                      </label>
                      <input
                        type="text"
                        value={locationFilter}
                        onChange={(e) => {
                          setLocationFilter(e.target.value);
                          setSearchPage(1);
                        }}
                        placeholder={t('যেমন: Dhaka, Bangladesh', 'e.g., Dhaka, Bangladesh')}
                        className="w-full px-3 py-2 text-xs border border-[#C6D1CA] rounded-md focus:outline-none focus:border-[#006A4E]"
                      />
                    </div>
                  </div>
                )}

                {activeFilterChips.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {activeFilterChips.map((chip) => (
                      <span
                        key={chip.key}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#E5EAE7] text-[#141816] text-xs font-medium rounded-[4px]"
                      >
                        <span>{chip.label}</span>
                        <button
                          type="button"
                          onClick={chip.onRemove}
                          aria-label={`Remove ${chip.label}`}
                          className="text-[#262B28] hover:text-[#D92338] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs font-semibold text-[#006A4E] hover:underline ml-1 cursor-pointer"
                    >
                      {t('ফিল্টার মুছুন', 'Clear filters')}
                    </button>
                  </div>
                )}

                {/* RSS + N jobs found + Sort + View Row */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="inline-flex items-center gap-2 text-[#0A0C0B]">
                    <Rss className="w-4 h-4 text-[#006A4E] shrink-0" />
                    <span className="font-mono text-sm font-bold tabular-nums">
                      {filteredJobs.length}
                    </span>
                    <span className="text-[#262B28] text-sm">
                      {t('টি কাজ পাওয়া গেছে', 'jobs found')}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <label className="inline-flex items-center gap-2 text-[#262B28]">
                      <span className="font-semibold text-[#0A0C0B]">
                        {t('সাজান:', 'Sort:')}
                      </span>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="px-3 py-1.5 text-xs bg-white border border-[#C6D1CA] rounded-md text-[#0A0C0B] focus:outline-none focus:border-[#006A4E] cursor-pointer"
                      >
                        <option value="newest">{t('সর্বশেষ', 'Newest')}</option>
                        <option value="highest-budget">
                          {t('সর্বোচ্চ বাজেট', 'Highest budget')}
                        </option>
                        <option value="fewest-proposals">
                          {t('কম প্রপোজাল', 'Fewest proposals')}
                        </option>
                      </select>
                    </label>

                    <button
                      type="button"
                      onClick={() => setCompactView((p) => !p)}
                      title={t('ভিউ পরিবর্তন', 'Toggle view')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#C6D1CA] rounded-md text-[#006A4E] hover:bg-[#F3F8F5] cursor-pointer"
                    >
                      <LayoutList className="w-4 h-4" />
                      <span className="hidden sm:inline text-[#0A0C0B] font-medium">
                        {compactView ? t('কম্প্যাক্ট', 'Compact') : t('বিস্তারিত', 'Detailed')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {filteredJobs.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <p className="font-display text-base font-bold text-[#0A0C0B]">
                    {t('কোনো প্রজেক্ট পাওয়া যায়নি', 'No matching jobs found')}
                  </p>
                  <p className="text-sm text-[#262B28]">
                    {t(
                      'অন্য কীওয়ার্ড ব্যবহার করুন অথবা বাম পাশের ফিল্টার মুছে সব কাজ দেখুন।',
                      'Adjust your keywords or clear filters to view all open briefs.'
                    )}
                  </p>
                  {activeFilterChips.length > 0 && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] rounded-md cursor-pointer"
                    >
                      {t('সব ফিল্টার মুছুন', 'Clear all filters')}
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#D8DFDA]">
                    {pagedSearchJobs.map((job) =>
                      renderJobRow(job, { showFreelancersNeeded: true })
                    )}
                  </div>
                  {renderPagination(safeSearchPage, totalSearchPages, setSearchPage)}
                </>
              )}
            </main>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1 (DEFAULT): 3-COLUMN "MY FEED" (Image 1)
  // Left: Feed Nav + Recent Searches + My Categories + Quick Left Filter By
  // Center: My Feed Job Posts
  // Right: My Profile + Visibility + Availability (100% bar) + Proposals Links
  // =========================================================================
  return (
    <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        {/* Top Row: "Find Work" Heading + Wide "Search for jobs" Bar + "Advanced Search" (Image 1) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-3 pt-1">
            <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
              {t('কাজ খুঁজুন', 'Find Work')}
            </h1>
          </div>

          <div className="lg:col-span-6 space-y-2">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-stretch bg-white border border-[#C6D1CA] rounded-md overflow-hidden focus-within:border-[#006A4E]"
            >
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t(
                  'কাজের শিরোনাম বা দক্ষতা লিখে খুঁজুন...',
                  'Search for jobs'
                )}
                className="flex-1 px-4 py-2.5 text-sm text-[#0A0C0B] placeholder:text-[#5B6560] focus:outline-none"
              />
              <button
                type="submit"
                aria-label={t('খুঁজুন', 'Search')}
                className="px-4 bg-[#006A4E] hover:bg-[#00503A] text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => runSearchQuery(searchInput, true)}
                className="font-semibold text-[#006A4E] hover:underline cursor-pointer"
              >
                {t('অ্যাডভান্সড সার্চ', 'Advanced Search')}
              </button>
              <span className="text-[#4A524D] font-mono tabular-nums">
                {filteredJobs.length} {t('টি কাজ উপলব্ধ', 'open jobs')}
              </span>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-3" />
        </div>

        {/* 3-Column Feed Grid (Image 1) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* COLUMN 1 (LEFT SIDEBAR): Feed Nav + Recent Searches + My Categories + Quick Filter By */}
          <aside className="lg:col-span-3 space-y-6">
            {/* Feed Nav */}
            <nav aria-label="Feed views" className="space-y-1 text-sm">
              {(
                [
                  { id: 'my-feed', bn: 'আমার ফিড', en: 'My Feed' },
                  { id: 'best-matches', bn: 'সেরা মিল', en: 'Best Matches' },
                  { id: 'recommended', bn: 'সুপারিশকৃত', en: 'Recommended' },
                ] as const
              ).map((tab) => {
                const isActive = feedSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFeedSubTab(tab.id)}
                    className={`w-full text-left px-3 py-2 rounded-md transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#E8F4EF] text-[#006A4E] font-bold'
                        : 'text-[#1E2421] hover:bg-white hover:text-[#006A4E] font-medium'
                    }`}
                  >
                    {t(tab.bn, tab.en)}
                  </button>
                );
              })}
            </nav>

            {/* Recent Searches (Image 1) */}
            <div className="pt-4 border-t border-[#D8DFDA] space-y-2">
              <h2 className="font-display text-sm font-bold text-[#0A0C0B]">
                {t('সাম্প্রতিক সার্চ', 'Recent Searches')}
              </h2>
              <ul className="space-y-1.5 text-xs">
                {recentSearches.map((term) => (
                  <li key={term}>
                    <button
                      type="button"
                      onClick={() => runSearchQuery(term)}
                      className="text-[#006A4E] hover:underline font-medium text-left cursor-pointer"
                    >
                      {term}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* My Categories (Image 1) */}
            <div className="pt-4 border-t border-[#D8DFDA] space-y-2.5">
              <h2 className="font-display text-sm font-bold text-[#0A0C0B]">
                {t('আমার ক্যাটাগরি', 'My Categories')}
              </h2>
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const cat = myFreelancerProfile?.category || CATEGORIES[0];
                    setSelectedCategories([cat]);
                    switchView('search');
                  }}
                  className="block text-xs font-medium text-[#006A4E] hover:underline text-left cursor-pointer"
                >
                  {translateCategory(myFreelancerProfile?.category || CATEGORIES[0])}
                </button>
                {myFreelancerProfile?.specialty && (
                  <p className="text-xs text-[#4A524D]">{myFreelancerProfile.specialty}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('onboarding')}
                title={t('ক্যাটাগরি এডিট করুন', 'Edit categories')}
                className="w-8 h-8 rounded-full border border-[#D8DFDA] bg-white hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Left-Side Quick Job Filters (Requested: left side filtering job inside My Feed) */}
            <div className="pt-4 border-t border-[#D8DFDA] space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-[#0A0C0B]">
                  {t('কাজ ফিল্টার করুন', 'Filter Jobs')}
                </h2>
                {(selectedTypes.length > 0 ||
                  selectedExp.length > 0 ||
                  selectedCategories.length > 0) && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-[11px] font-semibold text-[#D92338] hover:underline cursor-pointer"
                  >
                    {t('রিসেট', 'Reset')}
                  </button>
                )}
              </div>

              <div className="space-y-2 text-xs text-[#1E2421]">
                <p className="font-semibold text-[#0A0C0B]">{t('কাজের ধরন', 'Job Type')}</p>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes('fixed')}
                    onChange={() => toggleInArray(selectedTypes, 'fixed', setSelectedTypes)}
                    className="rounded border-[#C6D1CA] accent-[#006A4E]"
                  />
                  <span>
                    {t('ফিক্সড (ন্যূনতম ৳৫০০)', 'Fixed-Price (Min ৳500)')}{' '}
                    <span className="text-[#5B6560] font-mono tabular-nums">
                      ({typeCounts.fixed})
                    </span>
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes('hourly')}
                    onChange={() => toggleInArray(selectedTypes, 'hourly', setSelectedTypes)}
                    className="rounded border-[#C6D1CA] accent-[#006A4E]"
                  />
                  <span>
                    {t('ঘণ্টাভিত্তিক (ন্যূনতম ৳১০০/ঘণ্টা)', 'Hourly (Min ৳100/hr)')}{' '}
                    <span className="text-[#5B6560] font-mono tabular-nums">
                      ({typeCounts.hourly})
                    </span>
                  </span>
                </label>
              </div>

              <div className="space-y-2 text-xs text-[#1E2421]">
                <p className="font-semibold text-[#0A0C0B]">
                  {t('অভিজ্ঞতার স্তর', 'Experience Level')}
                </p>
                {(
                  [
                    { key: 'entry', bn: 'নতুন (Entry)', en: 'Entry Level' },
                    { key: 'intermediate', bn: 'মধ্যম (Intermediate)', en: 'Intermediate' },
                    { key: 'expert', bn: 'বিশেষজ্ঞ (Expert)', en: 'Expert' },
                  ] as const
                ).map((item) => (
                  <label key={item.key} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedExp.includes(item.key)}
                      onChange={() => toggleInArray(selectedExp, item.key, setSelectedExp)}
                      className="rounded border-[#C6D1CA] accent-[#006A4E]"
                    />
                    <span>
                      {t(item.bn, item.en)}{' '}
                      <span className="text-[#5B6560] font-mono tabular-nums">
                        ({expCounts[item.key]})
                      </span>
                    </span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={() => switchView('search')}
                className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
              >
                {t('আরও ফিল্টার দেখুন →', 'All filters & search →')}
              </button>
            </div>
          </aside>

          {/* COLUMN 2 (MIDDLE): "My Feed" White Card with Job Stream (Image 1) */}
          <main className="lg:col-span-6 bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-[#0A0C0B]">
                {feedSubTab === 'my-feed'
                  ? t('আমার ফিড', 'My Feed')
                  : feedSubTab === 'best-matches'
                    ? t('সেরা মিল', 'Best Matches')
                    : t('সুপারিশকৃত কাজ', 'Recommended')}
              </h2>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setFeedMenuOpen((p) => !p)}
                  aria-label={t('ফিড অপশন', 'Feed options')}
                  className="w-8 h-8 rounded-full border border-[#D8DFDA] hover:border-[#006A4E] text-[#4A524D] hover:text-[#006A4E] flex items-center justify-center cursor-pointer"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
                {feedMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-48 bg-white border border-[#D8DFDA] rounded-md shadow-lg py-1 z-20 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setCompactView((p) => !p);
                        setFeedMenuOpen(false);
                      }}
                      className="w-full px-3.5 py-2 text-left text-[#0A0C0B] hover:bg-[#E8F4EF] cursor-pointer"
                    >
                      {compactView
                        ? t('বিস্তারিত ভিউ', 'Switch to Detailed View')
                        : t('কম্প্যাক্ট ভিউ', 'Switch to Compact View')}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchView('saved')}
                      className="w-full px-3.5 py-2 text-left text-[#0A0C0B] hover:bg-[#E8F4EF] cursor-pointer"
                    >
                      {t('সেভ করা কাজ দেখুন', 'View Saved Jobs')} ({savedJobsList.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => switchView('search')}
                      className="w-full px-3.5 py-2 text-left text-[#0A0C0B] hover:bg-[#E8F4EF] cursor-pointer"
                    >
                      {t('সব ফিল্টার ও সার্চ', 'Open Full Job Search')}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="font-display text-base font-bold text-[#0A0C0B]">
                  {t('কোনো কাজ পাওয়া যায়নি', 'No jobs match your active feed filters')}
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-2 px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] rounded-md cursor-pointer"
                >
                  {t('ফিল্টার মুছুন', 'Clear filters')}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#D8DFDA]">
                {filteredJobs.map((job) =>
                  renderJobRow(job, { showFreelancersNeeded: false })
                )}
              </div>
            )}
          </main>

          {/* COLUMN 3 (RIGHT SIDEBAR): Logged-in Profile Sidebar OR Guest Sign-In Card */}
          <aside className="lg:col-span-3 space-y-6">
            {!user ? (
              <div className="bg-white border border-[#D8DFDA] rounded-md p-5 space-y-4">
                <div className="space-y-1.5">
                  <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                    {t('কাজে আবেদন করতে লগ ইন করুন', 'Sign in to apply for jobs')}
                  </h2>
                  <p className="text-xs text-[#4A524D] leading-relaxed">
                    {t(
                      'ফ্রিল্যান্সার অ্যাকাউন্ট খুললে প্রপোজাল জমা দিতে, কাজ সেভ করতে এবং আপনার প্রোফাইল পরিচালনা করতে পারবেন।',
                      'Sign in or create a free freelancer account to submit proposals, save jobs, and manage your profile.'
                    )}
                  </p>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('signup')}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-[#D92338] hover:bg-[#B81B2E] rounded-md transition-colors cursor-pointer"
                  >
                    {t('ফ্রি সাইন আপ করুন', 'Sign Up Free')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('login')}
                    className="w-full py-2.5 px-4 text-xs font-semibold text-[#006A4E] bg-white hover:bg-[#E8F4EF] border border-[#006A4E] rounded-md transition-colors cursor-pointer"
                  >
                    {t('লগ ইন করুন', 'Log In')}
                  </button>
                </div>

                <div className="pt-3 border-t border-[#E8EEEA] space-y-2 text-xs text-[#262B28]">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                    {t('ন্যূনতম ফিক্সড ৳৫০০ · ঘণ্টাভিত্তিক ৳১০০/ঘণ্টা', 'Fixed from ৳500 · Hourly from ৳100/hr')}
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                    {t('বিকাশ · রকেট · নগদ · সব ব্যাংক', 'bKash · Rocket · Nagad · All Banks')}
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                    {t('Windows 11 টাইম ট্র্যাকার সুবিধা', 'Windows 11 Time Tracker included')}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* My Profile */}
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3">
                    {profileAvatar ? (
                      <img
                        src={profileAvatar}
                        alt={profileName}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-full object-cover object-top border border-[#D8DFDA] shrink-0"
                      />
                    ) : (
                      <span className="w-11 h-11 rounded-full bg-[#006A4E] text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {profileName.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-bold text-[#0A0C0B] truncate">
                        {t('আমার প্রোফাইল', 'My Profile')}
                      </h2>
                      <p className="text-xs text-[#4A524D] truncate">{profileName}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (myFreelancerProfile) {
                        onNavigate('freelancer-profile', myFreelancerProfile.id);
                      } else {
                        onNavigate('onboarding');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {t('প্রোফাইল দেখুন', 'View Profile')}
                  </button>
                </div>

                {/* Visibility */}
                <div className="pt-4 border-t border-[#D8DFDA] space-y-2">
                  <h3 className="font-display text-sm font-bold text-[#0A0C0B]">
                    {t('দৃশ্যমানতা', 'Visibility')}
                  </h3>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs text-[#1E2421]">
                      <Globe className="w-4 h-4 text-[#4A524D] shrink-0" />
                      {myFreelancerProfile?.isPublic === false
                        ? t('প্রাইভেট', 'Private')
                        : t('পাবলিক', 'Public')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('onboarding')}
                      aria-label={t('দৃশ্যমানতা এডিট করুন', 'Edit visibility')}
                      className="w-7 h-7 rounded-full border border-[#D8DFDA] bg-white hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Availability + Completeness Progress Bar */}
                <div className="pt-4 border-t border-[#D8DFDA] space-y-3">
                  <h3 className="font-display text-sm font-bold text-[#0A0C0B]">
                    {t('সময়সূচী', 'Availability')}
                  </h3>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-start gap-2 text-xs text-[#1E2421] leading-snug">
                      <Clock className="w-4 h-4 text-[#4A524D] shrink-0 mt-0.5" />
                      <span>
                        {myFreelancerProfile?.availability
                          ? translateAvailability(myFreelancerProfile.availability)
                          : t('প্রয়োজন অনুযায়ী - অফারের জন্য উন্মুক্ত', 'As Needed - Open to Offers')}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('onboarding')}
                      aria-label={t('সময়সূচী এডিট করুন', 'Edit availability')}
                      className="w-7 h-7 rounded-full border border-[#D8DFDA] bg-white hover:border-[#006A4E] text-[#006A4E] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-1.5 bg-[#DCE3DE] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#006A4E] rounded-full"
                        style={{ width: `${profileCompleteness}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#262B28] tabular-nums">
                      {profileCompleteness}%
                    </span>
                  </div>
                </div>

                {/* Proposals Summary Links */}
                <div className="pt-4 border-t border-[#D8DFDA] space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-[#0A0C0B]">
                    {t('প্রপোজালসমূহ', 'Proposals')}
                  </h3>
                  <div className="space-y-2 text-xs">
                    <button
                      type="button"
                      onClick={() => switchView('proposals')}
                      className="block text-[#006A4E] hover:underline font-medium text-left cursor-pointer tabular-nums"
                    >
                      {pendingInvitationsCount}{' '}
                      {t('টি ইন্টারভিউ ইনভাইটেশন', 'invitations to interview')}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchView('proposals')}
                      className="block text-[#006A4E] hover:underline font-medium text-left cursor-pointer tabular-nums"
                    >
                      {activeProposals.length} {t('টি সক্রিয় ক্যান্ডিডেসি', 'active candidacies')}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchView('proposals')}
                      className="block text-[#006A4E] hover:underline font-medium text-left cursor-pointer tabular-nums"
                    >
                      {submittedProposals.length} {t('টি জমা দেওয়া প্রপোজাল', 'submitted proposals')}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchView('saved')}
                      className="block text-[#006A4E] hover:underline font-medium text-left cursor-pointer tabular-nums"
                    >
                      {savedJobsList.length} {t('টি সেভ করা কাজ', 'saved jobs')}
                    </button>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
