import type { ExperienceLevel } from '../types/marketplace';
import catWebDevImg from '../assets/images/cat_web_dev_1797612979976.jpg';
import catDesignCreativeImg from '../assets/images/cat_design_creative_1797612981789.jpg';
import catDataAnalyticsImg from '../assets/images/cat_data_analytics_1797612981899.jpg';
import catProductOpsImg from '../assets/images/cat_product_ops_1797612983592.jpg';
import catMarketingStrategyImg from '../assets/images/cat_marketing_strategy_1797612986121.jpg';
import catWritingDocsImg from '../assets/images/cat_writing_docs_1797612984660.jpg';
import portfolioFintechImg from '../assets/images/portfolio_fintech_preview_1797471152187.jpg';
import heroStudioImg from '../assets/images/hero_talent_studio_1797471150214.jpg';
import avatarMayaImg from '../assets/images/avatar_freelancer_maya_1797471149305.jpg';
import avatarMarcusImg from '../assets/images/avatar_freelancer_marcus_1797471149737.jpg';
import avatarPriyaImg from '../assets/images/avatar_freelancer_priya_1797471149654.jpg';
import avatarDavidImg from '../assets/images/avatar_freelancer_david_1797471150696.jpg';
import avatarNusratImg from '../assets/images/avatar_freelancer_nusrat_1797519664325.jpg';
import avatarSajjadImg from '../assets/images/avatar_freelancer_sajjad_1797519666896.jpg';
import avatarArifImg from '../assets/images/avatar_freelancer_arif_1797519665841.jpg';
import avatarTasnimImg from '../assets/images/avatar_freelancer_tasnim_1797519667400.jpg';
import avatarKamrulImg from '../assets/images/avatar_freelancer_kamrul_1797519667599.jpg';
import avatarSamiraImg from '../assets/images/avatar_freelancer_samira_1797519668709.jpg';

export interface DiscoveryCategoryItem {
  id: string;
  labelBn: string;
  labelEn: string;
  coreCategory: string;
  bannerImg: string;
  isPopular: boolean;
}

export const DISCOVERY_CATEGORIES: DiscoveryCategoryItem[] = [
  {
    id: 'Web & Software Dev',
    labelBn: 'ওয়েব ও সফটওয়্যার ডেভ',
    labelEn: 'Web & Software Dev',
    coreCategory: 'Web & Software Dev',
    bannerImg: catWebDevImg,
    isPopular: true,
  },
  {
    id: 'Graphic Design',
    labelBn: 'গ্রাফিক ডিজাইন',
    labelEn: 'Graphic Design',
    coreCategory: 'Design & Creative',
    bannerImg: catDesignCreativeImg,
    isPopular: true,
  },
  {
    id: 'UI/UX Design',
    labelBn: 'UI/UX ডিজাইন',
    labelEn: 'UI/UX Design',
    coreCategory: 'Design & Creative',
    bannerImg: catDesignCreativeImg,
    isPopular: true,
  },
  {
    id: 'Logo Design',
    labelBn: 'লোগো ডিজাইন',
    labelEn: 'Logo Design',
    coreCategory: 'Design & Creative',
    bannerImg: heroStudioImg,
    isPopular: true,
  },
  {
    id: 'Branding Services',
    labelBn: 'ব্র্যান্ডিং সার্ভিস',
    labelEn: 'Branding Services',
    coreCategory: 'Design & Creative',
    bannerImg: catProductOpsImg,
    isPopular: true,
  },
  {
    id: 'Social Media Design',
    labelBn: 'সোশ্যাল মিডিয়া ডিজাইন',
    labelEn: 'Social Media Design',
    coreCategory: 'Marketing & Strategy',
    bannerImg: catMarketingStrategyImg,
    isPopular: true,
  },
  {
    id: 'Website Design',
    labelBn: 'ওয়েবসাইট ডিজাইন',
    labelEn: 'Website Design',
    coreCategory: 'Web & Software Dev',
    bannerImg: portfolioFintechImg,
    isPopular: true,
  },
  {
    id: 'Illustrations',
    labelBn: 'ইলাস্ট্রেশন ও আর্ট',
    labelEn: 'Illustrations',
    coreCategory: 'Design & Creative',
    bannerImg: catDesignCreativeImg,
    isPopular: true,
  },
  {
    id: 'Packaging Design',
    labelBn: 'প্যাকেজিং ডিজাইন',
    labelEn: 'Packaging Design',
    coreCategory: 'Design & Creative',
    bannerImg: catProductOpsImg,
    isPopular: true,
  },
  {
    id: 'Data Science & Analytics',
    labelBn: 'ডাটা ও এআই অ্যানালিটিক্স',
    labelEn: 'Data & AI Analytics',
    coreCategory: 'Data Science & Analytics',
    bannerImg: catDataAnalyticsImg,
    isPopular: false,
  },
  {
    id: 'Marketing & Strategy',
    labelBn: 'মার্কেটিং ও এসইও',
    labelEn: 'Marketing & SEO',
    coreCategory: 'Marketing & Strategy',
    bannerImg: catMarketingStrategyImg,
    isPopular: false,
  },
  {
    id: 'Writing & Documentation',
    labelBn: 'রাইটিং ও ডকুমেন্টেশন',
    labelEn: 'Writing & Docs',
    coreCategory: 'Writing & Documentation',
    bannerImg: catWritingDocsImg,
    isPopular: false,
  },
  {
    id: 'Landing Page Design',
    labelBn: 'ল্যান্ডিং পেজ ডিজাইন',
    labelEn: 'Landing Page Design',
    coreCategory: 'Web & Software Dev',
    bannerImg: catWebDevImg,
    isPopular: false,
  },
];

export const POPULAR_TOOLS = [
  'Figma',
  'React',
  'TypeScript',
  'Adobe Photoshop',
  'Adobe Illustrator',
  'Adobe After Effects',
  'Next.js',
  'Tailwind CSS',
  'Node.js',
  'Python',
  'SQL',
  'dbt',
  'bKash / SSLCommerz API',
  'SEO',
  'WordPress',
];

export interface ColorSwatch {
  hex: string;
  nameBn: string;
  nameEn: string;
}

/** 6 rows x 11 columns = 66 interactive color filter swatches matching Behance Explore Color Picker */
export const COLOR_SWATCH_GRID: ColorSwatch[] = [
  // Row 1 (light / pastel)
  { hex: '#FFFFFF', nameBn: 'সাদা', nameEn: 'White' },
  { hex: '#F9C6C6', nameBn: 'হালকা লাল', nameEn: 'Blush' },
  { hex: '#F7D7B5', nameBn: 'পিচ', nameEn: 'Peach' },
  { hex: '#FAF0B8', nameBn: 'হালকা হলুদ', nameEn: 'Cream Yellow' },
  { hex: '#DDF5B0', nameBn: 'লাইম', nameEn: 'Soft Lime' },
  { hex: '#B9F2C8', nameBn: 'মিন্ট গ্রিন', nameEn: 'Mint Green' },
  { hex: '#B3ECEC', nameBn: 'আকুয়া', nameEn: 'Aqua' },
  { hex: '#B6D9FA', nameBn: 'হালকা নীল', nameEn: 'Sky Blue' },
  { hex: '#C7C8FA', nameBn: 'ল্যাভেন্ডার', nameEn: 'Periwinkle' },
  { hex: '#DFC2FA', nameBn: 'বেগুনি', nameEn: 'Soft Violet' },
  { hex: '#F7BFE8', nameBn: 'গোলাপি', nameEn: 'Soft Pink' },
  // Row 2
  { hex: '#D1D5DB', nameBn: 'হালকা ধূসর', nameEn: 'Silver' },
  { hex: '#F28B82', nameBn: 'কোরাল', nameEn: 'Coral Red' },
  { hex: '#F4A964', nameBn: 'কমলা', nameEn: 'Apricot' },
  { hex: '#F7DC59', nameBn: 'সোনালী হলুদ', nameEn: 'Gold Yellow' },
  { hex: '#B3E35C', nameBn: 'হালকা সবুজ', nameEn: 'Spring Green' },
  { hex: '#63D693', nameBn: 'পান্না হালকা', nameEn: 'Light Emerald' },
  { hex: '#5BD3D1', nameBn: 'টিল', nameEn: 'Turquoise' },
  { hex: '#63A8F5', nameBn: 'আকাশী', nameEn: 'Azure' },
  { hex: '#7D82F2', nameBn: 'ইন্ডিগো', nameEn: 'Indigo Light' },
  { hex: '#B579F2', nameBn: 'অর্কিড', nameEn: 'Orchid' },
  { hex: '#EB75CC', nameBn: 'ম্যাজেন্টা', nameEn: 'Rose Pink' },
  // Row 3 (brand-rich midtones)
  { hex: '#9CA3AF', nameBn: 'ধূসর', nameEn: 'Cool Gray' },
  { hex: '#D92338', nameBn: 'লাল (বাংলাদেশ)', nameEn: 'Crimson' },
  { hex: '#E67E22', nameBn: 'গাঢ় কমলা', nameEn: 'Tangerine' },
  { hex: '#C69C4B', nameBn: 'অ্যান্টিক গোল্ড', nameEn: 'Champagne Gold' },
  { hex: '#78C22F', nameBn: 'সবুজ', nameEn: 'Leaf Green' },
  { hex: '#006A4E', nameBn: 'রয়েল এমারেল্ড', nameEn: 'Royal Emerald' },
  { hex: '#0D9488', nameBn: 'সবুজ টিল', nameEn: 'Deep Teal' },
  { hex: '#2563EB', nameBn: 'রয়েল ব্লু', nameEn: 'Royal Blue' },
  { hex: '#4F46E5', nameBn: 'নীল বেগুনি', nameEn: 'Indigo' },
  { hex: '#9333EA', nameBn: 'বেগুনি', nameEn: 'Purple' },
  { hex: '#DB2777', nameBn: 'গাঢ় গোলাপি', nameEn: 'Magenta' },
  // Row 4
  { hex: '#6B7280', nameBn: 'সলেট', nameEn: 'Slate' },
  { hex: '#B91C1C', nameBn: 'মেরুন লাল', nameEn: 'Ruby Red' },
  { hex: '#B45309', nameBn: 'অ্যাম্বার', nameEn: 'Amber' },
  { hex: '#A16207', nameBn: 'সরিষা গোল্ড', nameEn: 'Ochre Gold' },
  { hex: '#4D7C0F', nameBn: 'অলিভ', nameEn: 'Olive Green' },
  { hex: '#004432', nameBn: 'গাঢ় পান্না', nameEn: 'Deep Emerald' },
  { hex: '#0F766E', nameBn: 'সমুদ্র টিল', nameEn: 'Ocean Teal' },
  { hex: '#1D4ED8', nameBn: 'কোবাল্ট', nameEn: 'Cobalt' },
  { hex: '#3730A3', nameBn: 'গাঢ় ইন্ডিগো', nameEn: 'Deep Indigo' },
  { hex: '#6B21A8', nameBn: 'রয়েল বেগুনি', nameEn: 'Plum' },
  { hex: '#9D174D', nameBn: 'ওয়াইন', nameEn: 'Wine' },
  // Row 5
  { hex: '#374151', nameBn: 'চারকোল', nameEn: 'Charcoal' },
  { hex: '#7F1D1D', nameBn: 'গাঢ় মেরুন', nameEn: 'Burgundy' },
  { hex: '#78350F', nameBn: 'বাদামী', nameEn: 'Bronze Brown' },
  { hex: '#713F12', nameBn: 'কফি গোল্ড', nameEn: 'Espresso Gold' },
  { hex: '#365314', nameBn: 'ফরেস্ট', nameEn: 'Forest' },
  { hex: '#002D21', nameBn: 'অবসিডিয়ান গ্রিন', nameEn: 'Obsidian Green' },
  { hex: '#134E4A', nameBn: 'ডার্ক টিল', nameEn: 'Dark Teal' },
  { hex: '#1E3A8A', nameBn: 'নেভি ব্লু', nameEn: 'Navy' },
  { hex: '#312E81', nameBn: 'মিডনাইট', nameEn: 'Midnight' },
  { hex: '#4C1D95', nameBn: 'ডার্ক ভায়োলেট', nameEn: 'Dark Violet' },
  { hex: '#701A75', nameBn: 'বেরি', nameEn: 'Mulberry' },
  // Row 6 (deepest)
  { hex: '#0A0C0B', nameBn: 'কালো', nameEn: 'Obsidian Black' },
  { hex: '#450A0A', nameBn: 'ডার্ক ক্রিমসন', nameEn: 'Dark Crimson' },
  { hex: '#451A03', nameBn: 'চকোলেট', nameEn: 'Dark Brown' },
  { hex: '#422006', nameBn: 'ডार्क ওক', nameEn: 'Dark Oak' },
  { hex: '#1A2E05', nameBn: 'পাইন', nameEn: 'Pine Black' },
  { hex: '#07130F', nameBn: 'রয়েল নাইট', nameEn: 'Emerald Night' },
  { hex: '#042F2E', nameBn: 'ডিপ সায়ান', nameEn: 'Abyss Teal' },
  { hex: '#172554', nameBn: 'ডিপ নেভি', nameEn: 'Deep Navy' },
  { hex: '#1E1B4B', nameBn: 'রাত নীল', nameEn: 'Night Indigo' },
  { hex: '#2E1065', nameBn: 'ডিপ প্লাম', nameEn: 'Deep Plum' },
  { hex: '#4A044E', nameBn: 'ডার্ক বেরি', nameEn: 'Dark Berry' },
];

export interface WorkSampleItem {
  id: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  imageUrl: string;
  category: string;
  colorHex: string;
  likes: number;
  views: number;
}

export interface FreelancerDiscoveryMeta {
  isPro: boolean;
  respondsQuickly: boolean;
  escrowReady: boolean;
  availabilityType: 'full-time' | 'freelance' | 'both';
  country: string;
  city: string;
  discoveryCategories: string[];
  experienceList: { roleBn: string; roleEn: string; period: string }[];
  education: { schoolBn: string; schoolEn: string; degreeBn: string; degreeEn: string };
  tools: string[];
  colorHexes: string[];
  workGallery: WorkSampleItem[];
}

export const FREELANCER_DISCOVERY_META: Record<string, FreelancerDiscoveryMeta> = {
  cat_fl_maya: {
    isPro: true,
    respondsQuickly: true,
    escrowReady: true,
    availabilityType: 'both',
    country: 'Bangladesh',
    city: 'Dhaka',
    discoveryCategories: ['UI/UX Design', 'Graphic Design', 'Website Design', 'Landing Page Design', 'Branding Services'],
    experienceList: [
      {
        roleBn: 'প্রিন্সিপাল প্রোডাক্ট ডিজাইনার — পদ্মা ফিন্যান্সিয়াল সিস্টেমস',
        roleEn: 'Principal Product Designer at Padma Financial Systems',
        period: '2023 - Present',
      },
      {
        roleBn: 'টপ রেটেড প্লাস UI/UX ডিজাইনার — DownWorksUp',
        roleEn: 'Top Rated Plus UI/UX Designer at DownWorksUp',
        period: '2021 - Present',
      },
      {
        roleBn: 'লিড ডিজাইন সিস্টেম আর্কিটেক্ট — শাপলা ফিনটেক',
        roleEn: 'Lead Design Systems Architect at Shapla FinTech',
        period: '2019 - 2023',
      },
    ],
    education: {
      schoolBn: 'ঢাকা বিশ্ববিদ্যালয় (চারুকলা অনুষদ)',
      schoolEn: 'University of Dhaka (Faculty of Fine Arts)',
      degreeBn: 'গ্রাফিক ও প্রোডাক্ট ডিজাইন, ২০১৮',
      degreeEn: 'B.F.A in Graphic & Product Design, 2018',
    },
    tools: ['Figma', 'Adobe Photoshop', 'Adobe Illustrator', 'Design Systems', 'Prototyping', 'UX Research'],
    colorHexes: ['#006A4E', '#C69C4B', '#004432', '#FFFFFF'],
    workGallery: [
      {
        id: 'w_maya_1',
        titleBn: 'পদ্মা ট্রেজারি ও ক্যাশফ্লো ড্যাশবোর্ড',
        titleEn: 'Padma Treasury & Cashflow Workbench',
        summaryBn: '১,৪০০+ ফাইন্যান্স অপারেটরের জন্য মাল্টি-কারেন্সি বিডিটি লেজার ও অ্যাপ্রুভাল ড্যাশবোর্ড।',
        summaryEn: 'Unified multi-entity BDT cash forecasting, approvals, and settlement ledger for 1,400 finance operators.',
        imageUrl: portfolioFintechImg,
        category: 'UI/UX Design',
        colorHex: '#006A4E',
        likes: 318,
        views: 4200,
      },
      {
        id: 'w_maya_2',
        titleBn: 'ক্রিয়েটিভ স্টুডিও ডিজাইন সিস্টেম',
        titleEn: 'Creative Studio Multi-Brand Design System',
        summaryBn: 'টোকেনাইজড Figma কম্পোনেন্ট লাইব্রেরি এবং বাংলা-ইংরেজি টাইপোগ্রাফি গাইড।',
        summaryEn: 'Tokenized Figma component library with seamless Bangla & English typographic architecture.',
        imageUrl: catDesignCreativeImg,
        category: 'UI/UX Design',
        colorHex: '#C69C4B',
        likes: 264,
        views: 3100,
      },
      {
        id: 'w_maya_3',
        titleBn: 'শাপলা মার্চেন্ট মোবাইল অ্যাপ UX',
        titleEn: 'Shapla Merchant Mobile App UX',
        summaryBn: 'দ্রুত বিকাশ ও নগদ পেমেন্ট সেটেলমেন্ট এবং ৩-ধাপের অনবোর্ডিং এক্সপেরিয়েন্স।',
        summaryEn: 'Fast MFS settlement flows and 3-step bilingual merchant onboarding mobile experience.',
        imageUrl: catProductOpsImg,
        category: 'UI/UX Design',
        colorHex: '#004432',
        likes: 192,
        views: 2450,
      },
      {
        id: 'w_maya_4',
        titleBn: 'SaaS ল্যান্ডিং পেজ ও ব্র্যান্ড গাইড',
        titleEn: 'B2B SaaS Landing Page & Visual Language',
        summaryBn: 'উচ্চ কনভার্সন ফোকাসড বিটুবি ল্যান্ডিং পেজ এবং ইন্টারেক্টিভ প্রাইসিং এক্সপেরিয়েন্স।',
        summaryEn: 'High-conversion B2B SaaS marketing site and interactive pricing architecture.',
        imageUrl: heroStudioImg,
        category: 'Landing Page Design',
        colorHex: '#006A4E',
        likes: 229,
        views: 2890,
      },
      {
        id: 'w_maya_5',
        titleBn: 'ডাটা অ্যানালিটিক্স ডার্ক মোড UI',
        titleEn: 'Executive Analytics Dark-Mode Interface',
        summaryBn: 'রিয়েল-টাইম রেভিনিউ ও কোহর্ট অ্যানালিটিক্স ভিজুয়ালাইজেশন ইন্টারফেস।',
        summaryEn: 'Real-time revenue and retention cohort analytics workspace in obsidian-emerald dark mode.',
        imageUrl: catDataAnalyticsImg,
        category: 'UI/UX Design',
        colorHex: '#07130F',
        likes: 185,
        views: 2100,
      },
    ],
  },
  cat_fl_marcus: {
    isPro: true,
    respondsQuickly: true,
    escrowReady: true,
    availabilityType: 'full-time',
    country: 'Bangladesh',
    city: 'Chattogram',
    discoveryCategories: ['Web & Software Dev', 'Website Design', 'Landing Page Design'],
    experienceList: [
      {
        roleBn: 'স্টাফ ফুল-স্ট্যাক ইঞ্জিনিয়ার — স্ট্রাটা টেলিমেট্রি ঢাকা',
        roleEn: 'Staff Full-Stack Engineer at Strata Telemetry Dhaka',
        period: '2022 - Present',
      },
      {
        roleBn: 'সিনিয়র React ও Node.js আর্কিটেক্ট — বেঙ্গল ক্লাউড',
        roleEn: 'Senior React & Node.js Architect at Bengal Cloud Systems',
        period: '2019 - 2022',
      },
    ],
    education: {
      schoolBn: 'চুয়েট (CUET — চট্টগ্রাম প্রকৌশল ও প্রযুক্তি বিশ্ববিদ্যালয়)',
      schoolEn: 'CUET (Chittagong University of Engineering & Technology)',
      degreeBn: 'বি.এসসি ইন কম্পিউটার সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং, ২০১৮',
      degreeEn: 'B.Sc in Computer Science & Engineering, 2018',
    },
    tools: ['React', 'TypeScript', 'Next.js', 'Node.js', 'Tailwind CSS', 'bKash / SSLCommerz API', 'SQL'],
    colorHexes: ['#004432', '#006A4E', '#2563EB', '#0A0C0B'],
    workGallery: [
      {
        id: 'w_marcus_1',
        titleBn: 'ফুল-স্ট্যাক বিডিটি বিলিং ও এসক্রো প্ল্যাটফর্ম',
        titleEn: 'Full-Stack BDT Billing & MFS Escrow Console',
        summaryBn: 'বিকাশ, নগদ ও ব্যাংক সেটেলমেন্ট সহ রিয়েল-টাইম সাবস্ক্রিপশন ও ইনভয়েস সিস্টেম।',
        summaryEn: 'End-to-end subscription, invoice ledger, and webhook reconciliation portal in React + Node.',
        imageUrl: catWebDevImg,
        category: 'Web & Software Dev',
        colorHex: '#004432',
        likes: 412,
        views: 5600,
      },
      {
        id: 'w_marcus_2',
        titleBn: 'চট্টগ্রাম পোর্ট রিয়েল-টাইম ডিসপ্যাচ পোর্টাল',
        titleEn: 'Port Logistics Realtime Dispatch Engine',
        summaryBn: '২১০ মিলিসেকেন্ড লোড টাইম এবং লাইভ শিপমেন্ট ট্র্যাকিং ড্যাশবোর্ড।',
        summaryEn: 'Low-latency live freight tracking and dispatch console built with TypeScript & WebSockets.',
        imageUrl: portfolioFintechImg,
        category: 'Web & Software Dev',
        colorHex: '#006A4E',
        likes: 287,
        views: 3740,
      },
      {
        id: 'w_marcus_3',
        titleBn: 'এন্টারপ্রাইজ SaaS এপিআই ও অ্যানালিটিক্স',
        titleEn: 'Enterprise SaaS API & Telemetry Workbench',
        summaryBn: 'রোল-ভিত্তিক পারমিশন, অডিট লগ এবং হাই-থ্রুপুট REST/GraphQL গেটওয়ে।',
        summaryEn: 'Role-based access control, audit trails, and high-throughput GraphQL API platform.',
        imageUrl: catDataAnalyticsImg,
        category: 'Web & Software Dev',
        colorHex: '#0A0C0B',
        likes: 234,
        views: 2980,
      },
      {
        id: 'w_marcus_4',
        titleBn: 'ই-কমার্স স্টোরফ্রন্ট ও পেমেন্ট ইন্টিগ্রেশন',
        titleEn: 'Next.js E-Commerce Storefront + SSLCommerz',
        summaryBn: '৯৯/১০০ লাইটহাউস স্পিড সহ কাস্টম চেকআউট ও ইনভেন্টরি সিঙ্ক।',
        summaryEn: 'Sub-second Next.js storefront with bKash/SSLCommerz instant checkout and ERP inventory sync.',
        imageUrl: catProductOpsImg,
        category: 'Website Design',
        colorHex: '#C69C4B',
        likes: 198,
        views: 2410,
      },
    ],
  },
  cat_fl_priya: {
    isPro: true,
    respondsQuickly: true,
    escrowReady: true,
    availabilityType: 'freelance',
    country: 'Bangladesh',
    city: 'Sylhet',
    discoveryCategories: ['Data Science & Analytics', 'Web & Software Dev'],
    experienceList: [
      {
        roleBn: 'সিনিয়র ডাটা সিস্টেমস আর্কিটেক্ট — নর্থউইন্ড হেলথ বিডি',
        roleEn: 'Senior Data Systems Architect at Northwind Health BD',
        period: '2022 - Present',
      },
      {
        roleBn: 'বিআই ও অ্যানালিটিক্স ইঞ্জিনিয়ার — সিলেট রিটেইল অ্যানালিটিক্স',
        roleEn: 'BI & Analytics Engineer at Sylhet Retail Analytics',
        period: '2019 - 2022',
      },
    ],
    education: {
      schoolBn: 'শাহজালাল বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় (SUST)',
      schoolEn: 'Shahjalal University of Science & Technology (SUST)',
      degreeBn: 'বি.এসসি ইন পরিসংখ্যান ও ডাটা সায়েন্স, ২০১৯',
      degreeEn: 'B.Sc in Statistics & Data Science, 2019',
    },
    tools: ['Python', 'SQL', 'dbt', 'AWS', 'Analytics', 'PostgreSQL'],
    colorHexes: ['#0D9488', '#006A4E', '#C69C4B', '#1E3A8A'],
    workGallery: [
      {
        id: 'w_priya_1',
        titleBn: 'রেভিনিউ কোহর্ট ও রিটেনশন ডাটা ওয়্যারহাউস',
        titleEn: 'SaaS Revenue Cohort & Retention Warehouse',
        summaryBn: 'BigQuery এবং dbt দিয়ে অটোমেটেড সিএফও রিপোর্টিং এবং মেট্রিক গভর্ন্যান্স।',
        summaryEn: 'Automated revenue, churn, and cohort telemetry pipeline built in dbt and BigQuery.',
        imageUrl: catDataAnalyticsImg,
        category: 'Data Science & Analytics',
        colorHex: '#0D9488',
        likes: 276,
        views: 3480,
      },
      {
        id: 'w_priya_2',
        titleBn: 'সাপ্লাই চেইন ডিমান্ড ফোরকাস্টিং মডেল',
        titleEn: 'Supply Chain ML Demand Forecasting',
        summaryBn: 'পাইথন ও প্রফেট মডেল ব্যবহার করে রিয়েল-টাইম ইনভেন্টরি পূর্বাভাস।',
        summaryEn: 'Python time-series forecasting pipeline cutting retail stockouts by 27%.',
        imageUrl: catWebDevImg,
        category: 'Data Science & Analytics',
        colorHex: '#006A4E',
        likes: 184,
        views: 2190,
      },
      {
        id: 'w_priya_3',
        titleBn: 'এক্সিকিউটিভ বিআই ও ফিনটেক রিপোর্টিং',
        titleEn: 'Executive FinTech BI & KPI Suite',
        summaryBn: 'মাল্টি-ব্রাঞ্চ বিডিটি রেভিনিউ এবং মার্জিন ট্র্যাকিং ইন্টারঅ্যাক্টিভ ড্যাশবোর্ড।',
        summaryEn: 'Multi-branch BDT revenue, fill-rate, and gross margin reporting suite.',
        imageUrl: portfolioFintechImg,
        category: 'Data Science & Analytics',
        colorHex: '#C69C4B',
        likes: 211,
        views: 2630,
      },
    ],
  },
  cat_fl_david: {
    isPro: true,
    respondsQuickly: true,
    escrowReady: true,
    availabilityType: 'both',
    country: 'Bangladesh',
    city: 'Dhaka',
    discoveryCategories: ['Graphic Design', 'Logo Design', 'Branding Services', 'Packaging Design', 'Illustrations', 'Website Design'],
    experienceList: [
      {
        roleBn: 'ব্র্যান্ড আইডেন্টিটি ও ডিজাইন ইঞ্জিনিয়ার — বেঙ্গল রোবোটিক্স',
        roleEn: 'Brand Identity & Design Engineer at Bengal Robotics',
        period: '2021 - Present',
      },
      {
        roleBn: 'ক্রিয়েটিভ ডিরেক্টর — ঢাকা আর্টিসান কালেক্টিভ',
        roleEn: 'Creative Director at Dhaka Artisan Collective',
        period: '2018 - 2021',
      },
    ],
    education: {
      schoolBn: 'নর্থ সাউথ ইউনিভার্সিটি (NSU)',
      schoolEn: 'North South University (NSU)',
      degreeBn: 'মিডিয়া, ব্র্যান্ডিং ও ডিজাইন কমিউনিকেশন, ২০১৮',
      degreeEn: 'B.A. in Media & Visual Communication, 2018',
    },
    tools: ['Adobe Illustrator', 'Adobe Photoshop', 'Figma', 'Adobe After Effects', 'React', 'Tailwind CSS'],
    colorHexes: ['#D92338', '#C69C4B', '#004432', '#0A0C0B'],
    workGallery: [
      {
        id: 'w_david_1',
        titleBn: 'বেঙ্গল রোবোটিক্স সিরিজ-বি রিব্র্যান্ডিং',
        titleEn: 'Bengal Robotics Series-B Brand Identity',
        summaryBn: 'সম্পূর্ণ লোগো সিস্টেম, বাংলা-ইংরেজি টাইপোগ্রাফি এবং কর্পোরেট ব্র্যান্ড বুক।',
        summaryEn: 'Complete visual identity, bilingual typography guidelines, and interactive React marketing site.',
        imageUrl: catDesignCreativeImg,
        category: 'Branding Services',
        colorHex: '#D92338',
        likes: 389,
        views: 4920,
      },
      {
        id: 'w_david_2',
        titleBn: 'ঢাকা আর্টিসান লাক্সারি প্যাকেজিং স্যুট',
        titleEn: 'Dhaka Artisan Luxury Packaging Suite',
        summaryBn: 'পান্না-সবুজ ও সোনালী ফয়েল প্রিন্ট প্যাকেজিং ও প্রোডাক্ট আর্ট ডিরেকশন।',
        summaryEn: 'Emerald and antique-gold foil packaging system crafted for artisanal Bangladesh exports.',
        imageUrl: catProductOpsImg,
        category: 'Packaging Design',
        colorHex: '#C69C4B',
        likes: 342,
        views: 4180,
      },
      {
        id: 'w_david_3',
        titleBn: 'মিনিমাল লোগোফোলিও ২০২৬ কালেকশন',
        titleEn: 'Minimalist Logofolio 2026 Collection',
        summaryBn: 'ফিনটেক, এডটেক ও লাইফস্টাইল স্টার্টআপের জন্য ২০টি সিগনেচার লোগো মার্ক।',
        summaryEn: 'Curated collection of 20 geometric wordmarks and monogram symbols for South Asian startups.',
        imageUrl: heroStudioImg,
        category: 'Logo Design',
        colorHex: '#004432',
        likes: 465,
        views: 6150,
      },
      {
        id: 'w_david_4',
        titleBn: 'এডিটোরিয়াল ইলাস্ট্রেশন ও সোশ্যাল ক্যাম্পেইন',
        titleEn: 'Editorial Illustration & Launch Campaign',
        summaryBn: 'উৎসব ও প্রোডাক্ট লঞ্চের জন্য কাস্টম ভেক্টর ইলাস্ট্রেশন ও সোশ্যাল কিট।',
        summaryEn: 'Bespoke vector illustrations and multi-channel social media launch visuals.',
        imageUrl: catMarketingStrategyImg,
        category: 'Illustrations',
        colorHex: '#D92338',
        likes: 291,
        views: 3370,
      },
    ],
  },
  cat_fl_claire: {
    isPro: false,
    respondsQuickly: true,
    escrowReady: true,
    availabilityType: 'freelance',
    country: 'Bangladesh',
    city: 'Rajshahi',
    discoveryCategories: ['Writing & Documentation', 'Marketing & Strategy'],
    experienceList: [
      {
        roleBn: 'টেকনিক্যাল ডকুমেন্টেশন লিড — ক্লিয়ারসেটল পে',
        roleEn: 'Technical Documentation Lead at Clearsettle Pay',
        period: '2022 - Present',
      },
      {
        roleBn: 'ডেভেলপার অ্যাডভোকেট ও UX রাইটার — পদ্মা ক্লাউড বিডি',
        roleEn: 'Developer Advocate & UX Writer at Padma Cloud BD',
        period: '2020 - 2022',
      },
    ],
    education: {
      schoolBn: 'রাজশাহী বিশ্ববিদ্যালয় (RU)',
      schoolEn: 'University of Rajshahi',
      degreeBn: 'ইংরেজি সাহিত্য ও টেকনিক্যাল কমিউনিকেশন, ২০২০',
      degreeEn: 'B.A. (Hons) in English & Technical Communication, 2020',
    },
    tools: ['Technical Writing', 'TypeScript', 'SEO', 'Product Strategy', 'Figma'],
    colorHexes: ['#C69C4B', '#006A4E', '#6B7280'],
    workGallery: [
      {
        id: 'w_claire_1',
        titleBn: 'পেমেন্ট গেটওয়ে SDK ডকুমেন্টেশন পোর্টাল',
        titleEn: 'MFS & Card Payment SDK Docs Portal',
        summaryBn: 'বিকাশ ও কার্ড এপিআই ইন্টিগ্রেশন গাইড, যা ডেভেলপার সাপোর্ট টিকিট ৩৮% কমিয়েছে।',
        summaryEn: 'Interactive OpenAPI & MDX developer quickstarts reducing onboarding support tickets by 38%.',
        imageUrl: catWritingDocsImg,
        category: 'Writing & Documentation',
        colorHex: '#C69C4B',
        likes: 174,
        views: 2150,
      },
      {
        id: 'w_claire_2',
        titleBn: 'এন্টারপ্রাইজ সিকিউরিটি হোয়াইটপেপার',
        titleEn: 'Enterprise Cloud Security Whitepaper',
        summaryBn: 'ব্যাংক ও ফিনটেক অডিটের জন্য কমপ্লায়েন্স প্লেবুক ও টেকনিক্যাল কপি।',
        summaryEn: 'Compliance architecture playbook and executive whitepaper for financial cloud teams.',
        imageUrl: catWebDevImg,
        category: 'Writing & Documentation',
        colorHex: '#006A4E',
        likes: 142,
        views: 1790,
      },
      {
        id: 'w_claire_3',
        titleBn: 'বাংলা-ইংরেজি প্রোডাক্ট UX মাইক্রোকপি গাইড',
        titleEn: 'Bilingual Product UX Microcopy System',
        summaryBn: 'মোবাইল ফিনটেক অ্যাপের জন্য সহজবোধ্য বাংলা ও ইংরেজি UX কপি স্ট্যান্ডার্ড।',
        summaryEn: 'Clear Bangla and English UX writing system for high-trust digital finance apps.',
        imageUrl: catProductOpsImg,
        category: 'Writing & Documentation',
        colorHex: '#6B7280',
        likes: 158,
        views: 1940,
      },
    ],
  },
  cat_fl_soren: {
    isPro: true,
    respondsQuickly: false,
    escrowReady: true,
    availabilityType: 'freelance',
    country: 'Bangladesh',
    city: 'Khulna',
    discoveryCategories: ['Marketing & Strategy', 'Social Media Design', 'Landing Page Design'],
    experienceList: [
      {
        roleBn: 'বিটুবি গ্রোথ ও এসইও স্ট্র্যাটেজিস্ট — ফিল্ডওয়ার্ক অপস',
        roleEn: 'B2B Growth & SEO Strategist at Fieldwork Ops',
        period: '2021 - Present',
      },
      {
        roleBn: 'পারফরম্যান্স মার্কেটিং লিড — সিলেট ক্লাউড অপস',
        roleEn: 'Performance Marketing Lead at Sylhet Cloud Ops',
        period: '2018 - 2021',
      },
    ],
    education: {
      schoolBn: 'খুলনা বিশ্ববিদ্যালয় (KU)',
      schoolEn: 'Khulna University',
      degreeBn: 'বিবিএ ইন মার্কেটিং ও অ্যানালিটিক্স, ২০১৮',
      degreeEn: 'BBA in Marketing & Digital Analytics, 2018',
    },
    tools: ['SEO', 'Analytics', 'Product Strategy', 'SQL', 'WordPress'],
    colorHexes: ['#D92338', '#006A4E', '#E67E22'],
    workGallery: [
      {
        id: 'w_soren_1',
        titleBn: 'বিটুবি SaaS অর্গানিক এসইও গ্রোথ ইঞ্জিন',
        titleEn: 'B2B SaaS Organic SEO & Demand Funnel',
        summaryBn: '৬ মাসে +১৪০% কোয়ালিফায়েড লিড এবং হাই-ইনটেন্ট ল্যান্ডিং পেজ আর্কিটেকচার।',
        summaryEn: '+140% qualified inbound leads in 6 months via technical SEO and comparison landing pages.',
        imageUrl: catMarketingStrategyImg,
        category: 'Marketing & Strategy',
        colorHex: '#D92338',
        likes: 245,
        views: 3090,
      },
      {
        id: 'w_soren_2',
        titleBn: 'সোশ্যাল মিডিয়া পারফরম্যান্স ক্রিয়েটিভ কিট',
        titleEn: 'Multi-Channel Social Growth Creative Suite',
        summaryBn: 'ফেসবুক, লিংকডইন ও গুগল অ্যাডের জন্য হাই-সিটিআর ক্রিয়েটিভ এবং অ্যাট্রিবিউশন।',
        summaryEn: 'High-CTR social ad creatives paired with GA4 conversion attribution dashboards.',
        imageUrl: catDataAnalyticsImg,
        category: 'Social Media Design',
        colorHex: '#006A4E',
        likes: 189,
        views: 2240,
      },
      {
        id: 'w_soren_3',
        titleBn: 'কনভার্সন রেট অপ্টিমাইজেশন অডিট',
        titleEn: 'E-Commerce CRO & Funnel Audit',
        summaryBn: 'চেকআউট ড্রপ-অফ ৩২% কমিয়ে আনার বিস্তারিত এক্সপেরিমেন্ট রোডম্যাপ।',
        summaryEn: 'Experimentation roadmap cutting mobile checkout drop-off by 32% across BD e-commerce.',
        imageUrl: portfolioFintechImg,
        category: 'Landing Page Design',
        colorHex: '#E67E22',
        likes: 162,
        views: 1980,
      },
    ],
  },
  cat_fl_tasnim: {
    isPro: true,
    respondsQuickly: true,
    escrowReady: true,
    availabilityType: 'both',
    country: 'Bangladesh',
    city: 'Dhaka',
    discoveryCategories: [
      'Graphic Design',
      'Logo Design',
      'Branding Services',
      'Social Media Design',
      'Packaging Design',
      'Illustrations',
    ],
    experienceList: [
      {
        roleBn: 'সিনিয়র গ্রাফিক ও ব্র্যান্ড ডিজাইনার — হেরিটেজ ক্রাফট স্টুডিও',
        roleEn: 'Senior Graphic & Brand Designer at Heritage Craft Studio',
        period: '2022 - Present',
      },
      {
        roleBn: 'ভিজ্যুয়াল ও সোশ্যাল মিডিয়া ডিজাইনার — দেশি মার্ট বাংলাদেশ',
        roleEn: 'Visual & Social Media Designer at Deshi Mart BD',
        period: '2019 - 2022',
      },
    ],
    education: {
      schoolBn: 'ঢাকা বিশ্ববিদ্যালয় (গ্রাফিক ডিজাইন বিভাগ, চারুকলা)',
      schoolEn: 'University of Dhaka (Dept. of Graphic Design, Fine Arts)',
      degreeBn: 'বি.এফ.এ (অনার্স) ইন গ্রাফিক ডিজাইন, ২০১৯',
      degreeEn: 'B.F.A. (Hons) in Graphic Design, 2019',
    },
    tools: [
      'Adobe Illustrator',
      'Adobe Photoshop',
      'Graphic Design',
      'Logo Design',
      'Figma',
      'Canva',
      'Adobe InDesign',
    ],
    colorHexes: ['#006A4E', '#C69C4B', '#D92338', '#9333EA'],
    workGallery: [
      {
        id: 'w_tasnim_1',
        titleBn: 'হেরিটেজ টি ও অর্গানিক প্যাকেজিং ডিজাইন',
        titleEn: 'Heritage Tea & Organic Packaging Visual Identity',
        summaryBn: 'প্রিন্ট-রেডি ডাইলাইন, পান্না-সোনালী ফয়েল লোগো এবং প্রোডাক্ট ব্র্যান্ড গাইড।',
        summaryEn: 'Print-ready die-lines, emerald-gold foil emblem, and full brand identity guidelines.',
        imageUrl: catDesignCreativeImg,
        category: 'Graphic Design',
        colorHex: '#006A4E',
        likes: 412,
        views: 5280,
      },
      {
        id: 'w_tasnim_2',
        titleBn: 'মিনিমাল বাংলা ও ইংরেজি লোগো কালেকশন',
        titleEn: 'Signature Bilingual Logo & Monogram Suite',
        summaryBn: 'স্টার্টআপ ও ফ্যাশন ব্র্যান্ডের জন্য কাস্টম ভেক্টর লোগো এবং টাইপোগ্রাফি মার্ক।',
        summaryEn: 'Custom vector logos, monograms, and bilingual typography marks for modern startups.',
        imageUrl: heroStudioImg,
        category: 'Logo Design',
        colorHex: '#C69C4B',
        likes: 356,
        views: 4410,
      },
      {
        id: 'w_tasnim_3',
        titleBn: 'ই-কমার্স উৎসব সোশ্যাল মিডিয়া ক্যাম্পেইন',
        titleEn: 'High-CTR Social Media Ad & Carousel Kit',
        summaryBn: 'ফেসবুক ও ইনস্টাগ্রাম ক্যাম্পেইনের জন্য ৩০+ এডিটেবল পোস্টার ও ব্যানার টেমপ্লেট।',
        summaryEn: '30+ conversion-focused Facebook & Instagram campaign posters and ad banners.',
        imageUrl: catMarketingStrategyImg,
        category: 'Social Media Design',
        colorHex: '#D92338',
        likes: 298,
        views: 3690,
      },
      {
        id: 'w_tasnim_4',
        titleBn: 'বোটানিক্যাল ভেক্টর ইলাস্ট্রেশন ও প্রিন্ট পোস্টার',
        titleEn: 'Botanical Vector Illustration & Print Poster',
        summaryBn: 'অ্যাডোবি ইলাস্ট্রেটরে তৈরি কাস্টম ভেক্টর আর্টওয়ার্ক ও ব্রোশিওর লেআউট।',
        summaryEn: 'Bespoke vector illustrations and print brochure layouts created in Adobe Illustrator.',
        imageUrl: catProductOpsImg,
        category: 'Illustrations',
        colorHex: '#9333EA',
        likes: 264,
        views: 3120,
      },
    ],
  },
};

export function getFallbackDiscoveryMeta(
  flId: string,
  category: string,
  location: string,
  skills: string[]
): FreelancerDiscoveryMeta {
  const existing = FREELANCER_DISCOVERY_META[flId];
  if (existing) return existing;

  const [cityPart = 'Dhaka', countryPart = 'Bangladesh'] = location.split(',').map((s) => s.trim());
  const mappedCategories =
    category === 'Design & Creative'
      ? ['Graphic Design', 'UI/UX Design', 'Logo Design', 'Branding Services']
      : category === 'Web & Software Dev'
        ? ['Web & Software Dev', 'Website Design']
        : [category];

  return {
    isPro: true,
    respondsQuickly: true,
    escrowReady: true,
    availabilityType: 'both',
    country: countryPart || 'Bangladesh',
    city: cityPart || 'Dhaka',
    discoveryCategories: mappedCategories,
    experienceList: [
      {
        roleBn: 'ভেরিফায়েড প্রো ফ্রিল্যান্সার — DownWorksUp',
        roleEn: 'Verified Specialist on DownWorksUp',
        period: '2024 - Present',
      },
    ],
    education: {
      schoolBn: 'স্বীকৃত বিশ্ববিদ্যালয় / প্রফেশনাল সার্টিফিকেশন',
      schoolEn: 'Accredited University / Professional Certification',
      degreeBn: 'প্রফেশনাল স্পেশালাইজেশন',
      degreeEn: 'Professional Specialization',
    },
    tools: skills.length > 0 ? skills : ['Figma', 'React'],
    colorHexes: ['#006A4E', '#C69C4B'],
    workGallery: [
      {
        id: `w_${flId}_1`,
        titleBn: 'ফিচার্ড প্রজেক্ট শোকেস',
        titleEn: 'Featured Project Showcase',
        summaryBn: 'ক্লায়েন্ট প্রজেক্ট ও প্রোডাকশন ডেলিভারেবল।',
        summaryEn: 'Production client project and delivered work.',
        imageUrl: portfolioFintechImg,
        category: mappedCategories[0] || 'Web & Software Dev',
        colorHex: '#006A4E',
        likes: 94,
        views: 1240,
      },
      {
        id: `w_${flId}_2`,
        titleBn: 'ডিজিটাল প্রোডাক্ট আর্কিটেকচার',
        titleEn: 'Digital Product Architecture',
        summaryBn: 'আধুনিক ও রেসপনসিভ প্রজেক্ট ডেলিভারি।',
        summaryEn: 'Modern responsive digital delivery.',
        imageUrl: catWebDevImg,
        category: mappedCategories[0] || 'Web & Software Dev',
        colorHex: '#C69C4B',
        likes: 78,
        views: 960,
      },
    ],
  };
}

export interface CreativeServicePackage {
  id: string;
  titleBn: string;
  titleEn: string;
  fromPriceBdt: number;
  descriptionBn: string;
  descriptionEn: string;
  deliveryKey: 'lt_week' | '1_2_weeks' | 'within_month';
  deliveryBn: string;
  deliveryEn: string;
  conceptsBn: string;
  conceptsEn: string;
  thumbnails: [string, string, string];
  category: string;
  tools: string[];
  colorHex: string;
  experienceLevel: ExperienceLevel;
  escrowReady: boolean;
  respondsQuickly: boolean;
  creator: {
    freelancerId: string;
    name: string;
    avatarUrl: string;
    isPro: boolean;
    completedProjects: number;
    location: string;
    country: string;
    city: string;
  };
}

export const DISCOVERY_SERVICES: CreativeServicePackage[] = [
  {
    id: 'srv_mvp_uiux',
    titleBn: 'মোবাইল অ্যাপ ও SaaS MVP UI/UX ডিজাইন',
    titleEn: 'Mobile App & SaaS MVP UI/UX Design',
    fromPriceBdt: 38000,
    descriptionBn:
      'নতুন অ্যাপ লঞ্চ বা বিদ্যমান প্রোডাক্ট রিরাইটের জন্য সম্পূর্ণ Figma ডিজাইন সিস্টেম ও ক্লিকেবল প্রোটোটাইপ।',
    descriptionEn:
      'Whether launching a new MVP or upgrading an existing product, get a tokenized Figma library and clickable prototype.',
    deliveryKey: 'within_month',
    deliveryBn: '১ মাসের মধ্যে',
    deliveryEn: 'Within 1 month',
    conceptsBn: '২টি কনসেপ্ট, ৫টি রিভিশন',
    conceptsEn: '2 concepts, 5 revisions',
    thumbnails: [portfolioFintechImg, catDesignCreativeImg, catProductOpsImg],
    category: 'UI/UX Design',
    tools: ['Figma', 'Design Systems', 'Prototyping'],
    colorHex: '#006A4E',
    experienceLevel: 'expert',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_maya',
      name: 'Maya Rahman',
      avatarUrl: avatarMayaImg,
      isPro: true,
      completedProjects: 142,
      location: 'Dhaka, Bangladesh',
      country: 'Bangladesh',
      city: 'Dhaka',
    },
  },
  {
    id: 'srv_logo_brand',
    titleBn: 'বিজনেস লোগো ও আধুনিক ব্র্যান্ড আইডেন্টিটি',
    titleEn: 'Signature Logo & Brand Identity Kit',
    fromPriceBdt: 14500,
    descriptionBn:
      'একটি স্মরণীয় ও পেশাদার লোগোর সাথে কালার প্যালেট, বাংলা-ইংরেজি ফন্ট গাইড ও প্রিন্ট-রেডি ফাইল।',
    descriptionEn:
      'Clean minimalist logo concepts paired with typography guidelines, color palette, and print/web source files.',
    deliveryKey: 'lt_week',
    deliveryBn: '১ সপ্তাহের কম সময়ে',
    deliveryEn: 'Less than a week',
    conceptsBn: '৩টি কনসেপ্ট, ৫টি রিভিশন',
    conceptsEn: '3 concepts, 5 revisions',
    thumbnails: [catDesignCreativeImg, heroStudioImg, catProductOpsImg],
    category: 'Logo Design',
    tools: ['Adobe Illustrator', 'Adobe Photoshop', 'Figma'],
    colorHex: '#D92338',
    experienceLevel: 'expert',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_david',
      name: 'Rafiqul Islam',
      avatarUrl: avatarDavidImg,
      isPro: true,
      completedProjects: 118,
      location: 'Dhaka, Bangladesh',
      country: 'Bangladesh',
      city: 'Dhaka',
    },
  },
  {
    id: 'srv_fullstack_web',
    titleBn: 'React + Next.js ফুল-স্ট্যাক ওয়েব অ্যাপ্লিকেশন',
    titleEn: 'Full-Stack React & Next.js Web App + MFS',
    fromPriceBdt: 55000,
    descriptionBn:
      'বিকাশ/নগদ/SSLCommerz পেমেন্ট গেটওয়ে ও অ্যাডমিন প্যানেল সহ দ্রুতগতির রেসপনসিভ ওয়েব অ্যাপ।',
    descriptionEn:
      'Production-ready TypeScript web application with bKash/SSLCommerz checkout, auth, and admin dashboard.',
    deliveryKey: '1_2_weeks',
    deliveryBn: '১-২ সপ্তাহে',
    deliveryEn: 'Within 1-2 weeks',
    conceptsBn: 'সম্পূর্ণ সোর্স কোড ও ডিপ্লয়মেন্ট',
    conceptsEn: 'Full source code & deployment',
    thumbnails: [catWebDevImg, portfolioFintechImg, catDataAnalyticsImg],
    category: 'Web & Software Dev',
    tools: ['React', 'TypeScript', 'Next.js', 'Node.js', 'bKash / SSLCommerz API'],
    colorHex: '#004432',
    experienceLevel: 'expert',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_marcus',
      name: 'Tanvir Ahmed',
      avatarUrl: avatarMarcusImg,
      isPro: true,
      completedProjects: 164,
      location: 'Chattogram, Bangladesh',
      country: 'Bangladesh',
      city: 'Chattogram',
    },
  },
  {
    id: 'srv_packaging',
    titleBn: 'প্রিমিয়াম প্রোডাক্ট প্যাকেজিং ও লেবেল ডিজাইন',
    titleEn: 'Premium Packaging & Retail Label Design',
    fromPriceBdt: 22000,
    descriptionBn:
      'খাদ্য, কসমেটিক্স বা ই-কমার্স পণ্যের জন্য ডাই-লাইন, ৩ডি মকআপ এবং প্রিন্ট-রেডি প্যাকেজিং স্যুট।',
    descriptionEn:
      'Shelf-ready box, pouch, and bottle packaging with print dielines and photorealistic 3D mockups.',
    deliveryKey: '1_2_weeks',
    deliveryBn: '১-২ সপ্তাহে',
    deliveryEn: 'Within 1-2 weeks',
    conceptsBn: '৩টি কনসেপ্ট, ৫টি রিভিশন',
    conceptsEn: '3 concepts, 5 revisions',
    thumbnails: [catProductOpsImg, catDesignCreativeImg, heroStudioImg],
    category: 'Packaging Design',
    tools: ['Adobe Illustrator', 'Adobe Photoshop'],
    colorHex: '#C69C4B',
    experienceLevel: 'expert',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_david',
      name: 'Rafiqul Islam',
      avatarUrl: avatarDavidImg,
      isPro: true,
      completedProjects: 96,
      location: 'Dhaka, Bangladesh',
      country: 'Bangladesh',
      city: 'Dhaka',
    },
  },
  {
    id: 'srv_data_bi',
    titleBn: 'এক্সিকিউটিভ ডাটা ওয়্যারহাউস ও BI ড্যাশবোর্ড',
    titleEn: 'Executive BI Dashboard & dbt Pipeline',
    fromPriceBdt: 42000,
    descriptionBn:
      'বিক্রয়, ক্যাশফ্লো ও কাস্টমার রিটেনশন ট্র্যাকিংয়ের জন্য অটোমেটেড SQL/dbt পাইপলাইন ও লাইভ ড্যাশবোর্ড।',
    descriptionEn:
      'Replace messy spreadsheets with automated SQL/dbt models and real-time revenue & cohort dashboards.',
    deliveryKey: '1_2_weeks',
    deliveryBn: '১-২ সপ্তাহে',
    deliveryEn: 'Within 1-2 weeks',
    conceptsBn: 'সম্পূর্ণ মেট্রিক ডকুমেন্টেশন',
    conceptsEn: 'Full metrics glossary & handoff',
    thumbnails: [catDataAnalyticsImg, portfolioFintechImg, catWebDevImg],
    category: 'Data Science & Analytics',
    tools: ['Python', 'SQL', 'dbt'],
    colorHex: '#0D9488',
    experienceLevel: 'expert',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_priya',
      name: 'Farhana Chowdhury',
      avatarUrl: avatarPriyaImg,
      isPro: true,
      completedProjects: 83,
      location: 'Sylhet, Bangladesh',
      country: 'Bangladesh',
      city: 'Sylhet',
    },
  },
  {
    id: 'srv_social_kit',
    titleBn: 'সোশ্যাল মিডিয়া ক্যাম্পেইন ও অ্যাড ক্রিয়েটিভ প্যাক',
    titleEn: 'Social Media Launch & Ad Creative Pack',
    fromPriceBdt: 12000,
    descriptionBn:
      'ফেসবুক, ইনস্টাগ্রাম ও লিংকডইনের জন্য ২০টি হাই-কনভার্সন পোস্ট, স্টোরি টেমপ্লেট ও অ্যাড ব্যানার।',
    descriptionEn:
      '20 high-CTR Facebook, Instagram, and LinkedIn campaign visuals with editable brand templates.',
    deliveryKey: 'lt_week',
    deliveryBn: '১ সপ্তাহের কম সময়ে',
    deliveryEn: 'Less than a week',
    conceptsBn: '২০টি পোস্ট, ৩টি রিভিশন',
    conceptsEn: '20 visuals, 3 revisions',
    thumbnails: [catMarketingStrategyImg, catDesignCreativeImg, catProductOpsImg],
    category: 'Social Media Design',
    tools: ['Figma', 'Adobe Photoshop', 'SEO'],
    colorHex: '#D92338',
    experienceLevel: 'intermediate',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_soren',
      name: 'Sajjad Hossain',
      avatarUrl: avatarSajjadImg,
      isPro: true,
      completedProjects: 71,
      location: 'Khulna, Bangladesh',
      country: 'Bangladesh',
      city: 'Khulna',
    },
  },
  {
    id: 'srv_tech_docs',
    titleBn: 'API ডকুমেন্টেশন ও ডেভেলপার কুইকস্টার্ট গাইড',
    titleEn: 'API Reference Docs & SDK Quickstart Guide',
    fromPriceBdt: 18000,
    descriptionBn:
      'ফিনটেক ও SaaS টিমের জন্য OpenAPI রেফারেন্স, ওয়েবহুক টিউটোরিয়াল এবং দ্বিভাষিক হেল্প সেন্টার।',
    descriptionEn:
      'Developer-ready OpenAPI docs, webhook verification tutorials, and bilingual onboarding guides.',
    deliveryKey: 'lt_week',
    deliveryBn: '১ সপ্তাহের কম সময়ে',
    deliveryEn: 'Less than a week',
    conceptsBn: 'Git/MDX রেডি, ৪টি রিভিশন',
    conceptsEn: 'Git/MDX ready, 4 revisions',
    thumbnails: [catWritingDocsImg, catWebDevImg, catProductOpsImg],
    category: 'Writing & Documentation',
    tools: ['Technical Writing', 'TypeScript', 'SEO'],
    colorHex: '#C69C4B',
    experienceLevel: 'intermediate',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_claire',
      name: 'Nusrat Jahan',
      avatarUrl: avatarNusratImg,
      isPro: false,
      completedProjects: 59,
      location: 'Rajshahi, Bangladesh',
      country: 'Bangladesh',
      city: 'Rajshahi',
    },
  },
  {
    id: 'srv_landing_page',
    titleBn: 'হাই-কনভার্সন ল্যান্ডিং পেজ ডিজাইন ও কোডিং',
    titleEn: 'High-Conversion Landing Page Design + Code',
    fromPriceBdt: 24000,
    descriptionBn:
      'স্টার্টআপ বা এজেন্সির জন্য Figma ডিজাইন এবং পিক্সেল-পারফেক্ট React + Tailwind CSS কোডিং।',
    descriptionEn:
      'Custom responsive landing page designed in Figma and shipped in clean React + Tailwind CSS.',
    deliveryKey: 'lt_week',
    deliveryBn: '১ সপ্তাহের কম সময়ে',
    deliveryEn: 'Less than a week',
    conceptsBn: '২টি লেআউট, ৫টি রিভিশন',
    conceptsEn: '2 concepts, 5 revisions',
    thumbnails: [heroStudioImg, catWebDevImg, portfolioFintechImg],
    category: 'Landing Page Design',
    tools: ['Figma', 'React', 'Tailwind CSS'],
    colorHex: '#006A4E',
    experienceLevel: 'expert',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_maya',
      name: 'Tasnim Akter',
      avatarUrl: avatarTasnimImg,
      isPro: true,
      completedProjects: 89,
      location: 'Dhaka, Bangladesh',
      country: 'Bangladesh',
      city: 'Dhaka',
    },
  },
  {
    id: 'srv_seo_growth',
    titleBn: 'কমপ্লিট টেকনিক্যাল এসইও ও B2B গ্রোথ অডিট',
    titleEn: 'Complete Technical SEO & B2B Growth Audit',
    fromPriceBdt: 19500,
    descriptionBn:
      'কীওয়ার্ড আর্কিটেকচার, কোর ওয়েব ভাইটালস ফিক্স এবং GA4 কনভার্সন ট্র্যাকিং সেটআপ।',
    descriptionEn:
      'High-intent keyword roadmap, Core Web Vitals optimization, and GA4 pipeline attribution setup.',
    deliveryKey: '1_2_weeks',
    deliveryBn: '১-২ সপ্তাহে',
    deliveryEn: 'Within 1-2 weeks',
    conceptsBn: '৯০-দিনের অ্যাকশন প্ল্যান',
    conceptsEn: '90-day growth roadmap',
    thumbnails: [catMarketingStrategyImg, catDataAnalyticsImg, catWritingDocsImg],
    category: 'Marketing & Strategy',
    tools: ['SEO', 'Analytics', 'WordPress'],
    colorHex: '#E67E22',
    experienceLevel: 'expert',
    escrowReady: true,
    respondsQuickly: false,
    creator: {
      freelancerId: 'cat_fl_soren',
      name: 'Sajjad Hossain',
      avatarUrl: avatarSajjadImg,
      isPro: true,
      completedProjects: 64,
      location: 'Khulna, Bangladesh',
      country: 'Bangladesh',
      city: 'Khulna',
    },
  },
  {
    id: 'srv_branding_complete',
    titleBn: 'কমপ্লিট কর্পোরেট ব্র্যান্ডিং ও পিচ ডেক স্যুট',
    titleEn: 'Complete Corporate Branding & Pitch Deck',
    fromPriceBdt: 48000,
    descriptionBn:
      'ইনভেস্টর পিচ ডেক, ব্র্যান্ড স্ট্র্যাটেজি বুক, স্টেশনারি এবং সোশ্যাল মিডিয়া কিট এক প্যাকেজে।',
    descriptionEn:
      'End-to-end brand book, investor pitch deck, stationery suite, and digital launch assets.',
    deliveryKey: 'within_month',
    deliveryBn: '১ মাসের মধ্যে',
    deliveryEn: 'Within 1 month',
    conceptsBn: '৫টি কনসেপ্ট, ১০টি রিভিশন',
    conceptsEn: '5 concepts, 10 revisions',
    thumbnails: [catDesignCreativeImg, catProductOpsImg, portfolioFintechImg],
    category: 'Branding Services',
    tools: ['Adobe Illustrator', 'Figma', 'Adobe Photoshop'],
    colorHex: '#004432',
    experienceLevel: 'expert',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_david',
      name: 'Arifuzzaman Khan',
      avatarUrl: avatarArifImg,
      isPro: true,
      completedProjects: 105,
      location: 'Dhaka, Bangladesh',
      country: 'Bangladesh',
      city: 'Dhaka',
    },
  },
  {
    id: 'srv_devops_cloud',
    titleBn: 'AWS ক্লাউড আর্কিটেকচার ও CI/CD অটোমেশন',
    titleEn: 'AWS Cloud Infrastructure & CI/CD Setup',
    fromPriceBdt: 34000,
    descriptionBn:
      'জিরো-ডাউনটাইম ডিপ্লয়মেন্ট, অটো-স্কেলিং এবং সিকিউরিটি হার্ডেনিং সহ সম্পূর্ণ ক্লাউড সেটআপ।',
    descriptionEn:
      'Zero-downtime GitHub Actions pipelines, Docker/AWS auto-scaling, and SSL security hardening.',
    deliveryKey: '1_2_weeks',
    deliveryBn: '১-২ সপ্তাহে',
    deliveryEn: 'Within 1-2 weeks',
    conceptsBn: 'মনিটরিং ও ব্যাকআপ অটোমেশন',
    conceptsEn: 'Monitoring & automated backups',
    thumbnails: [catWebDevImg, catDataAnalyticsImg, heroStudioImg],
    category: 'Web & Software Dev',
    tools: ['Node.js', 'TypeScript', 'Python'],
    colorHex: '#1E3A8A',
    experienceLevel: 'expert',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_marcus',
      name: 'Kamrul Hasan',
      avatarUrl: avatarKamrulImg,
      isPro: true,
      completedProjects: 77,
      location: 'Dhaka, Bangladesh',
      country: 'Bangladesh',
      city: 'Dhaka',
    },
  },
  {
    id: 'srv_custom_illustration',
    titleBn: 'কাস্টম এডিটোরিয়াল ও ব্র্যান্ড ইলাস্ট্রেশন',
    titleEn: 'Custom Editorial & Vector Brand Illustrations',
    fromPriceBdt: 16500,
    descriptionBn:
      'ওয়েবসাইট, অ্যাপ অনবোর্ডিং ও প্রিন্ট ক্যাম্পেইনের জন্য মৌলিক ভেক্টর ইলাস্ট্রেশন স্যুট।',
    descriptionEn:
      'Original vector illustrations crafted for app onboarding, editorial articles, and brand storytelling.',
    deliveryKey: 'lt_week',
    deliveryBn: '১ সপ্তাহের কম সময়ে',
    deliveryEn: 'Less than a week',
    conceptsBn: '৩টি স্কেচ, ৪টি রিভিশন',
    conceptsEn: '3 sketches, 4 revisions',
    thumbnails: [catDesignCreativeImg, catMarketingStrategyImg, catWritingDocsImg],
    category: 'Illustrations',
    tools: ['Adobe Illustrator', 'Adobe Photoshop', 'Adobe After Effects'],
    colorHex: '#9333EA',
    experienceLevel: 'intermediate',
    escrowReady: true,
    respondsQuickly: true,
    creator: {
      freelancerId: 'cat_fl_priya',
      name: 'Samira Karim',
      avatarUrl: avatarSamiraImg,
      isPro: true,
      completedProjects: 68,
      location: 'Sylhet, Bangladesh',
      country: 'Bangladesh',
      city: 'Sylhet',
    },
  },
];

export interface DiscoveryProjectItem {
  id: string;
  titleBn: string;
  titleEn: string;
  summaryBn: string;
  summaryEn: string;
  imageUrl: string;
  freelancerId: string;
  ownerName: string;
  ownerAvatar: string;
  isPro: boolean;
  likes: number;
  views: number;
  category: string;
  tools: string[];
  colorHex: string;
  country: string;
  city: string;
  availabilityType: 'full-time' | 'freelance' | 'both';
}

export const DISCOVERY_PROJECTS: DiscoveryProjectItem[] = [
  {
    id: 'prj_01',
    titleBn: 'পদ্মা ট্রেজারি ও ক্যাশফ্লো ওয়ার্কবেঞ্চ',
    titleEn: 'Padma Treasury & Cashflow Workbench',
    summaryBn: 'বাংলাদেশের কর্পোরেট ফাইন্যান্স টিমের জন্য মাল্টি-ব্যাংক সেটেলমেন্ট এবং রিয়েল-টাইম লেজার UX।',
    summaryEn: 'Multi-bank BDT settlement ledger and real-time cash forecasting interface.',
    imageUrl: portfolioFintechImg,
    freelancerId: 'cat_fl_maya',
    ownerName: 'Maya Rahman',
    ownerAvatar: avatarMayaImg,
    isPro: true,
    likes: 342,
    views: 4820,
    category: 'UI/UX Design',
    tools: ['Figma', 'Design Systems'],
    colorHex: '#006A4E',
    country: 'Bangladesh',
    city: 'Dhaka',
    availabilityType: 'both',
  },
  {
    id: 'prj_02',
    titleBn: 'স্ট্রাটা বিলিং ও বিকাশ এসক্রো প্ল্যাটফর্ম',
    titleEn: 'Strata Billing & bKash Escrow Engine',
    summaryBn: 'React, TypeScript ও Node.js দিয়ে নির্মিত হাই-ভলিউম পেমেন্ট রিকনসিলিয়েশন সিস্টেম।',
    summaryEn: 'High-volume React & Node.js billing console with automated bKash/SSLCommerz reconciliation.',
    imageUrl: catWebDevImg,
    freelancerId: 'cat_fl_marcus',
    ownerName: 'Tanvir Ahmed',
    ownerAvatar: avatarMarcusImg,
    isPro: true,
    likes: 418,
    views: 5910,
    category: 'Web & Software Dev',
    tools: ['React', 'TypeScript', 'Node.js', 'bKash / SSLCommerz API'],
    colorHex: '#004432',
    country: 'Bangladesh',
    city: 'Chattogram',
    availabilityType: 'full-time',
  },
  {
    id: 'prj_03',
    titleBn: 'বেঙ্গল রোবোটিক্স ব্র্যান্ড আইডেন্টিটি ২০২৬',
    titleEn: 'Bengal Robotics Brand Identity 2026',
    summaryBn: 'অ্যান্টিক গোল্ড, এমারেল্ড ও ক্রিমসন অ্যাকসেন্টে নির্মিত ইন্ডাস্ট্রিয়াল ভিজুয়াল সিস্টেম।',
    summaryEn: 'Editorial industrial brand identity, bilingual typography, and digital launch campaign.',
    imageUrl: catDesignCreativeImg,
    freelancerId: 'cat_fl_david',
    ownerName: 'Rafiqul Islam',
    ownerAvatar: avatarDavidImg,
    isPro: true,
    likes: 389,
    views: 5120,
    category: 'Branding Services',
    tools: ['Adobe Illustrator', 'Adobe Photoshop', 'Figma'],
    colorHex: '#D92338',
    country: 'Bangladesh',
    city: 'Dhaka',
    availabilityType: 'both',
  },
  {
    id: 'prj_04',
    titleBn: 'SaaS রেভিনিউ কোহর্ট ও AI অ্যানালিটিক্স',
    titleEn: 'SaaS Revenue Cohort & AI Analytics Suite',
    summaryBn: 'BigQuery, dbt ও Python ভিত্তিক এক্সিকিউটিভ মেট্রিক্স ও পূর্বাভাস প্ল্যাটফর্ম।',
    summaryEn: 'Executive revenue semantic model and retention telemetry built with dbt and Python.',
    imageUrl: catDataAnalyticsImg,
    freelancerId: 'cat_fl_priya',
    ownerName: 'Farhana Chowdhury',
    ownerAvatar: avatarPriyaImg,
    isPro: true,
    likes: 276,
    views: 3640,
    category: 'Data Science & Analytics',
    tools: ['Python', 'SQL', 'dbt'],
    colorHex: '#0D9488',
    country: 'Bangladesh',
    city: 'Sylhet',
    availabilityType: 'freelance',
  },
  {
    id: 'prj_05',
    titleBn: 'ঢাকা আর্টিসান লাক্সারি প্যাকেজিং কালেকশন',
    titleEn: 'Dhaka Artisan Luxury Packaging Suite',
    summaryBn: 'রপ্তানিযোগ্য পণ্যের জন্য সোনালী ফয়েল ও মিনিমালিস্ট বক্স প্যাকেজিং ডিজাইন।',
    summaryEn: 'Export-grade packaging architecture combining warm ivory stock and champagne-gold foil.',
    imageUrl: catProductOpsImg,
    freelancerId: 'cat_fl_david',
    ownerName: 'Rafiqul Islam',
    ownerAvatar: avatarDavidImg,
    isPro: true,
    likes: 314,
    views: 4050,
    category: 'Packaging Design',
    tools: ['Adobe Illustrator', 'Adobe Photoshop'],
    colorHex: '#C69C4B',
    country: 'Bangladesh',
    city: 'Dhaka',
    availabilityType: 'both',
  },
  {
    id: 'prj_06',
    titleBn: 'B2B গ্রোথ ও সোশ্যাল মিডিয়া লঞ্চ সিস্টেম',
    titleEn: 'B2B Growth & Multi-Channel Launch System',
    summaryBn: 'সার্চ অ্যাকুইজিশন, ল্যান্ডিং পেজ এবং হাই-সিটিআর অ্যাড ক্রিয়েটিভ ফানেল।',
    summaryEn: 'High-intent SEO content architecture paired with performance social launch assets.',
    imageUrl: catMarketingStrategyImg,
    freelancerId: 'cat_fl_soren',
    ownerName: 'Sajjad Hossain',
    ownerAvatar: avatarSajjadImg,
    isPro: true,
    likes: 238,
    views: 2980,
    category: 'Marketing & Strategy',
    tools: ['SEO', 'Analytics'],
    colorHex: '#E67E22',
    country: 'Bangladesh',
    city: 'Khulna',
    availabilityType: 'freelance',
  },
  {
    id: 'prj_07',
    titleBn: 'ক্লিয়ারসেটল পেমেন্ট SDK ডকুমেন্টেশন',
    titleEn: 'Clearsettle Payment SDK Docs Architecture',
    summaryBn: 'বাংলা ও ইংরেজি ডেভেলপার কুইকস্টার্ট, ওয়েবহুক গাইড এবং ইন্টারেক্টিভ কোড রেফারেন্স।',
    summaryEn: 'Bilingual SDK documentation portal with interactive OpenAPI specs and code recipes.',
    imageUrl: catWritingDocsImg,
    freelancerId: 'cat_fl_claire',
    ownerName: 'Nusrat Jahan',
    ownerAvatar: avatarNusratImg,
    isPro: false,
    likes: 184,
    views: 2310,
    category: 'Writing & Documentation',
    tools: ['Technical Writing', 'TypeScript'],
    colorHex: '#C69C4B',
    country: 'Bangladesh',
    city: 'Rajshahi',
    availabilityType: 'freelance',
  },
  {
    id: 'prj_08',
    titleBn: 'ক্রিয়েটিভ ট্যালেন্ট স্টুডিও ব্র্যান্ড এক্সপেরিয়েন্স',
    titleEn: 'Creative Talent Studio Brand Experience',
    summaryBn: 'স্টুডিও পোর্টফোলিও, ইন্টারেক্টিভ ল্যান্ডিং পেজ এবং মিনিমাল লোগো মার্ক।',
    summaryEn: 'Editorial creative studio landing experience with custom geometric logo suite.',
    imageUrl: heroStudioImg,
    freelancerId: 'cat_fl_maya',
    ownerName: 'Maya Rahman',
    ownerAvatar: avatarMayaImg,
    isPro: true,
    likes: 295,
    views: 3890,
    category: 'Logo Design',
    tools: ['Figma', 'Adobe Illustrator', 'Tailwind CSS'],
    colorHex: '#006A4E',
    country: 'Bangladesh',
    city: 'Dhaka',
    availabilityType: 'both',
  },
  {
    id: 'prj_09',
    titleBn: 'ফিনটেক মোবাইল ব্যাংকিং ডার্ক-মোড UI',
    titleEn: 'Next-Gen Mobile Banking Dark-Mode UI',
    summaryBn: 'তাৎক্ষণিক কিউআর পেমেন্ট, সেভিংস গোল এবং সিকিউর বায়োমেট্রিক ফ্লো।',
    summaryEn: 'Instant QR payments, savings goals, and obsidian-emerald dark mode mobile app UI.',
    imageUrl: portfolioFintechImg,
    freelancerId: 'cat_fl_marcus',
    ownerName: 'Tanvir Ahmed',
    ownerAvatar: avatarMarcusImg,
    isPro: true,
    likes: 367,
    views: 4470,
    category: 'Website Design',
    tools: ['React', 'Figma', 'Tailwind CSS'],
    colorHex: '#07130F',
    country: 'Bangladesh',
    city: 'Chattogram',
    availabilityType: 'full-time',
  },
];
