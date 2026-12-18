import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  localizeFreelancerProfile,
  localizeJobPosting,
  localizeWorkHistoryItem,
  parseDateRange,
  toBengaliDigits,
  translateDateStringBn,
  translateLocationBn,
} from '../data/bnCatalog';
import type { FreelancerProfile, JobPosting, WorkHistoryItem } from '../types/marketplace';

export type Language = 'bn' | 'en';

const STORAGE_KEY = 'downworksup_lang';

const CATEGORY_BN: Record<string, string> = {
  'Web & Software Dev': 'ওয়েব ও সফটওয়্যার ডেভেলপমেন্ট',
  'Design & Creative': 'ডিজাইন ও ক্রিয়েটিভ',
  'Data Science & Analytics': 'ডেটা সায়েন্স ও অ্যানালিটিক্স',
  'Product & Operations': 'প্রোডাক্ট ও অপারেশনস',
  'Marketing & Strategy': 'মার্কেটিং ও স্ট্র্যাটেজি',
  'Writing & Documentation': 'কনটেন্ট ও ডকুমেন্টেশন',
};

const SPECIALTY_BN: Record<string, string> = {
  'Full-Stack Development': 'ফুল-স্ট্যাক ডেভেলপমেন্ট',
  'Frontend Engineering': 'ফ্রন্টএন্ড ইঞ্জিনিয়ারিং',
  'Backend & API Architecture': 'ব্যাকএন্ড ও এপিআই আর্কিটেকচার',
  'Mobile App Development': 'মোবাইল অ্যাপ ডেভেলপমেন্ট',
  'DevOps & Cloud Infrastructure': 'ডেভঅপস ও ক্লাউড ইনফ্রাস্ট্রাকচার',
  'Product & UX Design': 'প্রোডাক্ট ও ইউএক্স ডিজাইন',
  'Design Systems': 'ডিজাইন সিস্টেম',
  'Brand Identity & Strategy': 'ব্র্যান্ড আইডেন্টিটি ও স্ট্র্যাটেজি',
  'Motion & Editorial Design': 'মোশন ও এডিটোরিয়াল ডিজাইন',
  'Data Engineering & Warehousing': 'ডেটা ইঞ্জিনিয়ারিং ও ওয়্যারহাউজিং',
  'Analytics & BI Modeling': 'অ্যানালিটিক্স ও বিআই মডেলিং',
  'Applied Machine Learning': 'মেশিন লার্নিং',
  'Experimentation & Pricing': 'এক্সপেরিমেন্টেশন ও প্রাইসিং',
  'Technical Product Management': 'টেকনিক্যাল প্রোডাক্ট ম্যানেজমেন্ট',
  'Growth & Lifecycle Ops': 'গ্রোথ ও লাইফসাইকেল অপারেশনস',
  'Revenue Operations': 'রেভিনিউ অপারেশনস',
  'B2B Demand Generation': 'বিটুবি ডিমান্ড জেনারেশন',
  'Performance & Paid Acquisition': 'পারফরম্যান্স ও পেইড মার্কেটিং',
  'SEO & Content Strategy': 'এসইও ও কনটেন্ট স্ট্র্যাটেজি',
  'Technical Documentation': 'টেকনিক্যাল ডকুমেন্টেশন',
  'Product & UX Copywriting': 'প্রোডাক্ট ও ইউএক্স কপিরাইটিং',
  'Editorial Research': 'এডিটোরিয়াল রিসার্চ',
};

const AVAILABILITY_BN: Record<string, string> = {
  'More than 30 hrs/week': 'সপ্তাহে ৩০+ ঘণ্টা',
  'Less than 30 hrs/week': 'সপ্তাহে ৩০ ঘণ্টার কম',
  'As needed': 'প্রয়োজন অনুযায়ী',
};

const EXPERIENCE_BN: Record<string, string> = {
  entry: 'নতুন',
  intermediate: 'মধ্যম',
  expert: 'বিশেষজ্ঞ',
};

const STATUS_BN: Record<string, string> = {
  open: 'খোলা',
  in_progress: 'চলমান',
  closed: 'বন্ধ',
  submitted: 'জমা দেওয়া হয়েছে',
  shortlisted: 'শর্টলিস্টেড',
  hired: 'নিয়োগপ্রাপ্ত',
  declined: 'প্রত্যাখ্যাত',
  withdrawn: 'প্রত্যাহারকৃত',
  pending: 'অপেক্ষমাণ',
  accepted: 'গৃহীত',
  revoked: 'বাতিল',
  Paid: 'পরিশোধিত',
  'In Escrow': 'এসক্রোতে সংরক্ষিত',
};

const DURATION_BN: Record<string, string> = {
  'Less than 1 month': '১ মাসের কম',
  '1 to 3 months': '১ থেকে ৩ মাস',
  '3 to 6 months': '৩ থেকে ৬ মাস',
  'More than 6 months': '৬ মাসের বেশি',
};

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  t: (bn: string, en: string) => string;
  formatNumber: (value: number | string) => string;
  formatTaka: (amount: number, opts?: { perHour?: boolean }) => string;
  formatBudgetRange: (min: number, max: number, type: 'hourly' | 'fixed') => string;
  formatDateText: (raw: string) => string;
  splitDateRange: (raw: string) => { start: string; end: string };
  translateCategory: (category: string) => string;
  translateSpecialty: (specialty: string) => string;
  translateAvailability: (availability: string) => string;
  translateExperience: (level: string) => string;
  translateStatus: (status: string) => string;
  translateDuration: (duration: string) => string;
  translateLocation: (location: string) => string;
  localizeFreelancer: (profile: FreelancerProfile) => FreelancerProfile;
  localizeWorkHistory: (item: WorkHistoryItem) => WorkHistoryItem;
  localizeJob: (job: JobPosting) => JobPosting;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'bn' ? 'en' : 'bn'));
  }, []);

  const t = useCallback(
    (bn: string, en: string) => (lang === 'bn' ? bn : en),
    [lang]
  );

  const formatNumber = useCallback(
    (value: number | string) => {
      const str = typeof value === 'number' ? value.toLocaleString('en-IN') : String(value);
      return lang === 'bn' ? toBengaliDigits(str) : str;
    },
    [lang]
  );

  const formatTaka = useCallback(
    (amount: number, opts?: { perHour?: boolean }) => {
      const safe = Number.isFinite(amount) ? amount : 0;
      const formatted = safe.toLocaleString('en-IN');
      const numStr = lang === 'bn' ? toBengaliDigits(formatted) : formatted;
      if (opts?.perHour) {
        return lang === 'bn' ? `৳${numStr} / প্রতি ঘণ্টার দাম` : `৳${numStr}/hr`;
      }
      return `৳${numStr}`;
    },
    [lang]
  );

  const formatBudgetRange = useCallback(
    (min: number, max: number, type: 'hourly' | 'fixed') => {
      const minRaw = (Number.isFinite(min) ? min : 0).toLocaleString('en-IN');
      const maxRaw = (Number.isFinite(max) ? max : 0).toLocaleString('en-IN');
      const minStr = lang === 'bn' ? toBengaliDigits(minRaw) : minRaw;
      const maxStr = lang === 'bn' ? toBengaliDigits(maxRaw) : maxRaw;
      if (type === 'hourly') {
        return lang === 'bn' ? `৳${minStr}–৳${maxStr} / ঘণ্টা` : `৳${minStr}–৳${maxStr}/hr`;
      }
      return `৳${minStr}–৳${maxStr}`;
    },
    [lang]
  );

  const formatDateText = useCallback(
    (raw: string) => (lang === 'bn' ? translateDateStringBn(raw) : raw),
    [lang]
  );

  const splitDateRange = useCallback(
    (raw: string) => parseDateRange(raw, lang),
    [lang]
  );

  const translateCategory = useCallback(
    (category: string) => (lang === 'bn' ? CATEGORY_BN[category] || category : category),
    [lang]
  );

  const translateSpecialty = useCallback(
    (specialty: string) => (lang === 'bn' ? SPECIALTY_BN[specialty] || specialty : specialty),
    [lang]
  );

  const translateAvailability = useCallback(
    (availability: string) =>
      lang === 'bn' ? AVAILABILITY_BN[availability] || availability : availability,
    [lang]
  );

  const translateExperience = useCallback(
    (level: string) => (lang === 'bn' ? EXPERIENCE_BN[level] || level : level),
    [lang]
  );

  const translateStatus = useCallback(
    (status: string) =>
      lang === 'bn' ? STATUS_BN[status] || status : status.replace('_', ' '),
    [lang]
  );

  const translateDuration = useCallback(
    (duration: string) => (lang === 'bn' ? DURATION_BN[duration] || duration : duration),
    [lang]
  );

  const translateLocation = useCallback(
    (location: string) => (lang === 'bn' ? translateLocationBn(location) : location),
    [lang]
  );

  const localizeFreelancer = useCallback(
    (profile: FreelancerProfile) => localizeFreelancerProfile(profile, lang),
    [lang]
  );

  const localizeWorkHistory = useCallback(
    (item: WorkHistoryItem) => localizeWorkHistoryItem(item, lang),
    [lang]
  );

  const localizeJob = useCallback(
    (job: JobPosting) => localizeJobPosting(job, lang),
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t,
      formatNumber,
      formatTaka,
      formatBudgetRange,
      formatDateText,
      splitDateRange,
      translateCategory,
      translateSpecialty,
      translateAvailability,
      translateExperience,
      translateStatus,
      translateDuration,
      translateLocation,
      localizeFreelancer,
      localizeWorkHistory,
      localizeJob,
    }),
    [
      lang,
      setLang,
      toggleLang,
      t,
      formatNumber,
      formatTaka,
      formatBudgetRange,
      formatDateText,
      splitDateRange,
      translateCategory,
      translateSpecialty,
      translateAvailability,
      translateExperience,
      translateStatus,
      translateDuration,
      translateLocation,
      localizeFreelancer,
      localizeWorkHistory,
      localizeJob,
    ]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
