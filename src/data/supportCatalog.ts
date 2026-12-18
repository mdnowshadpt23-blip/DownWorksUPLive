import type {
  AdminAuditLogEntry,
  DayOfWeekKey,
  DayScheduleSlot,
  SupportCategoryId,
  SupportConfig,
  SupportContactTicket,
  SupportCounterItem,
  SupportTokenItem,
} from '../types/support';
import type { Language } from '../context/LanguageContext';

export interface SupportTopicOption {
  value: string;
  labelBn: string;
  labelEn: string;
}

export interface SupportCategoryMeta {
  id: SupportCategoryId;
  counterHint: string;
  titleBn: string;
  titleEn: string;
  subtitleBn: string;
  subtitleEn: string;
  topics: SupportTopicOption[];
}

export const SUPPORT_CATEGORIES: SupportCategoryMeta[] = [
  {
    id: 'visitor',
    counterHint: '01',
    titleBn: 'ভিজিটর ও নতুন ইউজার সাপোর্ট',
    titleEn: 'Visitor & Onboarding Desk',
    subtitleBn: 'ফ্রিল্যান্সার খোঁজা, নতুন অ্যাকাউন্ট খোলা ও প্রাইভেসি সংক্রান্ত সাহায্য',
    subtitleEn: 'Finding talent, creating an account & marketplace basics',
    topics: [
      {
        value: 'visitor_how_it_works',
        labelBn: 'DownWorksUp কীভাবে কাজ করে? (ক্লায়েন্ট ও ফ্রিল্যান্সার গাইড)',
        labelEn: 'How DownWorksUp works (Client & Freelancer guide)',
      },
      {
        value: 'visitor_account_signup',
        labelBn: 'নতুন অ্যাকাউন্ট তৈরি ও ইমেইল ভেরিফিকেশন সহায়তা',
        labelEn: 'Account registration & email verification help',
      },
      {
        value: 'visitor_hire_freelancer',
        labelBn: 'দক্ষ ফ্রিল্যান্সার খোঁজা ও প্রজেক্টে হায়ার করার নিয়ম',
        labelEn: 'How to browse & hire verified freelancers',
      },
      {
        value: 'visitor_min_rates',
        labelBn: 'ন্যূনতম ৳১০০/ঘণ্টা ও ৳৫০০ ফিক্সড প্রজেক্ট নীতিমালা',
        labelEn: 'Minimum ৳100/hr & ৳500 fixed project policy',
      },
      {
        value: 'visitor_general',
        labelBn: 'সাধারণ জিজ্ঞাসা ও মার্কেটপ্লেস তথ্য',
        labelEn: 'General marketplace inquiry',
      },
    ],
  },
  {
    id: 'member_kyc',
    counterHint: '02',
    titleBn: 'ফ্রিল্যান্সার, ক্লায়েন্ট ও KYC সাপোর্ট',
    titleEn: 'Freelancer, Client & KYC Desk',
    subtitleBn: 'ফেস ও এনআইডি Blue Tick ভেরিফিকেশন, প্রপোজাল ও টাইম ট্র্যাকার সহায়তা',
    subtitleEn: 'Face/NID Blue Tick verification, proposals & Time Tracker help',
    topics: [
      {
        value: 'member_kyc_bluetick',
        labelBn: 'ফেস ডিটেকশন, এনআইডি ও অ্যাড্রেস Blue Tick ভেরিফিকেশন',
        labelEn: 'Face detection, NID & address Blue Tick verification',
      },
      {
        value: 'member_job_proposal',
        labelBn: 'জব পোস্ট, প্রপোজাল জমা ও ইনভাইট সংক্রান্ত সহায়তা',
        labelEn: 'Job posting, proposals & talent invitation support',
      },
      {
        value: 'member_profile_edit',
        labelBn: 'ফ্রিল্যান্সার প্রোফাইল, পোর্টফোলিও ও আওয়ারলি রেট আপডেট',
        labelEn: 'Freelancer profile, portfolio & hourly rate update',
      },
      {
        value: 'member_time_tracker',
        labelBn: 'লাইভ টাইম ট্র্যাকার, ওয়ার্ক ডায়েরি ও মেসেজ সমস্যা',
        labelEn: 'Live Time Tracker, work diary & messaging issue',
      },
      {
        value: 'member_security',
        labelBn: 'পাসওয়ার্ড, অ্যাকাউন্ট নিরাপত্তা ও প্রাইভেসি কন্ট্রোল',
        labelEn: 'Password, account security & privacy controls',
      },
    ],
  },
  {
    id: 'billing_escrow',
    counterHint: '03',
    titleBn: 'এসক্রো বিলিং, পেমেন্ট ও অভিযোগ',
    titleEn: 'Escrow Billing, Payouts & Disputes',
    subtitleBn: 'বিকাশ, নগদ, রকেট, ব্যাংক পেআউট, মাইলস্টোন এসক্রো ও অভিযোগ নিষ্পত্তি',
    subtitleEn: 'bKash, Nagad, Rocket, Bank payouts, BDT escrow & dispute resolution',
    topics: [
      {
        value: 'billing_escrow_deposit',
        labelBn: 'টাকা (৳) এসক্রো ডিপোজিট ও মাইলস্টোন রিলিজ',
        labelEn: 'BDT (৳) escrow deposit & milestone release',
      },
      {
        value: 'billing_mfs_payout',
        labelBn: 'বিকাশ, নগদ, রকেট, উপায় ও ব্যাংক পেআউট সহায়তা',
        labelEn: 'bKash, Nagad, Rocket, Upay & bank payout help',
      },
      {
        value: 'billing_fees',
        labelBn: 'প্ল্যাটফর্ম ফি, ইনভয়েস ও BYO সোর্সিং ফি তথ্য',
        labelEn: 'Platform service fee, invoices & BYO sourcing fee',
      },
      {
        value: 'billing_dispute',
        labelBn: 'প্রজেক্ট ডিসপিউট, রিফান্ড বা সন্দেহজনক প্রোফাইল অভিযোগ',
        labelEn: 'Project dispute, refund or suspicious profile report',
      },
      {
        value: 'billing_urgent',
        labelBn: 'জরুরি সরাসরি সাপোর্ট এজেন্ট সহায়তা প্রয়োজন',
        labelEn: 'Urgent live support agent assistance needed',
      },
    ],
  },
];

export function getSupportCategoryMeta(id: SupportCategoryId): SupportCategoryMeta {
  return SUPPORT_CATEGORIES.find((c) => c.id === id) || SUPPORT_CATEGORIES[0];
}

export function getSupportTopicLabel(topicValue: string, lang: Language): string {
  for (const cat of SUPPORT_CATEGORIES) {
    const found = cat.topics.find((t) => t.value === topicValue);
    if (found) return lang === 'bn' ? found.labelBn : found.labelEn;
  }
  return topicValue;
}

const JS_DAY_TO_KEY: DayOfWeekKey[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(str: string | number): string {
  return String(str).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatSupportTime12h(hhmm: string, lang: Language): string {
  const [hRaw, mRaw] = (hhmm || '09:00').split(':');
  const h = Math.max(0, Math.min(23, Number(hRaw) || 0));
  const m = Math.max(0, Math.min(59, Number(mRaw) || 0));
  const mm = String(m).padStart(2, '0');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const hh = String(h12).padStart(2, '0');

  if (lang === 'en') {
    const period = h >= 12 ? 'PM' : 'AM';
    return `${h12}:${mm} ${period}`;
  }

  let periodBn = 'সকাল';
  if (h >= 12 && h < 15) periodBn = 'দুপুর';
  else if (h >= 15 && h < 18) periodBn = 'বিকেল';
  else if (h >= 18 && h < 20) periodBn = 'সন্ধ্যা';
  else if (h >= 20 || h < 5) periodBn = 'রাত';
  return `${periodBn} ${toBnDigits(`${hh}:${mm}`)}টা`;
}

export function getTodayLiveChatStatus(
  config: SupportConfig | null | undefined,
  lang: Language
): {
  isOpenNow: boolean;
  todaySlot: DayScheduleSlot | null;
  todayHoursText: string;
  noticeText: string;
} {
  if (!config || !Array.isArray(config.weeklySchedule) || config.weeklySchedule.length === 0) {
    return {
      isOpenNow: true,
      todaySlot: null,
      todayHoursText:
        lang === 'bn' ? 'সকাল ০৯:০০টা – রাত ১০:০০টা' : '9:00 AM – 10:00 PM',
      noticeText:
        lang === 'bn'
          ? 'আজকে সকাল ০৯:০০টা থেকে রাত ১০:০০টা পর্যন্ত DownWorksUp লাইভ চ্যাট ও টোকেন সাপোর্ট চালু থাকবে। নিচ থেকে আপনার বিষয় সিলেক্ট করে টোকেন সংগ্রহ করুন।'
          : 'DownWorksUp Live Support Chat & Token Desk is open today from 9:00 AM to 10:00 PM. Select your category and topic below to receive a live queue token.',
    };
  }

  const now = new Date();
  const todayKey = JS_DAY_TO_KEY[now.getDay()];
  const todaySlot =
    config.weeklySchedule.find((d) => d.day === todayKey) || config.weeklySchedule[0];

  const startFormatted = formatSupportTime12h(todaySlot.startTime, lang);
  const endFormatted = formatSupportTime12h(todaySlot.endTime, lang);

  let isOpenNow = false;
  if (todaySlot.enabled) {
    const [sh, sm] = todaySlot.startTime.split(':').map((n) => Number(n) || 0);
    const [eh, em] = todaySlot.endTime.split(':').map((n) => Number(n) || 0);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const startMins = sh * 60 + sm;
    const endMins = eh * 60 + em;
    isOpenNow =
      endMins >= startMins
        ? nowMins >= startMins && nowMins <= endMins
        : nowMins >= startMins || nowMins <= endMins;
  }

  const todayHoursText = todaySlot.enabled
    ? `${startFormatted} – ${endFormatted}`
    : lang === 'bn'
      ? 'আজ বন্ধ রয়েছে'
      : 'Closed today';

  const customNotice = (lang === 'bn' ? config.customNoticeBn : config.customNoticeEn)?.trim();
  const autoNotice = todaySlot.enabled
    ? lang === 'bn'
      ? `আজকে (${todaySlot.labelBn}) ${startFormatted} থেকে ${endFormatted} পর্যন্ত DownWorksUp লাইভ চ্যাট ও টোকেন সাপোর্ট চালু থাকবে।`
      : `Today (${todaySlot.labelEn}), DownWorksUp live chat & token counter is open from ${startFormatted} to ${endFormatted}.`
    : lang === 'bn'
      ? `আজকে (${todaySlot.labelBn}) লাইভ চ্যাট বন্ধ রয়েছে। অনুগ্রহ করে সাপোর্ট ইমেইল ফর্ম পাঠিয়ে রাখুন।`
      : `Live chat is closed today (${todaySlot.labelEn}). Please leave us a message via the email support form.`;

  return {
    isOpenNow,
    todaySlot,
    todayHoursText,
    noticeText: customNotice || autoNotice,
  };
}

const VISITOR_CLIENT_STORAGE_KEY = 'downworksup_support_visitor_id';

export function getOrCreateVisitorClientId(): string {
  if (typeof window === 'undefined') return 'dwu-visitor-ssr';
  try {
    const existing = window.localStorage.getItem(VISITOR_CLIENT_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const created = `dwu-vis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(VISITOR_CLIENT_STORAGE_KEY, created);
    return created;
  } catch {
    return 'dwu-visitor-session';
  }
}

/** Synthesizes a clean soft bell chime using Web Audio API (no external audio assets required) */
export function playSupportAlertChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.36);
    });
    window.setTimeout(() => {
      void ctx.close();
    }, 800);
  } catch {
    // Ignore autoplay restrictions
  }
}

export function createDefaultSupportCounters(): SupportCounterItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'counter-01',
      counterNumber: '01',
      label: 'এসক্রো ও ট্যালেন্ট ডেস্ক ০১',
      active: true,
      agentName: 'DownWorksUp Support Lead',
      createdAt: nowIso,
    },
    {
      id: 'counter-02',
      counterNumber: '02',
      label: 'KYC ও Blue Tick ডেস্ক ০২',
      active: true,
      agentName: 'Verification Specialist',
      createdAt: nowIso,
    },
  ];
}

export function createDefaultSupportConfig(): SupportConfig {
  const nowIso = new Date().toISOString();
  return {
    weeklySchedule: [
      { day: 'sunday', labelBn: 'রবিবার', labelEn: 'Sunday', enabled: true, startTime: '09:00', endTime: '22:00' },
      { day: 'monday', labelBn: 'সোমবার', labelEn: 'Monday', enabled: true, startTime: '09:00', endTime: '22:00' },
      { day: 'tuesday', labelBn: 'মঙ্গলবার', labelEn: 'Tuesday', enabled: true, startTime: '09:00', endTime: '22:00' },
      { day: 'wednesday', labelBn: 'বুধবার', labelEn: 'Wednesday', enabled: true, startTime: '09:00', endTime: '22:00' },
      { day: 'thursday', labelBn: 'বৃহস্পতিবার', labelEn: 'Thursday', enabled: true, startTime: '09:00', endTime: '22:00' },
      { day: 'friday', labelBn: 'শুক্রবার', labelEn: 'Friday', enabled: true, startTime: '15:00', endTime: '22:00' },
      { day: 'saturday', labelBn: 'শনিবার', labelEn: 'Saturday', enabled: true, startTime: '10:00', endTime: '22:00' },
    ],
    customNoticeBn:
      'আজকে সকাল ০৯:০০টা থেকে রাত ১০:০০টা পর্যন্ত DownWorksUp লাইভ চ্যাট ও টোকেন সাপোর্ট চালু থাকবে। নিচ থেকে আপনার বিষয় সিলেক্ট করে টোকেন সংগ্রহ করুন।',
    customNoticeEn:
      'DownWorksUp Live Support Chat & Token Desk is open today from 9:00 AM to 10:00 PM. Select your category and topic below to receive your live queue token.',
    monitorAd: {
      enabled: true,
      mediaUrl: './assets/aistudio/image_6c293a9f.png',
      headlineBn: 'নিরাপদ ৳ এসক্রো, Blue Tick KYC ও তাৎক্ষণিক বিকাশ-নগদ পেআউট',
      headlineEn: 'Protected BDT Escrow, Blue Tick KYC & Instant bKash/Nagad Payouts',
      subtextBn: 'ন্যূনতম ৳১০০/ঘণ্টা ও ৳৫০০ ফিক্সড প্রজেক্টে যাচাইকৃত বাংলাদেশি ট্যালেন্ট — DownWorksUp',
      subtextEn: 'Hire verified Bangladeshi specialists starting at ৳100/hr & ৳500 fixed — DownWorksUp',
      targetRoute: 'search-talent',
      updatedAt: nowIso,
    },
    supportAudioCallEnabled: true,
    supportVideoCallEnabled: true,
    alertSoundEnabled: true,
    updatedAt: nowIso,
  };
}

export function createDefaultSupportTokens(): SupportTokenItem[] {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60 * 1000).toISOString();
  return [
    {
      id: 'dwu-tok-0148',
      tokenNumber: '0148',
      counterNumber: '02',
      category: 'member_kyc',
      topic: 'member_kyc_bluetick',
      requesterName: 'মোঃ তানভীর আহমেদ',
      requesterContact: 'tanvir.dev@downworksup.bd',
      status: 'waiting',
      priority: 'normal',
      videoCallStatus: 'none',
      coBrowseStatus: 'none',
      messages: [
        {
          id: 'smsg-1',
          sender: 'support',
          senderName: 'DownWorksUp সাপোর্ট ডেস্ক',
          text: 'আসসালামু আলাইকুম! আপনার টোকেন #0148 সিরিয়ালে যুক্ত হয়েছে। আপনার পালা এলেই Blue Tick KYC টিম লাইভ চ্যাট শুরু করবে।',
          createdAt: minsAgo(4),
        },
      ],
      createdAt: minsAgo(6),
      updatedAt: minsAgo(2),
    },
    {
      id: 'dwu-tok-0147',
      tokenNumber: '0147',
      counterNumber: '01',
      category: 'visitor',
      topic: 'visitor_min_rates',
      requesterName: 'নুসরাত জাহান',
      requesterContact: 'nusrat.jahan@example.com',
      status: 'waiting',
      priority: 'normal',
      videoCallStatus: 'none',
      coBrowseStatus: 'none',
      messages: [],
      createdAt: minsAgo(10),
      updatedAt: minsAgo(9),
    },
    {
      id: 'dwu-tok-0145',
      tokenNumber: '0145',
      counterNumber: '01',
      category: 'billing_escrow',
      topic: 'billing_mfs_payout',
      requesterName: 'সাজ্জাদ হোসেন',
      requesterContact: '+880 1711-004829',
      status: 'serving',
      priority: 'high',
      videoCallStatus: 'none',
      coBrowseStatus: 'none',
      messages: [
        {
          id: 'smsg-2',
          sender: 'support',
          senderName: 'DownWorksUp এসক্রো ডেস্ক',
          text: 'আসসালামু আলাইকুম! আপনার টোকেন #0145 এখন চালু হয়েছে। বিকাশ/নগদ পেআউট বা এসক্রো বিষয়ে কীভাবে সাহায্য করতে পারি?',
          createdAt: minsAgo(14),
        },
      ],
      createdAt: minsAgo(18),
      updatedAt: minsAgo(12),
    },
    {
      id: 'dwu-tok-0140',
      tokenNumber: '0140',
      counterNumber: '01',
      category: 'visitor',
      topic: 'visitor_hire_freelancer',
      requesterName: 'রাকিবুল হাসান',
      requesterContact: 'rakibul@agency.bd',
      status: 'completed',
      priority: 'normal',
      csatRating: 5,
      csatComment: 'খুব দ্রুত সমাধান পেয়েছি, ধন্যবাদ!',
      messages: [],
      createdAt: minsAgo(32),
      updatedAt: minsAgo(25),
    },
    {
      id: 'dwu-tok-0138',
      tokenNumber: '0138',
      counterNumber: '02',
      category: 'member_kyc',
      topic: 'member_time_tracker',
      requesterName: 'তাসনিম আক্তার',
      requesterContact: 'tasnim.design@example.com',
      status: 'completed',
      priority: 'normal',
      csatRating: 5,
      messages: [],
      createdAt: minsAgo(45),
      updatedAt: minsAgo(36),
    },
  ];
}

export function createDefaultSupportTickets(): SupportContactTicket[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'dwu-tkt-1024',
      ticketCode: 'DWU-1024',
      category: 'billing_escrow',
      topic: 'billing_escrow_deposit',
      name: 'ফারহানা চৌধুরী',
      contact: 'farhana.c@techdhaka.bd',
      message: 'আমি ৳১৫,০০০ বাজেটের একটি ফিক্সড প্রজেক্টের মাইলস্টোন এসক্রো ডিপোজিট করতে চাই। ব্যাংক ট্রান্সফার ও বিকাশ উভয় অপশনই কি চালু আছে?',
      status: 'open',
      replies: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function createDefaultAuditLogs(): AdminAuditLogEntry[] {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60 * 1000).toISOString();
  return [
    {
      id: 'audit-1',
      action: 'ADMIN_CONSOLE_READY',
      detailBn: 'সুপার অ্যাডমিন ড্যাশবোর্ড ও লাইভ সাপোর্ট টোকেন মনিটর সক্রিয় করা হয়েছে।',
      detailEn: 'Super Admin dashboard and Live Support Token Monitor initialized.',
      actorEmail: 'mdnowshad.pt23@gmail.com',
      createdAt: minsAgo(2),
    },
    {
      id: 'audit-2',
      action: 'KYC_SYSTEM_ACTIVE',
      detailBn: '২০২৬-২০২৭ ফেস ডিটেকশন, এনআইডি ও অ্যাড্রেস Blue Tick KYC সিস্টেম চালু রয়েছে।',
      detailEn: '2026-2027 Face Detection, NID & Address Blue Tick KYC system active.',
      actorEmail: 'mdnowshad.pt23@gmail.com',
      createdAt: minsAgo(15),
    },
    {
      id: 'audit-3',
      action: 'SUPPORT_QUEUE_OPEN',
      detailBn: 'লাইভ টোকেন ডেস্ক ০১ ও ০২ (এসক্রো ও KYC সাপোর্ট) খোলা হয়েছে।',
      detailEn: 'Live Token Desks 01 & 02 (Escrow & KYC Support) opened.',
      actorEmail: 'mdnowshad.pt23@gmail.com',
      createdAt: minsAgo(28),
    },
  ];
}

export const AI_QUICK_PROMPTS = [
  {
    bn: 'ন্যূনতম ৳১০০/ঘণ্টা ও ৳৫০০ ফিক্সড নিয়ম কী?',
    en: 'What are the ৳100/hr & ৳500 fixed project rules?',
  },
  {
    bn: 'ফেস ও এনআইডি Blue Tick কীভাবে ভেরিফাই করব?',
    en: 'How do I get the Face & NID Blue Tick?',
  },
  {
    bn: 'বিকাশ, নগদ ও ব্যাংক পেআউট কীভাবে কাজ করে?',
    en: 'How do bKash, Nagad & bank payouts work?',
  },
];

export function generateDownWorksUpAiReply(query: string, lang: Language): {
  reply: string;
  suggestHuman: boolean;
} {
  const q = query.toLowerCase();

  if (
    q.includes('kyc') ||
    q.includes('nid') ||
    q.includes('face') ||
    q.includes('blue') ||
    q.includes('tick') ||
    q.includes('এনআইডি') ||
    q.includes('ভেরিফাই') ||
    q.includes('ব্লু') ||
    q.includes('ফেস')
  ) {
    return {
      reply:
        lang === 'bn'
          ? 'Blue Tick ভেরিফিকেশন পেতে আপনার ফ্রিল্যান্সার বা ক্লায়েন্ট ড্যাশবোর্ডের "ভেরিফিকেশন (KYC)" ট্যাবে যান। সেখানে ৩টি ধাপ সম্পন্ন করুন: (১) লাইভ ফেস ডিটেকশন/সেলফি, (২) স্মার্ট এনআইডি/পাসপোর্ট আপলোড, এবং (৩) ইউটিলিটি বিল বা ব্যাংক স্টেটমেন্ট দিয়ে ঠিকানা যাচাই। সব ধাপ জমা দিলে সুপার অ্যাডমিন রিভিউ করে প্রোফাইলে স্থায়ী Blue Tick ব্যাজ যুক্ত করবেন।'
          : 'To earn your Blue Tick, open the "Verification (KYC)" tab inside your Freelancer or Client Dashboard and complete 3 steps: (1) Live Face Liveness check, (2) Smart NID / Passport upload, and (3) Address proof verification. Once submitted, our Super Admin team reviews and activates your permanent Blue Tick badge.',
      suggestHuman: false,
    };
  }

  if (
    q.includes('bkash') ||
    q.includes('nagad') ||
    q.includes('rocket') ||
    q.includes('upay') ||
    q.includes('bank') ||
    q.includes('escrow') ||
    q.includes('payout') ||
    q.includes('withdraw') ||
    q.includes('payment') ||
    q.includes('বিকাশ') ||
    q.includes('নগদ') ||
    q.includes('রকেট') ||
    q.includes('ব্যাংক') ||
    q.includes('এসক্রো') ||
    q.includes('পেআউট') ||
    q.includes('পেমেন্ট')
  ) {
    return {
      reply:
        lang === 'bn'
          ? 'DownWorksUp-এ প্রতিটি প্রজেক্ট নিরাপদ টাকা (৳) এসক্রো সুরক্ষার আওতায় থাকে। ক্লায়েন্ট মাইলস্টোন ফান্ড জমা দেন এবং কাজ অনুমোদনের সাথে সাথে ফ্রিল্যান্সার বিকাশ, নগদ, রকেট, উপায়, ৪৫+ বাংলাদেশি ব্যাংক অথবা ক্যাশ পিকআপের মাধ্যমে পেআউট নিতে পারেন। বিলিং ও পেমেন্ট পেজ থেকে আপনার পেমেন্ট মেথড যুক্ত করুন।'
          : 'Every contract on DownWorksUp is backed by BDT (৳) Escrow protection. Clients fund milestones upfront, and once work is approved, freelancers withdraw directly to bKash, Nagad, Rocket, Upay, 45+ Bangladeshi banks, or Cash Pickup via the Billing & Payments page.',
      suggestHuman: false,
    };
  }

  if (
    q.includes('100') ||
    q.includes('500') ||
    q.includes('fee') ||
    q.includes('rate') ||
    q.includes('hourly') ||
    q.includes('fixed') ||
    q.includes('১০০') ||
    q.includes('৫০০') ||
    q.includes('ফি') ||
    q.includes('রেট') ||
    q.includes('ঘণ্টা') ||
    q.includes('ফিক্সড')
  ) {
    return {
      reply:
        lang === 'bn'
          ? 'DownWorksUp-এ ন্যূনতম ঘণ্টাভিত্তিক রেট ৳১০০/ঘণ্টা এবং ন্যূনতম ফিক্সড প্রজেক্ট বাজেট ৳৫০০। প্রজেক্ট সফলভাবে সম্পন্ন হলে স্ট্যান্ডার্ড প্ল্যাটফর্ম সার্ভিস ফি প্রযোজ্য হয়, এবং নিজস্ব ক্লায়েন্ট/ট্যালেন্ট (BYO) ইনভাইটে কম সোর্সিং ফি সুবিধা রয়েছে।'
          : 'DownWorksUp sets a transparent minimum hourly rate of ৳100/hr and a minimum fixed-price project budget of ৳500. Standard platform service fees apply only upon successful milestones, with reduced Bring-Your-Own (BYO) sourcing fees.',
      suggestHuman: false,
    };
  }

  if (
    q.includes('dispute') ||
    q.includes('refund') ||
    q.includes('scam') ||
    q.includes('agent') ||
    q.includes('human') ||
    q.includes('অভিযোগ') ||
    q.includes('রিফান্ড') ||
    q.includes('এজেন্ট') ||
    q.includes('মানুষ') ||
    q.includes('সমস্যা')
  ) {
    return {
      reply:
        lang === 'bn'
          ? 'কোনো প্রজেক্ট ডিসপিউট, রিফান্ড বা জরুরি অ্যাকাউন্ট সমস্যার জন্য আমাদের সরাসরি সাপোর্ট এজেন্ট দ্রুত সমাধান দিতে পারবেন। নিচের "এজেন্টের সাথে কথা বলুন (টোকেন নিন)" বাটনে ক্লিক করে এখনই একটি লাইভ কিউ টোকেন সংগ্রহ করুন।'
          : 'For project disputes, refunds, or urgent account matters, a live DownWorksUp support specialist can review your case immediately. Click "Talk to a Live Agent (Get Token)" below to enter the live support queue.',
      suggestHuman: true,
    };
  }

  return {
    reply:
      lang === 'bn'
        ? 'আপনার প্রশ্নের জন্য ধন্যবাদ! DownWorksUp-এ আপনি দক্ষ বাংলাদেশি ফ্রিল্যান্সার হায়ার করতে, ৳১০০/ঘণ্টা বা ৳৫০০ ফিক্সড বাজেটে কাজ শুরু করতে, Blue Tick KYC ভেরিফাই করতে এবং বিকাশ/নগদ/ব্যাংকে পেআউট নিতে পারেন। নির্দিষ্ট কোনো প্রজেক্ট বা অ্যাকাউন্ট সাহায্যের জন্য নিচ থেকে সরাসরি লাইভ টোকেন নিয়ে আমাদের এজেন্টের সাথে চ্যাট করুন।'
        : 'Thank you for reaching out! On DownWorksUp you can hire verified Bangladeshi talent, start hourly (min ৳100/hr) or fixed (min ৳500) projects with BDT escrow, complete Blue Tick KYC, and settle via bKash, Nagad, or local banks. For account-specific help, grab a live queue token below to chat with our team.',
    suggestHuman: true,
  };
}
