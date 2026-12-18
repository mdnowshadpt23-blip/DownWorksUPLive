import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownNarrowWide,
  ArrowUpWideNarrow,
  Award,
  Bookmark,
  Briefcase,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  Palette,
  PanelLeftClose,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  ThumbsUp,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { VerificationBadge } from '../components/VerificationBadge';
import {
  COLOR_SWATCH_GRID,
  DISCOVERY_CATEGORIES,
  DISCOVERY_PROJECTS,
  DISCOVERY_SERVICES,
  POPULAR_TOOLS,
  getFallbackDiscoveryMeta,
  type CreativeServicePackage,
  type DiscoveryProjectItem,
  type WorkSampleItem,
} from '../data/discoveryCatalog';
import {
  formatAccountLiveDate,
  formatOnlineForDuration,
  formatRelativeDuration,
  getFreelancerPresence,
  toLocalDigits,
  usePresenceMinuteTick,
} from '../data/presenceTracker';
import {
  SCHEMA_LIMITS,
  type AppRoute,
  type ExperienceLevel,
  type FreelancerProfile,
} from '../types/marketplace';

interface SearchTalentPageProps {
  initialQuery?: string;
  onNavigate: (route: AppRoute, id?: string) => void;
}

type DiscoveryMode = 'freelancers' | 'services' | 'projects' | 'saved';
type SortKey =
  | 'recommended'
  | 'online-first'
  | 'top-rated'
  | 'lowest-price'
  | 'highest-price'
  | 'fastest-response';
type AvailabilityFilterKey = 'all' | 'full-time' | 'freelance';
type DeliveryFilterKey = 'all' | 'lt_week' | '1_2_weeks' | 'within_month';

const SAVED_TALENT_KEY = 'downworksup_saved_freelancers';

function loadSavedTalentIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SAVED_TALENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68;
}

function formatCompactViews(n: number, lang: 'bn' | 'en'): string {
  if (n >= 1000) {
    const k = (n / 1000).toFixed(1).replace(/\.0$/, '');
    return `${toLocalDigits(k, lang)}K`;
  }
  return toLocalDigits(n, lang);
}

const SEARCH_STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'for', 'of', 'in', 'to', 'with', 'by', 'on', 'at', 'expert', 'specialist', 'freelancer',
  'এবং', 'ও', 'এর', 'জন্য', 'ফ্রিল্যান্সার',
]);

const SEARCH_SYNONYM_GROUPS: string[][] = [
  ['graphic', 'graphics', 'গ্রাফিক', 'গ্রাফিক্স', 'illustrator', 'photoshop', 'logo', 'brand', 'branding', 'packaging', 'poster', 'banner', 'visual', 'social media'],
  ['design', 'designer', 'designers', 'ডিজাইন', 'ডিজাইনার', 'ui', 'ux', 'figma', 'creative', 'graphic', 'logo', 'brand', 'visual', 'illustrator', 'photoshop'],
  ['logo', 'লোগো', 'brand', 'branding', 'monogram', 'identity', 'graphic'],
  ['web', 'website', 'ওয়েব', 'ওয়েবসাইট', 'react', 'next', 'frontend', 'full-stack', 'software', 'tailwind'],
  ['develop', 'developer', 'development', 'dev', 'engineer', 'ডেভেলপার', 'ডেভেলপমেন্ট', 'react', 'node', 'typescript', 'full-stack', 'software'],
  ['data', 'ডাটা', 'ডেটা', 'sql', 'python', 'analytics', 'dbt', 'bi', 'warehouse'],
  ['seo', 'এসইও', 'market', 'marketing', 'মার্কেটিং', 'growth', 'demand', 'social'],
  ['writ', 'writer', 'writing', 'রাইটার', 'রাইটিং', 'doc', 'documentation', 'copy', 'content', 'technical'],
];

function stemSearchToken(token: string): string {
  const t = token.trim().toLowerCase();
  if (t.length <= 3) return t;
  if (t.endsWith('ers') && t.length > 5) return t.slice(0, -3);
  if (t.endsWith('er') && t.length > 4) return t.slice(0, -2);
  if (t.endsWith('ing') && t.length > 5) return t.slice(0, -3);
  if (t.endsWith('ics') && t.length > 5) return t.slice(0, -1);
  if (t.endsWith('s') && !t.endsWith('ss') && t.length > 4) return t.slice(0, -1);
  return t;
}

function expandSearchToken(token: string): string[] {
  const stem = stemSearchToken(token);
  const related = new Set<string>([token, stem]);
  for (const group of SEARCH_SYNONYM_GROUPS) {
    if (group.some((item) => item === token || item === stem || stemSearchToken(item) === stem)) {
      for (const item of group) related.add(item);
    }
  }
  return Array.from(related);
}

function scoreSmartSearch(haystack: string, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 1;
  const hay = haystack.toLowerCase();
  let score = 0;

  // Strong bonus for exact contiguous phrase match
  if (hay.includes(q)) {
    score += 120;
  }

  const rawTokens = q
    .split(/[\s,./&|+-]+/)
    .map((tok) => tok.trim())
    .filter((tok) => tok.length >= 2 && !SEARCH_STOP_WORDS.has(tok));

  const tokens = rawTokens.length > 0 ? rawTokens : [q];
  let directHits = 0;
  let synonymHits = 0;

  for (const tok of tokens) {
    const stem = stemSearchToken(tok);
    if (hay.includes(tok) || (stem.length >= 3 && hay.includes(stem))) {
      directHits += 1;
      score += 40;
    } else {
      const synonyms = expandSearchToken(tok);
      if (synonyms.some((syn) => syn.length >= 2 && hay.includes(syn))) {
        synonymHits += 1;
        score += 14;
      }
    }
  }

  // Bonus when every token matches directly or via stem
  if (directHits === tokens.length) {
    score += 35;
  }

  // Must match at least one token (directly or via curated synonym)
  if (directHits === 0 && synonymHits === 0 && score === 0) {
    return 0;
  }
  return score;
}

interface LightboxItem {
  title: string;
  summary: string;
  imageUrl: string;
  category: string;
  ownerName: string;
  freelancerId: string;
  colorHex: string;
  likes: number;
  views: number;
}

export function SearchTalentPage({ initialQuery = '', onNavigate }: SearchTalentPageProps) {
  const {
    allFreelancers,
    myClientJobs,
    user,
    activeRole,
    getVerificationBadge,
    sendInvitation,
    pushToast,
  } = useMarketplace();
  const {
    lang,
    t,
    formatNumber,
    formatTaka,
    localizeFreelancer,
  } = useLanguage();
  const presenceTick = usePresenceMinuteTick();

  // Primary discovery mode (synced between search pill tabs & sidebar Availability toggles)
  const [mode, setMode] = useState<DiscoveryMode>('freelancers');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Search & Sort
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<SortKey>('recommended');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);

  // Filter states (matching all Behance Hire/Services/Explore filters + extra helpful filters)
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [availabilityType, setAvailabilityType] = useState<AvailabilityFilterKey>('all');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [proOnly, setProOnly] = useState(false);
  const [respondsQuicklyOnly, setRespondsQuicklyOnly] = useState(false);
  const [escrowReadyOnly, setEscrowReadyOnly] = useState(false);
  const [highSuccessOnly, setHighSuccessOnly] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('All');
  const [cityQuery, setCityQuery] = useState('');
  const [toolSearch, setToolSearch] = useState('');
  const [selectedTool, setSelectedTool] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedExp, setSelectedExp] = useState<'all' | ExperienceLevel>('all');
  const [deliveryFilter, setDeliveryFilter] = useState<DeliveryFilterKey>('all');

  // Sidebar accordion open states
  const [openCategories, setOpenCategories] = useState(true);
  const [openAvailability, setOpenAvailability] = useState(true);
  const [openCreatorInfo, setOpenCreatorInfo] = useState(true);
  const [openPrice, setOpenPrice] = useState(false);
  const [openLocation, setOpenLocation] = useState(false);
  const [openTools, setOpenTools] = useState(false);
  const [openColor, setOpenColor] = useState(false);
  const [openExtra, setOpenExtra] = useState(false);

  // UI interactions
  const [savedIds, setSavedIds] = useState<string[]>(() => loadSavedTalentIds());
  const [likedProjectIds, setLikedProjectIds] = useState<string[]>([]);
  const [expandedToolsFor, setExpandedToolsFor] = useState<Record<string, boolean>>({});
  const [visibleServicesCount, setVisibleServicesCount] = useState(9);

  // Lightbox & Inquiry Modal states
  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null);
  const [inviteTarget, setInviteTarget] = useState<{
    freelancerId: string;
    ownerId: string;
    isCatalog?: boolean;
    displayName: string;
    specialty: string;
    defaultJobTitle?: string;
  } | null>(null);
  const [inviteJobTitle, setInviteJobTitle] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');
  const [sendingInvite, setSendingInvite] = useState(false);

  const categoryStripRef = useRef<HTMLDivElement>(null);
  const workStripRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const sortMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialQuery) setSearchQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (!sortMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sortMenuOpen]);

  const sortOptions: {
    id: SortKey;
    labelBn: string;
    labelEn: string;
    hintBn: string;
    hintEn: string;
    Icon: typeof Sparkles;
  }[] = [
    {
      id: 'recommended',
      labelBn: 'সুপারিশকৃত',
      labelEn: 'Recommended',
      hintBn: 'সেরা ম্যাচ, PRO ও উচ্চ সফলতা',
      hintEn: 'Best match, PRO & top success',
      Icon: Sparkles,
    },
    {
      id: 'online-first',
      labelBn: 'এখন অনলাইন আগে',
      labelEn: 'Online Now First',
      hintBn: 'সরাসরি সক্রিয় ফ্রিল্যান্সার প্রথমে',
      hintEn: 'Active specialists online right now',
      Icon: Radio,
    },
    {
      id: 'top-rated',
      labelBn: 'সেরা রেটিং / জনপ্রিয়',
      labelEn: 'Top Rated',
      hintBn: 'সর্বোচ্চ জব সাকসেস ও রিভিউ',
      hintEn: 'Highest job success & reviews',
      Icon: Award,
    },
    {
      id: 'lowest-price',
      labelBn: 'কম রেট থেকে বেশি',
      labelEn: 'Lowest Price',
      hintBn: 'ন্যূনতম ৳১০০/ঘণ্টা থেকে শুরু',
      hintEn: 'Starting from ৳100/hr minimum',
      Icon: ArrowDownNarrowWide,
    },
    {
      id: 'highest-price',
      labelBn: 'বেশি রেট থেকে কম',
      labelEn: 'Highest Price',
      hintBn: 'সিনিয়র ও প্রিন্সিপাল স্পেশালিস্ট',
      hintEn: 'Senior & principal specialists',
      Icon: ArrowUpWideNarrow,
    },
    {
      id: 'fastest-response',
      labelBn: 'দ্রুত রিপ্লাই',
      labelEn: 'Fastest Response',
      hintBn: 'তাৎক্ষণিক সাড়া দেওয়া ফ্রিল্যান্সার',
      hintEn: 'Quickest reply turnaround time',
      Icon: Zap,
    },
  ];
  const activeSortOption = sortOptions.find((opt) => opt.id === sortBy) || sortOptions[0];

  const toggleSaveFreelancer = (flId: string, name: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(flId);
      const next = exists ? prev.filter((id) => id !== flId) : [...prev, flId];
      try {
        window.localStorage.setItem(SAVED_TALENT_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      pushToast(
        'info',
        exists
          ? t(`${name}-কে সেভ তালিকা থেকে সরানো হয়েছে।`, `Removed ${name} from saved list.`)
          : t(`${name}-কে সেভ তালিকায় সংরক্ষণ করা হয়েছে।`, `Saved ${name} to your shortlist.`)
      );
      return next;
    });
  };

  const toggleLikeProject = (projectId: string) => {
    setLikedProjectIds((prev) =>
      prev.includes(projectId) ? prev.filter((id) => id !== projectId) : [...prev, projectId]
    );
  };

  const handleCopyProfileLink = async (flId: string, name: string) => {
    const shareUrl = `${window.location.origin}/#/freelancer/${flId}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      pushToast(
        'success',
        t(`${name}-এর প্রোফাইল লিংক কপি হয়েছে।`, `${name}'s profile link copied.`)
      );
    } catch {
      pushToast('info', shareUrl);
    }
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedCategory !== 'All') count += 1;
    if (availabilityType !== 'all') count += 1;
    if (onlineOnly) count += 1;
    if (proOnly) count += 1;
    if (respondsQuicklyOnly) count += 1;
    if (escrowReadyOnly) count += 1;
    if (highSuccessOnly) count += 1;
    if (minPrice.trim() || maxPrice.trim()) count += 1;
    if (selectedCountry !== 'All') count += 1;
    if (cityQuery.trim()) count += 1;
    if (selectedTool) count += 1;
    if (selectedColor) count += 1;
    if (selectedExp !== 'all') count += 1;
    if (deliveryFilter !== 'all') count += 1;
    return count;
  }, [
    selectedCategory,
    availabilityType,
    onlineOnly,
    proOnly,
    respondsQuicklyOnly,
    escrowReadyOnly,
    highSuccessOnly,
    minPrice,
    maxPrice,
    selectedCountry,
    cityQuery,
    selectedTool,
    selectedColor,
    selectedExp,
    deliveryFilter,
  ]);

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setAvailabilityType('all');
    setOnlineOnly(false);
    setProOnly(false);
    setRespondsQuicklyOnly(false);
    setEscrowReadyOnly(false);
    setHighSuccessOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setSelectedCountry('All');
    setCityQuery('');
    setSelectedTool('');
    setToolSearch('');
    setSelectedColor('');
    setSelectedExp('all');
    setDeliveryFilter('all');
    setSortBy('recommended');
  };

  // Enriched Freelancers list
  const enrichedFreelancers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minVal = minPrice.trim() ? Number(minPrice) : null;
    const maxVal = maxPrice.trim() ? Number(maxPrice) : null;
    const cityQ = cityQuery.trim().toLowerCase();

    const mapped = allFreelancers
      .map((raw) => {
        const localized = localizeFreelancer(raw);
        const meta = getFallbackDiscoveryMeta(raw.id, raw.category, raw.location, raw.skills);
        const presence = getFreelancerPresence(raw, user?.uid, presenceTick);
        const searchHaystack = `${raw.displayName} ${localized.displayName} ${raw.title} ${localized.title} ${raw.category} ${raw.specialty} ${raw.overview} ${localized.overview} ${raw.skills.join(' ')} ${meta.tools.join(' ')} ${meta.discoveryCategories.join(' ')} ${raw.location} ${meta.city}`;
        const searchScore = q ? scoreSmartSearch(searchHaystack, q) : 1;
        return { raw, fl: localized, meta, presence, searchScore };
      })
      .filter(({ raw, fl, meta, presence, searchScore }) => {
        if (mode === 'saved' && !savedIds.includes(raw.id)) return false;

        if (selectedCategory !== 'All') {
          const catObj = DISCOVERY_CATEGORIES.find((c) => c.id === selectedCategory);
          const matchesDiscovery = meta.discoveryCategories.includes(selectedCategory);
          const matchesCore = catObj ? raw.category === catObj.coreCategory : raw.category === selectedCategory;
          if (!matchesDiscovery && !matchesCore) return false;
        }

        if (availabilityType === 'full-time' && meta.availabilityType === 'freelance') return false;
        if (availabilityType === 'freelance' && meta.availabilityType === 'full-time') return false;
        if (onlineOnly && !presence.isOnline) return false;
        if (proOnly && !meta.isPro) return false;
        if (respondsQuicklyOnly && !meta.respondsQuickly) return false;
        if (escrowReadyOnly && !meta.escrowReady) return false;
        if (highSuccessOnly && (raw.jobSuccess ?? 98) < 95) return false;
        if (minVal !== null && !Number.isNaN(minVal) && raw.hourlyRate < minVal) return false;
        if (maxVal !== null && !Number.isNaN(maxVal) && raw.hourlyRate > maxVal) return false;
        if (selectedCountry !== 'All' && meta.country.toLowerCase() !== selectedCountry.toLowerCase()) {
          return false;
        }
        if (cityQ && !`${meta.city} ${raw.location} ${fl.location}`.toLowerCase().includes(cityQ)) {
          return false;
        }
        if (selectedTool) {
          const allTools = [...meta.tools, ...raw.skills].map((s) => s.toLowerCase());
          if (!allTools.some((tItem) => tItem.includes(selectedTool.toLowerCase()))) return false;
        }
        if (selectedColor && !meta.colorHexes.includes(selectedColor)) {
          return false;
        }
        if (selectedExp !== 'all' && raw.experienceLevel !== selectedExp) return false;

        if (!q) return true;
        return searchScore > 0;
      });

    return mapped.sort((a, b) => {
      if (sortBy === 'online-first') {
        return Number(b.presence.isOnline) - Number(a.presence.isOnline) || a.presence.offlineMinutesAgo - b.presence.offlineMinutesAgo;
      }
      if (sortBy === 'top-rated') return (b.raw.jobSuccess ?? 98) - (a.raw.jobSuccess ?? 98);
      if (sortBy === 'lowest-price') return a.raw.hourlyRate - b.raw.hourlyRate;
      if (sortBy === 'highest-price') return b.raw.hourlyRate - a.raw.hourlyRate;
      if (sortBy === 'fastest-response') {
        return Number(b.meta.respondsQuickly) - Number(a.meta.respondsQuickly) || Number(b.presence.isOnline) - Number(a.presence.isOnline);
      }
      // Recommended: search relevance first when query active, then online + PRO + jobSuccess
      if (q && b.searchScore !== a.searchScore) {
        return b.searchScore - a.searchScore;
      }
      return (
        Number(b.meta.isPro) - Number(a.meta.isPro) ||
        Number(b.presence.isOnline) - Number(a.presence.isOnline) ||
        (b.raw.jobSuccess ?? 98) - (a.raw.jobSuccess ?? 98)
      );
    });
  }, [
    allFreelancers,
    localizeFreelancer,
    user?.uid,
    presenceTick,
    mode,
    savedIds,
    selectedCategory,
    availabilityType,
    onlineOnly,
    proOnly,
    respondsQuicklyOnly,
    escrowReadyOnly,
    highSuccessOnly,
    minPrice,
    maxPrice,
    selectedCountry,
    cityQuery,
    selectedTool,
    selectedColor,
    selectedExp,
    searchQuery,
    sortBy,
  ]);

  // Filtered Creative Services
  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minVal = minPrice.trim() ? Number(minPrice) : null;
    const maxVal = maxPrice.trim() ? Number(maxPrice) : null;
    const cityQ = cityQuery.trim().toLowerCase();

    const list = DISCOVERY_SERVICES.filter((srv) => {
      const creatorPresence = getFreelancerPresence(
        {
          id: srv.creator.freelancerId,
          ownerId: srv.creator.freelancerId,
          displayName: srv.creator.name,
          title: srv.titleEn,
          location: srv.creator.location,
          avatarUrl: srv.creator.avatarUrl,
        },
        user?.uid,
        presenceTick
      );

      if (selectedCategory !== 'All' && srv.category !== selectedCategory) {
        const catObj = DISCOVERY_CATEGORIES.find((c) => c.id === selectedCategory);
        if (!catObj || srv.category !== catObj.coreCategory) return false;
      }
      if (onlineOnly && !creatorPresence.isOnline) return false;
      if (proOnly && !srv.creator.isPro) return false;
      if (respondsQuicklyOnly && !srv.respondsQuickly) return false;
      if (escrowReadyOnly && !srv.escrowReady) return false;
      if (minVal !== null && !Number.isNaN(minVal) && srv.fromPriceBdt < minVal) return false;
      if (maxVal !== null && !Number.isNaN(maxVal) && srv.fromPriceBdt > maxVal) return false;
      if (selectedCountry !== 'All' && srv.creator.country.toLowerCase() !== selectedCountry.toLowerCase()) {
        return false;
      }
      if (cityQ && !`${srv.creator.city} ${srv.creator.location}`.toLowerCase().includes(cityQ)) {
        return false;
      }
      if (selectedTool && !srv.tools.some((tool) => tool.toLowerCase().includes(selectedTool.toLowerCase()))) {
        return false;
      }
      if (selectedColor && srv.colorHex !== selectedColor) return false;
      if (selectedExp !== 'all' && srv.experienceLevel !== selectedExp) return false;
      if (deliveryFilter !== 'all' && srv.deliveryKey !== deliveryFilter) return false;
      if (!q) return true;
      const hay = `${srv.titleBn} ${srv.titleEn} ${srv.descriptionBn} ${srv.descriptionEn} ${srv.category} ${srv.tools.join(' ')} ${srv.creator.name} ${srv.creator.location}`;
      return scoreSmartSearch(hay, q) > 0;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'lowest-price') return a.fromPriceBdt - b.fromPriceBdt;
      if (sortBy === 'highest-price') return b.fromPriceBdt - a.fromPriceBdt;
      if (sortBy === 'top-rated') return b.creator.completedProjects - a.creator.completedProjects;
      if (sortBy === 'fastest-response') return Number(b.respondsQuickly) - Number(a.respondsQuickly);
      if (q) {
        const sa = scoreSmartSearch(`${a.titleBn} ${a.titleEn} ${a.category} ${a.tools.join(' ')}`, q);
        const sb = scoreSmartSearch(`${b.titleBn} ${b.titleEn} ${b.category} ${b.tools.join(' ')}`, q);
        if (sb !== sa) return sb - sa;
      }
      return Number(b.creator.isPro) - Number(a.creator.isPro) || b.creator.completedProjects - a.creator.completedProjects;
    });
  }, [
    searchQuery,
    minPrice,
    maxPrice,
    cityQuery,
    selectedCategory,
    onlineOnly,
    proOnly,
    respondsQuicklyOnly,
    escrowReadyOnly,
    selectedCountry,
    selectedTool,
    selectedColor,
    selectedExp,
    deliveryFilter,
    sortBy,
    user?.uid,
    presenceTick,
  ]);

  // Filtered Projects / Portfolios
  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cityQ = cityQuery.trim().toLowerCase();

    const list = DISCOVERY_PROJECTS.filter((prj) => {
      if (selectedCategory !== 'All' && prj.category !== selectedCategory) {
        const catObj = DISCOVERY_CATEGORIES.find((c) => c.id === selectedCategory);
        if (!catObj || prj.category !== catObj.coreCategory) return false;
      }
      if (availabilityType === 'full-time' && prj.availabilityType === 'freelance') return false;
      if (availabilityType === 'freelance' && prj.availabilityType === 'full-time') return false;
      if (proOnly && !prj.isPro) return false;
      if (selectedCountry !== 'All' && prj.country.toLowerCase() !== selectedCountry.toLowerCase()) {
        return false;
      }
      if (cityQ && !`${prj.city} ${prj.country}`.toLowerCase().includes(cityQ)) return false;
      if (selectedTool && !prj.tools.some((tool) => tool.toLowerCase().includes(selectedTool.toLowerCase()))) {
        return false;
      }
      if (selectedColor && prj.colorHex !== selectedColor) return false;
      if (!q) return true;
      const hay = `${prj.titleBn} ${prj.titleEn} ${prj.summaryBn} ${prj.summaryEn} ${prj.ownerName} ${prj.category} ${prj.tools.join(' ')} ${prj.city}`;
      return scoreSmartSearch(hay, q) > 0;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'top-rated') return b.likes - a.likes;
      if (q) {
        const sa = scoreSmartSearch(`${a.titleBn} ${a.titleEn} ${a.category} ${a.tools.join(' ')}`, q);
        const sb = scoreSmartSearch(`${b.titleBn} ${b.titleEn} ${b.category} ${b.tools.join(' ')}`, q);
        if (sb !== sa) return sb - sa;
      }
      return b.views - a.views;
    });
  }, [
    searchQuery,
    cityQuery,
    selectedCategory,
    availabilityType,
    proOnly,
    selectedCountry,
    selectedTool,
    selectedColor,
    sortBy,
  ]);

  const filteredToolsList = useMemo(() => {
    const tq = toolSearch.trim().toLowerCase();
    if (!tq) return POPULAR_TOOLS;
    return POPULAR_TOOLS.filter((item) => item.toLowerCase().includes(tq));
  }, [toolSearch]);

  const activeColorSwatch = useMemo(
    () => COLOR_SWATCH_GRID.find((c) => c.hex === selectedColor) || null,
    [selectedColor]
  );

  const openFreelancerInquiry = (fl: FreelancerProfile, defaultTitle?: string) => {
    if (!user) {
      onNavigate('login');
      return;
    }
    setInviteTarget({
      freelancerId: fl.id,
      ownerId: fl.ownerId,
      isCatalog: fl.isCatalog,
      displayName: fl.displayName,
      specialty: fl.specialty,
      defaultJobTitle: defaultTitle,
    });
    setInviteJobTitle(defaultTitle || myClientJobs[0]?.title || `${fl.specialty} Project`);
    setInviteMessage(
      t(
        `প্রিয় ${fl.displayName.split(' ')[0]}, DownWorksUp-এ আপনার পোর্টফোলিও দেখে আমাদের প্রজেক্ট নিয়ে আলোচনা করতে আগ্রহী।`,
        `Hi ${fl.displayName.split(' ')[0]}, I saw your portfolio on DownWorksUp and would love to discuss a project with you.`
      )
    );
  };

  const openServiceInquiry = (srv: CreativeServicePackage) => {
    const matched = allFreelancers.find((f) => f.id === srv.creator.freelancerId);
    const title = t(srv.titleBn, srv.titleEn);
    if (!user) {
      onNavigate('login');
      return;
    }
    setInviteTarget({
      freelancerId: srv.creator.freelancerId,
      ownerId: matched?.ownerId || srv.creator.freelancerId,
      isCatalog: matched?.isCatalog ?? true,
      displayName: srv.creator.name,
      specialty: srv.category,
      defaultJobTitle: title,
    });
    setInviteJobTitle(`${title} (${formatTaka(srv.fromPriceBdt)})`);
    setInviteMessage(
      t(
        `প্রিয় ${srv.creator.name.split(' ')[0]}, আপনার "${srv.titleBn}" (${formatTaka(srv.fromPriceBdt)} থেকে) সার্ভিস প্যাকেজটি নিয়ে কথা বলতে চাই।`,
        `Hi ${srv.creator.name.split(' ')[0]}, I am interested in booking your "${srv.titleEn}" service (starting from ${formatTaka(srv.fromPriceBdt)}).`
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

  const handleNewJobClick = () => {
    if (user && activeRole === 'client') {
      onNavigate('client-dashboard');
    } else if (!user) {
      onNavigate('signup');
    } else {
      onNavigate('find-work');
    }
  };

  const scrollCategoryStrip = (direction: 'left' | 'right') => {
    const el = categoryStripRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === 'right' ? 320 : -320, behavior: 'smooth' });
  };

  const scrollWorkStrip = (flId: string, direction: 'left' | 'right') => {
    const el = workStripRefs.current[flId];
    if (!el) return;
    el.scrollBy({ left: direction === 'right' ? 340 : -340, behavior: 'smooth' });
  };

  const sidebarCategoriesToShow = showAllCategories
    ? DISCOVERY_CATEGORIES
    : DISCOVERY_CATEGORIES.filter((c) => c.isPopular);

  // Reusable Sidebar Filter Content (Desktop Sticky Rail + Mobile Slide-Over Drawer)
  const renderFilterSidebarContent = () => (
    <div className="space-y-4">
      {/* Top Primary CTA Button (+ New Job) */}
      <button
        type="button"
        onClick={handleNewJobClick}
        className="w-full py-2.5 px-4 rounded-full bg-gradient-to-r from-[#00503A] via-[#006A4E] to-[#004432] hover:from-[#006A4E] hover:to-[#003628] border border-[#C69C4B]/55 text-white text-sm font-semibold shadow-[0_8px_18px_-8px_rgba(0,44,32,0.55)] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
      >
        <span className="w-5 h-5 rounded-full bg-white/18 flex items-center justify-center">
          <Plus className="w-3.5 h-3.5 text-[#E5C784] stroke-[2.5]" />
        </span>
        <span>{t('নতুন কাজ পোস্ট করুন', 'New Job')}</span>
      </button>

      {/* Main Sidebar Filter Card */}
      <div className="bg-[#FFFDF9] dark:bg-[#0D211A] border border-[#DFD9C5] dark:border-[#1E3B30] rounded-2xl overflow-hidden divide-y divide-[#EAE4D3] dark:divide-[#1A342A]">
        {/* Availability / Mode Toggle Section (Image 1 & 2) */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0A0C0B] dark:text-[#F0F6F2]">
              {t('অ্যাভেইলেবিলিটি ও ধরন', 'Availability')}
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[11px] font-semibold text-[#D92338] dark:text-[#FF7A89] hover:underline cursor-pointer"
              >
                {t('সব রিসেট', 'Reset all')}
              </button>
            )}
          </div>

          {/* Stacked Freelancers / Services Switch Pills */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setMode('freelancers')}
              className={`w-full py-2 px-3 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                mode === 'freelancers'
                  ? 'border-[#006A4E] dark:border-[#5CE6A0] bg-[#E8F4EF] dark:bg-[#133327] text-[#004432] dark:text-[#7CF0B5]'
                  : 'border-[#DCD6C4] dark:border-[#244337] bg-transparent text-[#262B28] dark:text-[#C5DFD4] hover:bg-[#F3EFE2] dark:hover:bg-[#17352A]'
              }`}
            >
              {t('ফ্রিল্যান্সার (Freelancers)', 'Freelancers')}
            </button>
            <button
              type="button"
              onClick={() => setMode('services')}
              className={`w-full py-2 px-3 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                mode === 'services'
                  ? 'border-[#006A4E] dark:border-[#5CE6A0] bg-[#E8F4EF] dark:bg-[#133327] text-[#004432] dark:text-[#7CF0B5]'
                  : 'border-[#DCD6C4] dark:border-[#244337] bg-transparent text-[#262B28] dark:text-[#C5DFD4] hover:bg-[#F3EFE2] dark:hover:bg-[#17352A]'
              }`}
            >
              {t('ক্রিয়েটিভ সার্ভিস (Services)', 'Services')}
            </button>
          </div>

          {/* Online Now Quick Toggle */}
          <label className="flex items-center justify-between gap-2 pt-2 cursor-pointer select-none">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-[#1E2421] dark:text-[#D6E8E0]">
              <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
              {t('শুধুমাত্র এখন অনলাইন', 'Online Now Only')}
            </span>
            <input
              type="checkbox"
              checked={onlineOnly}
              onChange={(e) => setOnlineOnly(e.target.checked)}
              className="accent-[#006A4E] w-4 h-4 cursor-pointer"
            />
          </label>
        </div>

        {/* Categories / Creative Fields Accordion */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => setOpenCategories((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-[#0A0C0B] dark:text-[#F0F6F2] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#C69C4B]" />
              {t('ক্যাটাগরি / ক্রিয়েটিভ ফিল্ডস', 'Creative Fields')}
            </span>
            {openCategories ? (
              <ChevronUp className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            )}
          </button>

          {openCategories && (
            <div className="mt-3 space-y-2">
              <label className="flex items-center gap-2.5 text-xs text-[#141816] dark:text-[#E2EFE9] cursor-pointer">
                <input
                  type="radio"
                  name="discoveryCategory"
                  checked={selectedCategory === 'All'}
                  onChange={() => setSelectedCategory('All')}
                  className="accent-[#006A4E] cursor-pointer"
                />
                <span className={selectedCategory === 'All' ? 'font-bold text-[#00503A] dark:text-[#6EE7B7]' : ''}>
                  {t('সকল ক্যাটাগরি', 'All')}
                </span>
              </label>

              <p className="text-[10px] font-bold tracking-wider text-[#6B726E] dark:text-[#84AA9C] pt-1">
                {t('জনপ্রিয় ক্যাটাগরি', 'POPULAR')}
              </p>

              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {sidebarCategoriesToShow.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex items-center gap-2.5 text-xs text-[#1E2421] dark:text-[#D6E8E0] hover:text-[#004432] dark:hover:text-white cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="discoveryCategory"
                      checked={selectedCategory === cat.id}
                      onChange={() => setSelectedCategory(cat.id)}
                      className="accent-[#006A4E] cursor-pointer"
                    />
                    <span
                      className={
                        selectedCategory === cat.id
                          ? 'font-semibold text-[#00503A] dark:text-[#6EE7B7]'
                          : ''
                      }
                    >
                      {t(cat.labelBn, cat.labelEn)}
                    </span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAllCategories((v) => !v)}
                className="text-xs font-semibold text-[#006A4E] dark:text-[#6EE7B7] hover:underline pt-1 cursor-pointer"
              >
                {showAllCategories
                  ? t('কম দেখুন', 'Show Fewer Categories')
                  : t('সব ক্যাটাগরি দেখুন', 'View All Categories')}
              </button>
            </div>
          )}
        </div>

        {/* Availability Type Radio Accordion (Image 7) */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => setOpenAvailability((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-[#0A0C0B] dark:text-[#F0F6F2] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5 text-[#006A4E] dark:text-[#6EE7B7]" />
              {t('কাজের ধরন', 'Work Type')}
            </span>
            {openAvailability ? (
              <ChevronUp className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            )}
          </button>

          {openAvailability && (
            <div className="mt-3 space-y-2">
              {(
                [
                  { key: 'all', bn: 'সব ধরন', en: 'All' },
                  { key: 'full-time', bn: 'ফুল-টাইম (৩০+ ঘণ্টা/সপ্তাহ)', en: 'Full-Time' },
                  { key: 'freelance', bn: 'ফ্রিল্যান্স / প্রজেক্ট ভিত্তিক', en: 'Freelance / Project' },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-center gap-2.5 text-xs text-[#1E2421] dark:text-[#D6E8E0] cursor-pointer"
                >
                  <input
                    type="radio"
                    name="availabilityType"
                    checked={availabilityType === opt.key}
                    onChange={() => setAvailabilityType(opt.key)}
                    className="accent-[#006A4E] cursor-pointer"
                  />
                  <span
                    className={
                      availabilityType === opt.key
                        ? 'font-semibold text-[#00503A] dark:text-[#6EE7B7]'
                        : ''
                    }
                  >
                    {t(opt.bn, opt.en)}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Creator Info & Verification Accordion (Image 2) */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => setOpenCreatorInfo((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-[#0A0C0B] dark:text-[#F0F6F2] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 text-[#006A4E] dark:text-[#6EE7B7]" />
              {t('ক্রিয়েটর ও ভেরিফিকেশন', 'Creator Info')}
            </span>
            {openCreatorInfo ? (
              <ChevronUp className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            )}
          </button>

          {openCreatorInfo && (
            <div className="mt-3 space-y-2.5">
              <label className="flex items-center gap-2.5 text-xs text-[#1E2421] dark:text-[#D6E8E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={proOnly}
                  onChange={(e) => setProOnly(e.target.checked)}
                  className="accent-[#006A4E] cursor-pointer"
                />
                <span>{t('ভেরিফায়েড PRO ফ্রিল্যান্সার', 'Verified PRO Talent')}</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-[#1E2421] dark:text-[#D6E8E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={respondsQuicklyOnly}
                  onChange={(e) => setRespondsQuicklyOnly(e.target.checked)}
                  className="accent-[#006A4E] cursor-pointer"
                />
                <span>{t('দ্রুত রিপ্লাই দেন', 'Responds Quickly')}</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-[#1E2421] dark:text-[#D6E8E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={escrowReadyOnly}
                  onChange={(e) => setEscrowReadyOnly(e.target.checked)}
                  className="accent-[#006A4E] cursor-pointer"
                />
                <span>{t('DownWorksUp এসক্রো / বিকাশ পে', 'Pay via DownWorksUp Escrow')}</span>
              </label>
              <label className="flex items-center gap-2.5 text-xs text-[#1E2421] dark:text-[#D6E8E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={highSuccessOnly}
                  onChange={(e) => setHighSuccessOnly(e.target.checked)}
                  className="accent-[#006A4E] cursor-pointer"
                />
                <span>{t('৯৫%+ জব সাকসেস রেট', '95%+ Job Success')}</span>
              </label>
            </div>
          )}
        </div>

        {/* Price / Rate (BDT) Accordion (Image 2) */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => setOpenPrice((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-[#0A0C0B] dark:text-[#F0F6F2] cursor-pointer"
          >
            <span>{t('বাজেট / রেট (৳ টাকা)', 'Price / Rate (৳ BDT)')}</span>
            {openPrice ? (
              <ChevronUp className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            )}
          </button>

          {openPrice && (
            <div className="mt-3 space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-semibold text-[#555D58] dark:text-[#9FC7B8] mb-1">
                    {t('সর্বনিম্ন (৳১০০+)', 'Min (৳100+)')}
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#555D58] dark:text-[#9FC7B8]">
                      ৳
                    </span>
                    <input
                      type="number"
                      min={SCHEMA_LIMITS.RATE_MIN}
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      placeholder={t('১০০', '100')}
                      className="w-full pl-6 pr-2 py-1.5 text-xs font-mono tabular-nums bg-[#FFFFFF] dark:bg-[#091812] text-[#0A0C0B] dark:text-white border border-[#D8DFDA] dark:border-[#244337] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-[#555D58] dark:text-[#9FC7B8] mb-1">
                    {t('সর্বোচ্চ (৳)', 'Maximum')}
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#555D58] dark:text-[#9FC7B8]">
                      ৳
                    </span>
                    <input
                      type="number"
                      min={SCHEMA_LIMITS.RATE_MIN}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder={t('যেকোনো', 'Any')}
                      className="w-full pl-6 pr-2 py-1.5 text-xs font-mono tabular-nums bg-[#FFFFFF] dark:bg-[#091812] text-[#0A0C0B] dark:text-white border border-[#D8DFDA] dark:border-[#244337] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-[#006A4E] dark:text-[#6EE7B7] font-medium">
                {t('ন্যূনতম ঘণ্টাভিত্তিক রেট ৳১০০/ঘণ্টা · ফিক্সড ৳৫০০+', 'Min hourly rate ৳100/hr · Fixed from ৳500')}
              </p>
            </div>
          )}
        </div>

        {/* Location Accordion (Image 8 & 9) */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => setOpenLocation((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-[#0A0C0B] dark:text-[#F0F6F2] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#D92338]" />
              {t('অবস্থান (Location)', 'Location')}
            </span>
            {openLocation ? (
              <ChevronUp className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            )}
          </button>

          {openLocation && (
            <div className="mt-3 space-y-2.5">
              <div>
                <label className="block text-[10px] font-semibold text-[#555D58] dark:text-[#9FC7B8] mb-1">
                  {t('দেশ / অঞ্চল', 'Country/Region')}
                </label>
                <select
                  value={selectedCountry}
                  onChange={(e) => setSelectedCountry(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#FFFFFF] dark:bg-[#091812] text-[#0A0C0B] dark:text-white border border-[#D8DFDA] dark:border-[#244337] rounded-lg focus:outline-none focus:border-[#006A4E]"
                >
                  <option value="All">{t('সকল দেশ', 'All Countries')}</option>
                  <option value="Bangladesh">{t('বাংলাদেশ', 'Bangladesh')}</option>
                  <option value="United Kingdom">{t('যুক্তরাজ্য', 'United Kingdom')}</option>
                  <option value="Remote">{t('গ্লোবাল / রিমোট', 'Global / Remote')}</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-[#555D58] dark:text-[#9FC7B8] mb-1">
                  {t('শহর (যেমন: ঢাকা, চট্টগ্রাম, সিলেট)', 'City')}
                </label>
                <input
                  type="text"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={t('শহরের নাম লিখুন...', 'Enter a city...')}
                  className="w-full px-2.5 py-2 text-xs bg-[#FFFFFF] dark:bg-[#091812] text-[#0A0C0B] dark:text-white border border-[#D8DFDA] dark:border-[#244337] rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Tools Accordion (Image 10) */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => setOpenTools((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-[#0A0C0B] dark:text-[#F0F6F2] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Wrench className="w-3.5 h-3.5 text-[#C69C4B]" />
              {t('টুলস ও দক্ষতা (Tools)', 'Tools')}
            </span>
            {openTools ? (
              <ChevronUp className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            )}
          </button>

          {openTools && (
            <div className="mt-3 space-y-2.5">
              <div>
                <label className="block text-[10px] font-bold tracking-wider text-[#6B726E] dark:text-[#84AA9C] mb-1">
                  {t('টুল খুঁজুন', 'SEARCH TOOLS')}
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#5B6560] dark:text-[#84AA9C] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={toolSearch}
                    onChange={(e) => setToolSearch(e.target.value)}
                    placeholder={t('টুল খুঁজুন...', 'Search Tools')}
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#FFFFFF] dark:bg-[#091812] text-[#0A0C0B] dark:text-white border border-[#D8DFDA] dark:border-[#244337] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
              </div>

              <p className="text-[10px] font-bold tracking-wider text-[#6B726E] dark:text-[#84AA9C]">
                {t('জনপ্রিয় টুলস', 'POPULAR TOOLS')}
              </p>

              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                {filteredToolsList.map((tool) => {
                  const active = selectedTool === tool;
                  return (
                    <button
                      key={tool}
                      type="button"
                      onClick={() => setSelectedTool(active ? '' : tool)}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#004432] text-white font-semibold'
                          : 'text-[#1E2421] dark:text-[#D6E8E0] hover:bg-[#EFECE0] dark:hover:bg-[#17352A]'
                      }`}
                    >
                      <span className="truncate">{tool}</span>
                      {active && <Check className="w-3.5 h-3.5 text-[#E5C784] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Color Swatch Picker Accordion (Image 11) */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => setOpenColor((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-[#0A0C0B] dark:text-[#F0F6F2] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <span
                className="w-4 h-4 rounded-full border border-black/15 dark:border-white/25 shrink-0"
                style={{
                  background: selectedColor
                    ? selectedColor
                    : 'conic-gradient(#D92338, #C69C4B, #006A4E, #2563EB, #9333EA, #D92338)',
                }}
              />
              {t('রঙ অনুযায়ী ফিল্টার (Color)', 'Color')}
            </span>
            {openColor ? (
              <ChevronUp className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            )}
          </button>

          {openColor && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-11 gap-1.5">
                {COLOR_SWATCH_GRID.map((swatch) => {
                  const isActive = selectedColor === swatch.hex;
                  const light = isLightHex(swatch.hex);
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={`${t(swatch.nameBn, swatch.nameEn)} ${swatch.hex}`}
                      aria-label={`${swatch.nameEn} ${swatch.hex}`}
                      onClick={() => setSelectedColor(isActive ? '' : swatch.hex)}
                      style={{ backgroundColor: swatch.hex }}
                      className={`w-5 h-5 rounded-full flex items-center justify-center border transition-transform hover:scale-110 cursor-pointer ${
                        isActive
                          ? 'ring-2 ring-offset-1 ring-[#006A4E] dark:ring-[#E5C784] border-black/30'
                          : 'border-black/15 dark:border-white/20'
                      }`}
                    >
                      {isActive && (
                        <Check
                          className={`w-3 h-3 stroke-[3] ${light ? 'text-[#0A0C0B]' : 'text-white'}`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {activeColorSwatch && (
                <button
                  type="button"
                  onClick={() => setSelectedColor('')}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#D8DFDA] dark:border-[#244337] bg-[#F7F5EE] dark:bg-[#132C23] text-xs font-medium text-[#0A0C0B] dark:text-[#F0F6F2] hover:bg-[#EAE6D7] dark:hover:bg-[#17352A] cursor-pointer"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                    style={{ backgroundColor: activeColorSwatch.hex }}
                  />
                  <span>
                    {t(activeColorSwatch.nameBn, activeColorSwatch.nameEn)}{' '}
                    <span className="font-mono text-[11px]">{activeColorSwatch.hex}</span>
                  </span>
                  <X className="w-3.5 h-3.5 text-[#555D58] dark:text-[#9FC7B8]" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Extra Filters Accordion (Experience Level + Delivery Time) */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => setOpenExtra((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-[#0A0C0B] dark:text-[#F0F6F2] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#006A4E] dark:text-[#6EE7B7]" />
              {t('অভিজ্ঞতা ও ডেলিভারি সময়', 'Experience & Delivery')}
            </span>
            {openExtra ? (
              <ChevronUp className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8]" />
            )}
          </button>

          {openExtra && (
            <div className="mt-3 space-y-3">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-[#6B726E] dark:text-[#84AA9C] mb-1.5">
                  {t('অভিজ্ঞতার স্তর', 'EXPERIENCE LEVEL')}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { key: 'all', bn: 'সব', en: 'All' },
                      { key: 'entry', bn: 'এন্ট্রি', en: 'Entry' },
                      { key: 'intermediate', bn: 'ইন্টারমিডিয়েট', en: 'Mid-Level' },
                      { key: 'expert', bn: 'এক্সপার্ট', en: 'Expert' },
                    ] as const
                  ).map((lvl) => (
                    <button
                      key={lvl.key}
                      type="button"
                      onClick={() => setSelectedExp(lvl.key)}
                      className={`py-1.5 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        selectedExp === lvl.key
                          ? 'bg-[#004432] text-white border-[#004432]'
                          : 'bg-transparent text-[#1E2421] dark:text-[#D6E8E0] border-[#D8DFDA] dark:border-[#244337] hover:bg-[#EFECE0] dark:hover:bg-[#17352A]'
                      }`}
                    >
                      {t(lvl.bn, lvl.en)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-wider text-[#6B726E] dark:text-[#84AA9C] mb-1.5">
                  {t('ডেলিভারি সময় (সার্ভিস)', 'DELIVERY TIME')}
                </p>
                <select
                  value={deliveryFilter}
                  onChange={(e) => setDeliveryFilter(e.target.value as DeliveryFilterKey)}
                  className="w-full px-2.5 py-2 text-xs bg-[#FFFFFF] dark:bg-[#091812] text-[#0A0C0B] dark:text-white border border-[#D8DFDA] dark:border-[#244337] rounded-lg focus:outline-none focus:border-[#006A4E]"
                >
                  <option value="all">{t('যেকোনো সময়', 'Any delivery time')}</option>
                  <option value="lt_week">{t('১ সপ্তাহের কম', 'Less than a week')}</option>
                  <option value="1_2_weeks">{t('১-২ সপ্তাহের মধ্যে', 'Within 1-2 weeks')}</option>
                  <option value="within_month">{t('১ মাসের মধ্যে', 'Within 1 month')}</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-[#F8F6EF] dark:bg-[#07130F] min-h-[calc(100vh-5.75rem)] text-[#0A0C0B] dark:text-[#F0F6F2] pb-12">
      {/* FULL-WIDTH BEHANCE-STYLE TOP DISCOVERY TOOLBAR (Images 4 & 5) */}
      <div className="sticky top-[84px] sm:top-[92px] z-30 bg-[#FFFDF9]/95 dark:bg-[#0A1B15]/95 backdrop-blur-md border-b border-[#E2DCC8] dark:border-[#1B352B]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 py-3 flex flex-wrap lg:flex-nowrap items-center gap-2.5 sm:gap-3">
          {/* Left: Collapsible Filter Pill Button (|<- Filter) */}
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileFiltersOpen(true);
              } else {
                setSidebarOpen((v) => !v);
              }
            }}
            className={`inline-flex items-center gap-2 px-4 h-11 rounded-full border text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeFilterCount > 0
                ? 'bg-[#004432] text-white border-[#C69C4B]/70 shadow-xs'
                : 'bg-[#F4F1E6] dark:bg-[#11261E] text-[#0A0C0B] dark:text-[#F0F6F2] border-[#DCD5C0] dark:border-[#244337] hover:bg-[#EAE5D5] dark:hover:bg-[#17352A]'
            }`}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="w-4 h-4 shrink-0" />
            ) : (
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
            )}
            <span>{t('ফিল্টার', 'Filter')}</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#D92338] text-white font-mono text-[11px] font-bold tabular-nums">
                {toLocalDigits(activeFilterCount, lang)}
              </span>
            )}
          </button>

          {/* Center: Wide Rounded Search Bar Pill + Inline Mode Tabs (Image 4 & 5) */}
          <div className="flex-1 min-w-[240px] flex items-center h-11 rounded-full bg-[#F4F1E6] dark:bg-[#10241C] border border-[#DCD5C0] dark:border-[#244337] focus-within:border-[#006A4E] dark:focus-within:border-[#C69C4B] focus-within:bg-[#FFFFFF] dark:focus-within:bg-[#132C23] pl-4 pr-1.5 gap-2 transition-colors overflow-hidden">
            <Search className="w-4 h-4 text-[#4A524D] dark:text-[#9FC7B8] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(
                'ফ্রিল্যান্সার, সার্ভিস, প্রজেক্ট বা দক্ষতা খুঁজুন...',
                'Search Freelancers, Services, Projects...'
              )}
              className="flex-1 min-w-0 bg-transparent text-sm text-[#0A0C0B] dark:text-white placeholder:text-[#5B6560] dark:placeholder:text-[#84AA9C] focus:outline-none truncate"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="p-1 text-[#5B6560] hover:text-[#0A0C0B] dark:text-[#9FC7B8] dark:hover:text-white shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Inline Segmented Tabs inside Search Pill (Image 4 & 5) */}
            <div className="hidden md:flex items-center gap-0.5 pl-1 shrink-0">
              {(
                [
                  { id: 'freelancers', bn: 'ফ্রিল্যান্সার', en: 'Freelancers' },
                  { id: 'services', bn: 'সার্ভিস', en: 'Services' },
                  { id: 'projects', bn: 'প্রজেক্ট', en: 'Projects' },
                  { id: 'saved', bn: 'সেভড', en: 'Saved' },
                ] as const
              ).map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMode(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] dark:bg-[#004432] text-[#003124] dark:text-white border border-[#D8DFDA] dark:border-[#C69C4B]/60 shadow-xs'
                        : 'text-[#4A524D] dark:text-[#A9C7BC] hover:text-[#0A0C0B] dark:hover:text-white'
                    }`}
                  >
                    {t(tab.bn, tab.en)}
                    {tab.id === 'saved' && savedIds.length > 0 && (
                      <span className="ml-1 font-mono text-[10px] text-[#D92338] dark:text-[#E5C784] tabular-nums">
                        ({toLocalDigits(savedIds.length, lang)})
                      </span>
                    )}
                  </button>
                );
              })}

              <span aria-hidden="true" className="h-5 w-px bg-[#DCD5C0] dark:bg-[#244337] mx-1.5" />

              {/* Quick Color Filter / Reset Trigger Icon (matching cloud/icon right side of Image 4 & 5) */}
              <button
                type="button"
                onClick={() => {
                  if (activeFilterCount > 0) {
                    resetAllFilters();
                  } else {
                    setSidebarOpen(true);
                    setOpenColor(true);
                  }
                }}
                title={
                  activeFilterCount > 0
                    ? t('সব ফিল্টার রিসেট করুন', 'Reset all filters')
                    : t('রঙ দিয়ে প্রজেক্ট খুঁজুন', 'Filter by color palette')
                }
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#4A524D] dark:text-[#A9C7BC] hover:bg-[#E7E3D4] dark:hover:bg-[#17352A] hover:text-[#004432] dark:hover:text-[#E5C784] transition-colors cursor-pointer"
              >
                {activeFilterCount > 0 ? (
                  <RotateCcw className="w-4 h-4" />
                ) : (
                  <Palette className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Right: Pro-Level Custom Royal Emerald & Gold Sort Dropdown */}
          <div ref={sortMenuRef} className="relative shrink-0">
            <button
              type="button"
              id="discovery-sort-select"
              aria-haspopup="listbox"
              aria-expanded={sortMenuOpen}
              onClick={() => setSortMenuOpen((prev) => !prev)}
              className={`group inline-flex items-center h-11 rounded-full pl-3.5 pr-3 gap-2 border transition-all cursor-pointer shadow-xs ${
                sortMenuOpen
                  ? 'bg-[#003B2B] dark:bg-[#004432] border-[#C69C4B] text-white ring-2 ring-[#C69C4B]/30 shadow-md'
                  : 'bg-[#FFFFFF] dark:bg-[#11261E] border-[#D5CEB8] dark:border-[#264A3D] text-[#0A0C0B] dark:text-[#F0F6F2] hover:border-[#006A4E] dark:hover:border-[#C69C4B]'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  sortMenuOpen
                    ? 'bg-[#C69C4B]/25 text-[#F4E1AA]'
                    : 'bg-[#E6F4EE] dark:bg-[#0D3326] text-[#005A42] dark:text-[#6EE7B7]'
                }`}
              >
                <activeSortOption.Icon className="w-3.5 h-3.5" />
              </span>
              <span
                className={`text-[11px] font-medium hidden sm:inline ${
                  sortMenuOpen ? 'text-[#CBE4DA]' : 'text-[#5B6560] dark:text-[#9FC7B8]'
                }`}
              >
                {t('সাজান:', 'Sort:')}
              </span>
              <span className="text-xs sm:text-sm font-bold tracking-tight whitespace-nowrap">
                {t(activeSortOption.labelBn, activeSortOption.labelEn)}
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  sortMenuOpen
                    ? 'rotate-180 text-[#E5C784]'
                    : 'text-[#5B6560] dark:text-[#9FC7B8] group-hover:text-[#006A4E] dark:group-hover:text-[#E5C784]'
                }`}
              />
            </button>

            {sortMenuOpen && (
              <div
                role="listbox"
                aria-label={t('ফলাফল সাজান', 'Sort results')}
                className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[285px] sm:w-[305px] rounded-2xl bg-[#FFFDF9] dark:bg-[#0A1D16] border border-[#C69C4B]/65 dark:border-[#C69C4B]/45 shadow-[0_24px_48px_-12px_rgba(0,38,28,0.34)] overflow-hidden z-50"
              >
                {/* 3-color Bangladesh Emerald-Gold-Crimson Top Accent */}
                <div className="h-[3px] w-full bg-gradient-to-r from-[#006A4E] via-[#C69C4B] to-[#D92338]" />

                {/* Executive Header */}
                <div className="px-4 py-2.5 bg-gradient-to-r from-[#002D21] to-[#004432] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#E5C784]" />
                    <span className="text-[11px] font-bold tracking-wide uppercase text-[#F4EFE0]">
                      {t('ফলাফল সাজানোর ক্রম', 'Sort Discovery Results')}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-white/10 text-[#7CF0BE]">
                    PRO
                  </span>
                </div>

                {/* Options List */}
                <div className="p-1.5 space-y-0.5">
                  {sortOptions.map((opt) => {
                    const isSelected = sortBy === opt.id;
                    const OptionIcon = opt.Icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSortBy(opt.id);
                          setSortMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-[#004432] to-[#005A42] text-white shadow-sm ring-1 ring-[#C69C4B]/60'
                            : 'text-[#141816] dark:text-[#E5F2EC] hover:bg-[#EDF5F1] dark:hover:bg-[#122D23]'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                            isSelected
                              ? 'bg-white/12 border-[#E5C784]/50 text-[#F4D98C]'
                              : 'bg-[#F4F1E6] dark:bg-[#0F261D] border-[#DFD8C4] dark:border-[#1E3F33] text-[#005A42] dark:text-[#6EE7B7]'
                          }`}
                        >
                          <OptionIcon className="w-4 h-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs sm:text-[13px] font-bold leading-tight">
                            {t(opt.labelBn, opt.labelEn)}
                          </span>
                          <span
                            className={`block text-[10px] mt-0.5 leading-snug ${
                              isSelected
                                ? 'text-[#CBE8DC]'
                                : 'text-[#5B6560] dark:text-[#8FB5A6]'
                            }`}
                          >
                            {t(opt.hintBn, opt.hintEn)}
                          </span>
                        </span>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-[#C69C4B] text-[#00261C] flex items-center justify-center shrink-0 shadow-xs">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Mode Switcher Row (< md) */}
        <div className="md:hidden max-w-[1440px] mx-auto px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'freelancers', bn: 'ফ্রিল্যান্সার', en: 'Freelancers' },
              { id: 'services', bn: 'সার্ভিস', en: 'Services' },
              { id: 'projects', bn: 'প্রজেক্ট', en: 'Projects' },
              { id: 'saved', bn: 'সেভড', en: 'Saved' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                mode === tab.id
                  ? 'bg-[#004432] text-white'
                  : 'bg-[#F0EDE2] dark:bg-[#11261E] text-[#262B28] dark:text-[#C5DFD4]'
              }`}
            >
              {t(tab.bn, tab.en)}
              {tab.id === 'saved' && savedIds.length > 0 ? ` (${toLocalDigits(savedIds.length, lang)})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* MAIN TWO-COLUMN WORKSPACE (Sticky Left Filters + Right Results Canvas — ZERO FOOTER) */}
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 pt-5">
        <div className="flex items-start gap-6">
          {/* Desktop Left Collapsible Sidebar */}
          {sidebarOpen && (
            <aside className="hidden lg:block w-[272px] shrink-0 sticky top-[156px] max-h-[calc(100vh-170px)] overflow-y-auto pr-1">
              {renderFilterSidebarContent()}
            </aside>
          )}

          {/* Main Results Column */}
          <main className="min-w-0 flex-1 space-y-5">
            {/* Section Title Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0A0C0B] dark:text-white tracking-tight">
                  {mode === 'freelancers' && t('উপলব্ধ ফ্রিল্যান্সার', 'Available Freelancers')}
                  {mode === 'services' && t('ক্রিয়েটিভ সার্ভিস প্যাকেজ', 'Creative Services')}
                  {mode === 'projects' && t('প্রজেক্ট ও পোর্টফোলিও শোকেস', 'Projects & Portfolios')}
                  {mode === 'saved' && t('সেভ করা ফ্রিল্যান্সার', 'Saved Freelancers')}
                </h1>
                <p className="text-xs text-[#4A524D] dark:text-[#9FC7B8] mt-0.5 tabular-nums">
                  {mode === 'freelancers' &&
                    t(
                      `${toLocalDigits(enrichedFreelancers.length, lang)} জন দক্ষ ফ্রিল্যান্সার পাওয়া গেছে`,
                      `Showing ${enrichedFreelancers.length} available freelancer${enrichedFreelancers.length === 1 ? '' : 's'}`
                    )}
                  {mode === 'services' &&
                    t(
                      `${toLocalDigits(filteredServices.length, lang)}টি রেডি-টু-বুক সার্ভিস প্যাকেজ`,
                      `Showing ${filteredServices.length} ready-to-book creative service${filteredServices.length === 1 ? '' : 's'}`
                    )}
                  {mode === 'projects' &&
                    t(
                      `${toLocalDigits(filteredProjects.length, lang)}টি পোর্টফোলিও প্রজেক্ট`,
                      `Showing ${filteredProjects.length} curated portfolio project${filteredProjects.length === 1 ? '' : 's'}`
                    )}
                  {mode === 'saved' &&
                    t(
                      `${toLocalDigits(enrichedFreelancers.length, lang)} জন সেভ করা ফ্রিল্যান্সার`,
                      `${enrichedFreelancers.length} saved specialist${enrichedFreelancers.length === 1 ? '' : 's'}`
                    )}
                </p>
              </div>

              {/* Active Filter Quick Chips */}
              {activeFilterCount > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {onlineOnly && (
                    <button
                      type="button"
                      onClick={() => setOnlineOnly(false)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E3F5ED] dark:bg-[#0D3829] text-[#005A42] dark:text-[#6EE7B7] text-xs font-semibold cursor-pointer"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                      {t('এখন অনলাইন', 'Online Now')}
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {selectedTool && (
                    <button
                      type="button"
                      onClick={() => setSelectedTool('')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F0ECE0] dark:bg-[#17352A] text-[#0A0C0B] dark:text-[#E8F4EF] text-xs font-semibold cursor-pointer"
                    >
                      {selectedTool}
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  {activeColorSwatch && (
                    <button
                      type="button"
                      onClick={() => setSelectedColor('')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F0ECE0] dark:bg-[#17352A] text-[#0A0C0B] dark:text-[#E8F4EF] text-xs font-semibold cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/20"
                        style={{ backgroundColor: activeColorSwatch.hex }}
                      />
                      {t(activeColorSwatch.nameBn, activeColorSwatch.nameEn)}
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="text-xs font-semibold text-[#D92338] dark:text-[#FF7A89] hover:underline px-2 cursor-pointer"
                  >
                    {t('সব মুছুন', 'Clear all')}
                  </button>
                </div>
              )}
            </div>

            {/* HORIZONTAL CATEGORY IMAGE-BANNER PILLS STRIP (Images 1 & 2) */}
            <div className="relative flex items-center">
              <div
                ref={categoryStripRef}
                className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1 pr-10 scroll-smooth w-full"
              >
                {/* Solid Royal Emerald "All" Pill */}
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className={`h-11 px-6 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    selectedCategory === 'All'
                      ? 'bg-gradient-to-r from-[#004432] to-[#006A4E] text-white ring-2 ring-[#C69C4B] shadow-sm'
                      : 'bg-[#002D21] text-[#E5E0CE] hover:bg-[#003F2E]'
                  }`}
                >
                  {t('সকল (All)', 'All')}
                </button>

                {DISCOVERY_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(active ? 'All' : cat.id)}
                      className={`relative h-11 min-w-[138px] px-4 rounded-xl overflow-hidden flex items-center justify-center shrink-0 transition-all cursor-pointer group ${
                        active
                          ? 'ring-2 ring-[#C69C4B] shadow-md scale-[1.01]'
                          : 'ring-1 ring-[#D8DFDA]/50 dark:ring-[#244337] hover:ring-[#C69C4B]/70'
                      }`}
                    >
                      <img
                        src={cat.bannerImg}
                        alt=""
                        aria-hidden="true"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span
                        className={`absolute inset-0 transition-colors ${
                          active
                            ? 'bg-gradient-to-r from-[#004432]/82 to-[#002D21]/82'
                            : 'bg-[#071510]/68 group-hover:bg-[#071510]/55'
                        }`}
                      />
                      <span className="relative z-10 text-xs sm:text-sm font-bold text-white whitespace-nowrap drop-shadow-xs">
                        {t(cat.labelBn, cat.labelEn)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Scroll Right Arrow */}
              <button
                type="button"
                onClick={() => scrollCategoryStrip('right')}
                aria-label={t('আরও ক্যাটাগরি দেখুন', 'Scroll categories right')}
                className="absolute right-0 w-9 h-9 rounded-full bg-[#FFFDF9] dark:bg-[#11261E] border border-[#D8DFDA] dark:border-[#244337] text-[#0A0C0B] dark:text-[#F0F6F2] shadow-md flex items-center justify-center hover:bg-[#EFECE0] dark:hover:bg-[#17352A] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* ===================================================================== */}
            {/* VIEW 1 & 4: AVAILABLE FREELANCERS / SAVED SHOWCASE CARDS (Image 1)    */}
            {/* ===================================================================== */}
            {(mode === 'freelancers' || mode === 'saved') && (
              <>
                {enrichedFreelancers.length === 0 ? (
                  <div className="bg-[#FFFDF9] dark:bg-[#0D211A] border border-[#DFD9C5] dark:border-[#1E3B30] rounded-2xl p-10 text-center space-y-3">
                    <p className="font-display text-lg font-bold text-[#0A0C0B] dark:text-white">
                      {mode === 'saved'
                        ? t('কোনো ফ্রিল্যান্সার এখনো সেভ করা হয়নি', 'No saved freelancers yet')
                        : t('এই ফিল্টারে কোনো ফ্রিল্যান্সার পাওয়া যায়নি', 'No matching freelancers found')}
                    </p>
                    <p className="text-sm text-[#4A524D] dark:text-[#9FC7B8] max-w-md mx-auto">
                      {mode === 'saved'
                        ? t(
                            'যেকোনো ফ্রিল্যান্সার কার্ডের "সেভ" বাটনে ক্লিক করে আপনার শর্টলিস্ট তৈরি করুন।',
                            'Click the Save button on any freelancer showcase card to build your shortlist.'
                          )
                        : t(
                            'অন্য ক্যাটাগরি, রঙ বা টুল নির্বাচন করুন অথবা সব ফিল্টার রিসেট করে আবার দেখুন।',
                            'Try clearing a color, tool, or location filter to see more verified specialists.'
                          )}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (mode === 'saved') setMode('freelancers');
                        else resetAllFilters();
                      }}
                      className="mt-2 px-5 py-2.5 rounded-full bg-[#004432] hover:bg-[#005A42] text-white text-xs font-semibold cursor-pointer"
                    >
                      {mode === 'saved'
                        ? t('সব ফ্রিল্যান্সার দেখুন', 'Browse All Freelancers')
                        : t('ফিল্টার রিসেট করুন', 'Reset Filters')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {enrichedFreelancers.map(({ raw, fl, meta, presence }) => {
                      const isSaved = savedIds.includes(raw.id);
                      const showAllTools = Boolean(expandedToolsFor[raw.id]);
                      const visibleTools = showAllTools ? meta.tools : meta.tools.slice(0, 5);
                      const extraToolsCount = Math.max(0, meta.tools.length - 5);

                      return (
                        <article
                          key={raw.id}
                          className="bg-[#FFFDF9] dark:bg-[#0D211A] border border-[#E2DCC8] dark:border-[#1E3B30] rounded-2xl p-5 sm:p-6 shadow-[0_10px_28px_-18px_rgba(0,44,32,0.16)] space-y-5"
                        >
                          {/* Top Profile Header Row (Avatar + Name + PRO + Presence + Send Inquiry & Save) */}
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="flex items-start gap-4 min-w-0">
                              <button
                                type="button"
                                onClick={() => onNavigate('freelancer-profile', raw.id)}
                                className="relative shrink-0 cursor-pointer"
                              >
                                <ImageWithFallback
                                  src={raw.avatarUrl}
                                  alt={fl.displayName}
                                  fallbackLabel={fl.displayName}
                                  className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full object-cover object-top border-2 border-[#E2DCC8] dark:border-[#244337]"
                                />
                                <span
                                  title={
                                    presence.isOnline
                                      ? t('এখন অনলাইন', 'Online now')
                                      : t(
                                          `${formatRelativeDuration(presence.offlineMinutesAgo, lang)} অফলাইন`,
                                          `Offline ${formatRelativeDuration(presence.offlineMinutesAgo, lang)}`
                                        )
                                  }
                                  className={`absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full border-2 border-[#FFFDF9] dark:border-[#0D211A] ${
                                    presence.isOnline ? 'bg-[#10B981]' : 'bg-[#94A3B8]'
                                  }`}
                                />
                              </button>

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onNavigate('freelancer-profile', raw.id)}
                                    className="font-display text-lg sm:text-xl font-bold text-[#0A0C0B] dark:text-white hover:text-[#006A4E] dark:hover:text-[#6EE7B7] text-left transition-colors cursor-pointer"
                                  >
                                    {fl.displayName}
                                  </button>
                                  <VerificationBadge
                                    badge={getVerificationBadge(raw.ownerId || raw.id, 'freelancer')}
                                    variant="icon"
                                  />
                                  {meta.isPro && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-gradient-to-r from-[#004432] to-[#006A4E] border border-[#C69C4B]/70 text-[#F4E6C1] text-[10px] font-extrabold tracking-wider">
                                      PRO
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => void handleCopyProfileLink(raw.id, fl.displayName)}
                                    title={t('প্রোফাইল লিংক কপি করুন', 'Copy profile link')}
                                    className="p-1 text-[#5B6560] dark:text-[#9FC7B8] hover:text-[#004432] dark:hover:text-white rounded-md cursor-pointer"
                                  >
                                    <Link2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <p className="text-sm font-medium text-[#1E2421] dark:text-[#D6E8E0]">
                                  {fl.title}
                                </p>

                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#4A524D] dark:text-[#9FC7B8]">
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-[#D92338] shrink-0" />
                                    {fl.location}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono font-bold text-[#00503A] dark:text-[#6EE7B7] tabular-nums">
                                    {formatTaka(raw.hourlyRate, { perHour: true })}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">
                                    {formatNumber(raw.jobSuccess ?? 98)}% {t('সফলতা', 'Success')}
                                  </span>
                                  {meta.respondsQuickly && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="inline-flex items-center gap-1 text-[#006A4E] dark:text-[#6EE7B7] font-semibold">
                                        <Zap className="w-3 h-3" />
                                        {t('দ্রুত রিপ্লাই', 'Responds quickly')}
                                      </span>
                                    </>
                                  )}
                                </div>

                                {/* Live Online / Went Offline / Account Went Live Strip */}
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px]">
                                  <span
                                    className={`inline-flex items-center gap-1.5 font-semibold ${
                                      presence.isOnline
                                        ? 'text-[#006A4E] dark:text-[#6EE7B7]'
                                        : 'text-[#555D58] dark:text-[#A9C7BC]'
                                    }`}
                                  >
                                    <span
                                      className={`w-2 h-2 rounded-full shrink-0 ${
                                        presence.isOnline ? 'bg-[#10B981]' : 'bg-[#94A3B8]'
                                      }`}
                                    />
                                    {presence.isOnline
                                      ? t(
                                          `এখন অনলাইন (${formatOnlineForDuration(presence.onlineDurationMinutes, lang)})`,
                                          `Online now (${formatOnlineForDuration(presence.onlineDurationMinutes, lang)})`
                                        )
                                      : t(
                                          `${formatRelativeDuration(presence.offlineMinutesAgo, lang)} অফলাইনে গেছেন · সর্বশেষ অনলাইন ${formatRelativeDuration(presence.offlineMinutesAgo, lang)}`,
                                          `Went offline ${formatRelativeDuration(presence.offlineMinutesAgo, lang)} · Last online ${formatRelativeDuration(presence.offlineMinutesAgo, lang)}`
                                        )}
                                  </span>
                                  <span aria-hidden="true" className="text-[#C7C2B0] dark:text-[#2D4D40]">
                                    |
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[#5B6560] dark:text-[#8FB5A6]">
                                    <Radio className="w-3 h-3 text-[#C69C4B] shrink-0" />
                                    {t('অ্যাকাউন্ট লাইভ:', 'Account live:')}{' '}
                                    <strong className="font-semibold text-[#1E2421] dark:text-[#E2EFE9]">
                                      {formatAccountLiveDate(presence.accountLiveIso, lang)}
                                    </strong>
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Right Actions: Send Inquiry + Save (matching Image 1) */}
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => openFreelancerInquiry(fl)}
                                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-gradient-to-r from-[#00503A] via-[#006A4E] to-[#004432] hover:from-[#006A4E] hover:to-[#003628] border border-[#C69C4B]/50 text-white text-xs sm:text-sm font-semibold shadow-sm whitespace-nowrap cursor-pointer"
                              >
                                <Mail className="w-4 h-4 text-[#E5C784] shrink-0" />
                                <span>{t('ইনকোয়ারি পাঠান', 'Send Inquiry')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSaveFreelancer(raw.id, fl.displayName)}
                                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                  isSaved
                                    ? 'bg-[#FDF0F1] dark:bg-[#3A161D] border-[#D92338]/50 text-[#D92338] dark:text-[#FF8C99]'
                                    : 'bg-[#FFFFFF] dark:bg-[#11261E] border-[#DCD5C0] dark:border-[#244337] text-[#141816] dark:text-[#E8F4EF] hover:bg-[#F3EFE2] dark:hover:bg-[#17352A]'
                                }`}
                              >
                                <Bookmark
                                  className={`w-4 h-4 shrink-0 ${isSaved ? 'fill-current' : ''}`}
                                />
                                <span>{isSaved ? t('সেভড', 'Saved') : t('সেভ', 'Save')}</span>
                              </button>
                            </div>
                          </div>

                          {/* Experience & Education Columns (matching Image 1) */}
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-1 border-t border-[#EFEAD9] dark:border-[#1B352B]">
                            <div className="md:col-span-7 space-y-1.5">
                              <p className="text-xs font-bold text-[#0A0C0B] dark:text-[#E5C784]">
                                {t('অভিজ্ঞতা', 'Experience')}
                              </p>
                              <ul className="space-y-1 text-xs text-[#262B28] dark:text-[#D6E8E0]">
                                {meta.experienceList.map((exp, idx) => (
                                  <li key={idx} className="leading-relaxed">
                                    <span>{t(exp.roleBn, exp.roleEn)}</span>{' '}
                                    <span className="text-[#5B6560] dark:text-[#8FB5A6]">
                                      ({exp.period})
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="md:col-span-5 space-y-1.5">
                              <p className="text-xs font-bold text-[#0A0C0B] dark:text-[#E5C784] inline-flex items-center gap-1.5">
                                <GraduationCap className="w-3.5 h-3.5 text-[#006A4E] dark:text-[#6EE7B7]" />
                                {t('শিক্ষাগত যোগ্যতা', 'Education')}
                              </p>
                              <p className="text-xs text-[#262B28] dark:text-[#D6E8E0] leading-relaxed">
                                {t(meta.education.schoolBn, meta.education.schoolEn)}{' '}
                                <span className="text-[#5B6560] dark:text-[#8FB5A6]">
                                  ({t(meta.education.degreeBn, meta.education.degreeEn)})
                                </span>
                              </p>
                            </div>
                          </div>

                          {/* Clean Borderless Highlighted Skill & Tool Tags (Lato / Arial) */}
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            {visibleTools.map((tool) => {
                              const isToolActive = selectedTool === tool;
                              return (
                                <button
                                  key={tool}
                                  type="button"
                                  onClick={() => setSelectedTool(isToolActive ? '' : tool)}
                                  className={`inline-flex items-center px-3.5 py-1.5 rounded-full border-0 text-[12px] sm:text-[13px] font-bold font-['Lato',Arial,sans-serif] tracking-normal transition-colors cursor-pointer ${
                                    isToolActive
                                      ? 'bg-[#004432] text-white shadow-xs'
                                      : 'bg-[#D7F0E4] dark:bg-[#123B2D] text-[#004432] dark:text-[#7CF0BE] hover:bg-[#004432] hover:text-white dark:hover:bg-[#006A4E] dark:hover:text-white'
                                  }`}
                                >
                                  {tool}
                                </button>
                              );
                            })}
                            {extraToolsCount > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedToolsFor((prev) => ({
                                    ...prev,
                                    [raw.id]: !prev[raw.id],
                                  }))
                                }
                                className="inline-flex items-center px-3 py-1.5 rounded-full border-0 bg-[#F5E4B8] dark:bg-[#3A2B10] text-[12px] sm:text-[13px] font-bold font-['Lato',Arial,sans-serif] text-[#7A5108] dark:text-[#F6DC93] hover:bg-[#C69C4B] hover:text-white transition-colors cursor-pointer tabular-nums"
                              >
                                {showAllTools ? t('কম দেখুন', 'Less') : `+${toLocalDigits(extraToolsCount, lang)}`}
                              </button>
                            )}
                          </div>

                          {/* Horizontal Scrollable Work Portfolio Carousel (matching Image 1) */}
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-bold text-[#0A0C0B] dark:text-white">
                                {t('কাজের নমুনা (Work)', 'Work')}
                              </p>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => scrollWorkStrip(raw.id, 'left')}
                                  aria-label={t('বামে স্ক্রল করুন', 'Scroll work left')}
                                  className="w-7 h-7 rounded-full border border-[#DCD5C0] dark:border-[#244337] bg-[#FFFFFF] dark:bg-[#11261E] text-[#1E2421] dark:text-[#D6E8E0] hover:bg-[#EFECE0] dark:hover:bg-[#17352A] flex items-center justify-center cursor-pointer"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => scrollWorkStrip(raw.id, 'right')}
                                  aria-label={t('ডানে স্ক্রল করুন', 'Scroll work right')}
                                  className="w-7 h-7 rounded-full border border-[#DCD5C0] dark:border-[#244337] bg-[#FFFFFF] dark:bg-[#11261E] text-[#1E2421] dark:text-[#D6E8E0] hover:bg-[#EFECE0] dark:hover:bg-[#17352A] flex items-center justify-center cursor-pointer"
                                >
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div
                              ref={(el) => {
                                workStripRefs.current[raw.id] = el;
                              }}
                              className="flex items-stretch gap-3 overflow-x-auto no-scrollbar scroll-smooth pb-1"
                            >
                              {meta.workGallery.map((work: WorkSampleItem) => (
                                <button
                                  key={work.id}
                                  type="button"
                                  onClick={() =>
                                    setLightboxItem({
                                      title: t(work.titleBn, work.titleEn),
                                      summary: t(work.summaryBn, work.summaryEn),
                                      imageUrl: work.imageUrl,
                                      category: work.category,
                                      ownerName: fl.displayName,
                                      freelancerId: raw.id,
                                      colorHex: work.colorHex,
                                      likes: work.likes,
                                      views: work.views,
                                    })
                                  }
                                  className="group relative w-[205px] sm:w-[225px] aspect-[4/3] rounded-xl overflow-hidden border border-[#E2DCC8] dark:border-[#1E3B30] bg-[#0B1D16] shrink-0 text-left cursor-pointer"
                                >
                                  <img
                                    src={work.imageUrl}
                                    alt={t(work.titleBn, work.titleEn)}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-85 group-hover:opacity-95 transition-opacity" />
                                  <div className="absolute inset-x-0 bottom-0 p-2.5">
                                    <p className="text-xs font-semibold text-white line-clamp-1">
                                      {t(work.titleBn, work.titleEn)}
                                    </p>
                                    <div className="flex items-center justify-between text-[10px] text-[#D6E8E0] mt-0.5 tabular-nums">
                                      <span>{work.category}</span>
                                      <span className="inline-flex items-center gap-2">
                                        <span className="inline-flex items-center gap-0.5">
                                          <ThumbsUp className="w-2.5 h-2.5" />
                                          {toLocalDigits(work.likes, lang)}
                                        </span>
                                        <span className="inline-flex items-center gap-0.5">
                                          <Eye className="w-2.5 h-2.5" />
                                          {formatCompactViews(work.views, lang)}
                                        </span>
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              ))}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* ===================================================================== */}
            {/* VIEW 2: CREATIVE SERVICES 3-COLUMN GRID (Image 2)                     */}
            {/* ===================================================================== */}
            {mode === 'services' && (
              <>
                {filteredServices.length === 0 ? (
                  <div className="bg-[#FFFDF9] dark:bg-[#0D211A] border border-[#DFD9C5] dark:border-[#1E3B30] rounded-2xl p-10 text-center space-y-3">
                    <p className="font-display text-lg font-bold text-[#0A0C0B] dark:text-white">
                      {t('এই ফিল্টারে কোনো সার্ভিস পাওয়া যায়নি', 'No matching services found')}
                    </p>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="px-5 py-2.5 rounded-full bg-[#004432] hover:bg-[#005A42] text-white text-xs font-semibold cursor-pointer"
                    >
                      {t('সব ফিল্টার রিসেট করুন', 'Reset All Filters')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                      {filteredServices.slice(0, visibleServicesCount).map((srv) => {
                        const creatorPresence = getFreelancerPresence(
                          {
                            id: srv.creator.freelancerId,
                            ownerId: srv.creator.freelancerId,
                            displayName: srv.creator.name,
                            title: srv.titleEn,
                            location: srv.creator.location,
                            avatarUrl: srv.creator.avatarUrl,
                          },
                          user?.uid,
                          presenceTick
                        );

                        return (
                          <article
                            key={srv.id}
                            className="bg-[#FFFDF9] dark:bg-[#0D211A] border border-[#E2DCC8] dark:border-[#1E3B30] rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_8px_24px_-16px_rgba(0,44,32,0.18)] hover:border-[#C69C4B] transition-colors"
                          >
                            {/* Top 3-Thumbnail Collage Banner (matching Image 2) */}
                            <button
                              type="button"
                              onClick={() => openServiceInquiry(srv)}
                              className="grid grid-cols-3 gap-0.5 h-36 bg-[#07130F] overflow-hidden cursor-pointer group"
                            >
                              {srv.thumbnails.map((imgUrl, idx) => (
                                <div key={idx} className="relative h-full overflow-hidden">
                                  <img
                                    src={imgUrl}
                                    alt={t(srv.titleBn, srv.titleEn)}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                </div>
                              ))}
                            </button>

                            <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                              <div className="space-y-2">
                                <button
                                  type="button"
                                  onClick={() => openServiceInquiry(srv)}
                                  className="font-display text-base font-bold text-[#0A0C0B] dark:text-white hover:text-[#006A4E] dark:hover:text-[#6EE7B7] text-left line-clamp-1 cursor-pointer"
                                >
                                  {t(srv.titleBn, srv.titleEn)}
                                </button>

                                <p className="text-xs font-bold text-[#006A4E] dark:text-[#6EE7B7] font-mono tabular-nums">
                                  {t('শুরু', 'From')} {formatTaka(srv.fromPriceBdt)}
                                </p>

                                <p className="text-xs text-[#3A423E] dark:text-[#B9D5CA] leading-relaxed line-clamp-2">
                                  {t(srv.descriptionBn, srv.descriptionEn)}
                                </p>

                                <div className="space-y-1 pt-1 text-[11px] text-[#4A524D] dark:text-[#9FC7B8]">
                                  <p className="inline-flex items-center gap-1.5 w-full">
                                    <Clock className="w-3.5 h-3.5 text-[#C69C4B] shrink-0" />
                                    <span>{t(srv.deliveryBn, srv.deliveryEn)}</span>
                                  </p>
                                  <p className="inline-flex items-center gap-1.5 w-full">
                                    <RefreshCw className="w-3.5 h-3.5 text-[#006A4E] dark:text-[#6EE7B7] shrink-0" />
                                    <span>{t(srv.conceptsBn, srv.conceptsEn)}</span>
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                                  {srv.tools.slice(0, 3).map((tool) => (
                                    <span
                                      key={tool}
                                      className="inline-flex items-center px-2.5 py-0.5 rounded-full border-0 bg-[#D7F0E4] dark:bg-[#123B2D] text-[#004432] dark:text-[#7CF0BE] text-[11px] font-bold font-['Lato',Arial,sans-serif]"
                                    >
                                      {tool}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* Creator Footer Row (matching Image 2 + Live Presence) */}
                              <div className="pt-3 border-t border-[#EFEAD9] dark:border-[#1B352B] flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onNavigate('freelancer-profile', srv.creator.freelancerId)
                                  }
                                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                                >
                                  <div className="relative shrink-0">
                                    <img
                                      src={srv.creator.avatarUrl}
                                      alt={srv.creator.name}
                                      referrerPolicy="no-referrer"
                                      className="w-8 h-8 rounded-full object-cover object-top border border-[#DCD5C0] dark:border-[#244337]"
                                    />
                                    <span
                                      className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-[#FFFDF9] dark:border-[#0D211A] ${
                                        creatorPresence.isOnline ? 'bg-[#10B981]' : 'bg-[#94A3B8]'
                                      }`}
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-xs font-bold text-[#0A0C0B] dark:text-white truncate">
                                        {srv.creator.name}
                                      </span>
                                      {srv.creator.isPro && (
                                        <span className="px-1.5 py-0.2 rounded bg-[#004432] text-[#E5C784] text-[9px] font-extrabold">
                                          PRO
                                        </span>
                                      )}
                                      <span className="text-[10px] font-mono text-[#5B6560] dark:text-[#8FB5A6] tabular-nums">
                                        {toLocalDigits(srv.creator.completedProjects, lang)}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-[#5B6560] dark:text-[#9FC7B8] truncate">
                                      {srv.creator.location}
                                      {srv.respondsQuickly
                                        ? ` · ${t('দ্রুত রিপ্লাই', 'Responds quickly')}`
                                        : ''}
                                    </p>
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openServiceInquiry(srv)}
                                  className="px-3 py-1.5 rounded-full bg-[#004432] hover:bg-[#006A4E] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                                >
                                  {t('অর্ডার', 'Inquire')}
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>

                    {visibleServicesCount < filteredServices.length && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          onClick={() => setVisibleServicesCount((c) => c + 6)}
                          className="px-7 py-2.5 rounded-full border border-[#DCD5C0] dark:border-[#244337] bg-[#FFFDF9] dark:bg-[#11261E] hover:bg-[#EFECE0] dark:hover:bg-[#17352A] text-xs sm:text-sm font-semibold text-[#0A0C0B] dark:text-[#F0F6F2] transition-colors cursor-pointer"
                        >
                          {t('আরও সার্ভিস দেখুন', 'Load More')}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* ===================================================================== */}
            {/* VIEW 3: PROJECTS / PORTFOLIOS VISUAL GALLERY GRID (Images 6 & 11)     */}
            {/* ===================================================================== */}
            {mode === 'projects' && (
              <>
                {filteredProjects.length === 0 ? (
                  <div className="bg-[#FFFDF9] dark:bg-[#0D211A] border border-[#DFD9C5] dark:border-[#1E3B30] rounded-2xl p-10 text-center space-y-3">
                    <p className="font-display text-lg font-bold text-[#0A0C0B] dark:text-white">
                      {t('এই ফিল্টারে কোনো প্রজেক্ট পাওয়া যায়নি', 'No matching projects found')}
                    </p>
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="px-5 py-2.5 rounded-full bg-[#004432] hover:bg-[#005A42] text-white text-xs font-semibold cursor-pointer"
                    >
                      {t('সব ফিল্টার রিসেট করুন', 'Reset All Filters')}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filteredProjects.map((prj: DiscoveryProjectItem) => {
                      const liked = likedProjectIds.includes(prj.id);
                      const displayLikes = prj.likes + (liked ? 1 : 0);
                      return (
                        <article
                          key={prj.id}
                          className="group space-y-2.5"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxItem({
                                title: t(prj.titleBn, prj.titleEn),
                                summary: t(prj.summaryBn, prj.summaryEn),
                                imageUrl: prj.imageUrl,
                                category: prj.category,
                                ownerName: prj.ownerName,
                                freelancerId: prj.freelancerId,
                                colorHex: prj.colorHex,
                                likes: displayLikes,
                                views: prj.views,
                              })
                            }
                            className="relative block w-full aspect-[4/3] rounded-2xl overflow-hidden border border-[#E2DCC8] dark:border-[#1E3B30] bg-[#0B1D16] cursor-pointer"
                          >
                            <img
                              src={prj.imageUrl}
                              alt={t(prj.titleBn, prj.titleEn)}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                              <span className="text-xs font-semibold text-white line-clamp-2 text-left">
                                {t(prj.summaryBn, prj.summaryEn)}
                              </span>
                            </div>
                          </button>

                          <div className="flex items-start justify-between gap-3 px-0.5">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxItem({
                                    title: t(prj.titleBn, prj.titleEn),
                                    summary: t(prj.summaryBn, prj.summaryEn),
                                    imageUrl: prj.imageUrl,
                                    category: prj.category,
                                    ownerName: prj.ownerName,
                                    freelancerId: prj.freelancerId,
                                    colorHex: prj.colorHex,
                                    likes: displayLikes,
                                    views: prj.views,
                                  })
                                }
                                className="text-sm font-bold text-[#0A0C0B] dark:text-white hover:text-[#006A4E] dark:hover:text-[#6EE7B7] truncate block text-left cursor-pointer"
                              >
                                {t(prj.titleBn, prj.titleEn)}
                              </button>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onNavigate('freelancer-profile', prj.freelancerId)
                                  }
                                  className="text-xs text-[#4A524D] dark:text-[#9FC7B8] hover:underline truncate cursor-pointer"
                                >
                                  {prj.ownerName}
                                </button>
                                {prj.isPro && (
                                  <span className="px-1.5 py-0.2 rounded bg-[#004432] text-[#E5C784] text-[9px] font-extrabold">
                                    PRO
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 text-xs text-[#4A524D] dark:text-[#9FC7B8] shrink-0 pt-0.5 tabular-nums">
                              <button
                                type="button"
                                onClick={() => toggleLikeProject(prj.id)}
                                className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                  liked
                                    ? 'text-[#D92338] dark:text-[#FF7A89] font-bold'
                                    : 'hover:text-[#006A4E] dark:hover:text-white'
                                }`}
                              >
                                <ThumbsUp className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                                <span>{toLocalDigits(displayLikes, lang)}</span>
                              </button>
                              <span className="inline-flex items-center gap-1">
                                <Eye className="w-3.5 h-3.5" />
                                <span>{formatCompactViews(prj.views, lang)}</span>
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* MOBILE & TABLET FILTER SLIDE-OVER DRAWER */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs flex justify-start"
        >
          <div className="w-[min(21rem,90vw)] h-full bg-[#F8F6EF] dark:bg-[#07130F] border-r border-[#DCD5C0] dark:border-[#1E3B30] flex flex-col">
            <div className="px-4 py-3.5 bg-[#002D21] text-white flex items-center justify-between">
              <span className="font-display text-sm font-bold">
                {t('ফিল্টার অপশনসমূহ', 'Filters')}
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="p-1 text-[#C5DFD4] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">{renderFilterSidebarContent()}</div>
            <div className="p-3 border-t border-[#DCD5C0] dark:border-[#1E3B30] bg-[#FFFDF9] dark:bg-[#0D211A]">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full py-2.5 rounded-full bg-[#004432] text-white text-sm font-semibold cursor-pointer"
              >
                {t('ফলাফল দেখুন', 'Apply & View Results')}
              </button>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close overlay"
            className="flex-1 cursor-default"
            onClick={() => setMobileFiltersOpen(false)}
          />
        </div>
      )}

      {/* PORTFOLIO / PROJECT LIGHTBOX MODAL */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#0D211A] border border-[#DFD8C4] dark:border-[#244337] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl">
            <div className="relative aspect-[16/10] bg-[#07130F]">
              <img
                src={lightboxItem.imageUrl}
                alt={lightboxItem.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close preview"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#006A4E] dark:text-[#6EE7B7]">
                    {lightboxItem.category}
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#0A0C0B] dark:text-white mt-0.5">
                    {lightboxItem.title}
                  </h2>
                  <p className="text-xs text-[#4A524D] dark:text-[#9FC7B8] mt-0.5">
                    {t('নির্মাতা:', 'Created by')} {lightboxItem.ownerName}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#4A524D] dark:text-[#9FC7B8] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="w-3.5 h-3.5 text-[#006A4E] dark:text-[#6EE7B7]" />
                    {toLocalDigits(lightboxItem.likes, lang)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    {formatCompactViews(lightboxItem.views, lang)}
                  </span>
                </div>
              </div>

              <p className="text-sm text-[#262B28] dark:text-[#D6E8E0] leading-relaxed">
                {lightboxItem.summary}
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#EAE4D3] dark:border-[#1E3B30]">
                <button
                  type="button"
                  onClick={() => {
                    const targetId = lightboxItem.freelancerId;
                    setLightboxItem(null);
                    onNavigate('freelancer-profile', targetId);
                  }}
                  className="px-4 py-2 rounded-full border border-[#DCD5C0] dark:border-[#244337] text-xs font-semibold text-[#0A0C0B] dark:text-[#F0F6F2] hover:bg-[#EFECE0] dark:hover:bg-[#17352A] cursor-pointer"
                >
                  {t('প্রোফাইল দেখুন', 'View Profile')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const matched = allFreelancers.find((f) => f.id === lightboxItem.freelancerId);
                    const title = lightboxItem.title;
                    setLightboxItem(null);
                    if (matched) {
                      openFreelancerInquiry(localizeFreelancer(matched), title);
                    }
                  }}
                  className="px-5 py-2 rounded-full bg-[#004432] hover:bg-[#006A4E] text-white text-xs font-semibold cursor-pointer"
                >
                  {t('ইনকোয়ারি পাঠান', 'Send Inquiry')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SEND INQUIRY / INVITATION MODAL */}
      {inviteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[#FFFDF9] dark:bg-[#0D211A] border border-[#DFD8C4] dark:border-[#244337] rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl">
            <div className="h-[3px] w-full bg-gradient-to-r from-[#004432] via-[#C69C4B] to-[#D92338]" />
            <div className="px-6 py-4 border-b border-[#EAE4D3] dark:border-[#1E3B30] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0A0C0B] dark:text-white">
                {t(`${inviteTarget.displayName}-কে ইনকোয়ারি পাঠান`, `Send Inquiry to ${inviteTarget.displayName}`)}
              </h2>
              <button
                type="button"
                onClick={() => setInviteTarget(null)}
                aria-label="Close modal"
                className="p-1.5 text-[#4A524D] dark:text-[#9FC7B8] hover:text-[#0A0C0B] dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSendInvite(e)} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#0A0C0B] dark:text-[#F0F6F2] mb-1.5">
                  {t('প্রজেক্ট বা সার্ভিসের শিরোনাম', 'Project or service title')}
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={inviteJobTitle}
                  onChange={(e) => setInviteJobTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] dark:bg-[#091812] text-[#0A0C0B] dark:text-white border border-[#D8DFDA] dark:border-[#244337] rounded-xl focus:outline-none focus:border-[#006A4E]"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#0A0C0B] dark:text-[#F0F6F2] mb-1.5">
                  {t('বিস্তারিত বার্তা', 'Project details & message')}
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={1500}
                  rows={4}
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFFFF] dark:bg-[#091812] text-[#0A0C0B] dark:text-white border border-[#D8DFDA] dark:border-[#244337] rounded-xl focus:outline-none focus:border-[#006A4E]"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EAE4D3] dark:border-[#1E3B30]">
                <button
                  type="button"
                  onClick={() => setInviteTarget(null)}
                  className="px-4 py-2 text-sm font-semibold text-[#141816] dark:text-[#D6E8E0] hover:bg-[#EFECE0] dark:hover:bg-[#17352A] rounded-full cursor-pointer"
                >
                  {t('বাতিল', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={sendingInvite}
                  className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#00503A] to-[#006A4E] hover:from-[#006A4E] hover:to-[#004432] disabled:opacity-50 rounded-full cursor-pointer"
                >
                  {sendingInvite
                    ? t('পাঠানো হচ্ছে...', 'Sending...')
                    : t('ইনকোয়ারি পাঠান', 'Send Inquiry')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
