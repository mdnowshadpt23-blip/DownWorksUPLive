import { useEffect, useState } from 'react';
import type { FreelancerProfile, JobPosting, WorkspaceRole } from '../types/marketplace';

export interface PresenceRecord {
  id: string;
  name: string;
  roleLabelBn: string;
  roleLabelEn: string;
  location: string;
  avatarUrl?: string;
  isOnline: boolean;
  /** Minutes ago when the account went offline (0 if currently online) */
  offlineMinutesAgo: number;
  /** Minutes currently online (if online) */
  onlineDurationMinutes: number;
  /** ISO date string of when the account originally went live on DownWorksUp */
  accountLiveIso: string;
  routeTargetId?: string;
}

const CATALOG_FREELANCER_PRESENCE: Record<
  string,
  {
    isOnline: boolean;
    offlineMinutesAgo: number;
    onlineDurationMinutes: number;
    accountLiveIso: string;
  }
> = {
  cat_fl_maya: {
    isOnline: true,
    offlineMinutesAgo: 0,
    onlineDurationMinutes: 42,
    accountLiveIso: '2024-02-14',
  },
  cat_fl_marcus: {
    isOnline: true,
    offlineMinutesAgo: 0,
    onlineDurationMinutes: 19,
    accountLiveIso: '2023-09-08',
  },
  cat_fl_priya: {
    isOnline: false,
    offlineMinutesAgo: 14,
    onlineDurationMinutes: 0,
    accountLiveIso: '2024-05-22',
  },
  cat_fl_david: {
    isOnline: true,
    offlineMinutesAgo: 0,
    onlineDurationMinutes: 65,
    accountLiveIso: '2023-11-30',
  },
  cat_fl_claire: {
    isOnline: false,
    offlineMinutesAgo: 38,
    onlineDurationMinutes: 0,
    accountLiveIso: '2024-08-11',
  },
  cat_fl_soren: {
    isOnline: false,
    offlineMinutesAgo: 125,
    onlineDurationMinutes: 0,
    accountLiveIso: '2024-01-19',
  },
  cat_fl_tasnim: {
    isOnline: true,
    offlineMinutesAgo: 0,
    onlineDurationMinutes: 27,
    accountLiveIso: '2024-03-11',
  },
};

const CATALOG_CLIENT_PRESENCE: Record<
  string,
  {
    isOnline: boolean;
    offlineMinutesAgo: number;
    onlineDurationMinutes: number;
    accountLiveIso: string;
  }
> = {
  client_meridian: {
    isOnline: true,
    offlineMinutesAgo: 0,
    onlineDurationMinutes: 31,
    accountLiveIso: '2023-10-05',
  },
  client_kestrel: {
    isOnline: true,
    offlineMinutesAgo: 0,
    onlineDurationMinutes: 12,
    accountLiveIso: '2024-04-17',
  },
  client_northwind: {
    isOnline: false,
    offlineMinutesAgo: 18,
    onlineDurationMinutes: 0,
    accountLiveIso: '2024-01-28',
  },
  client_clearsettle: {
    isOnline: true,
    offlineMinutesAgo: 0,
    onlineDurationMinutes: 54,
    accountLiveIso: '2023-12-03',
  },
  client_harborline: {
    isOnline: false,
    offlineMinutesAgo: 47,
    onlineDurationMinutes: 0,
    accountLiveIso: '2024-06-15',
  },
  client_fieldwork: {
    isOnline: false,
    offlineMinutesAgo: 165,
    onlineDurationMinutes: 0,
    accountLiveIso: '2024-03-09',
  },
};

/** Small live-ticking hook (updates every 30 seconds) so relative online/offline durations stay fresh. */
export function usePresenceMinuteTick(): number {
  const [elapsedMinutes, setElapsedMinutes] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsedMinutes(Math.floor((Date.now() - startedAt) / 60000));
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  return elapsedMinutes;
}

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toLocalDigits(value: number | string, lang: 'bn' | 'en'): string {
  const str = String(value);
  if (lang !== 'bn') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatRelativeDuration(minutes: number, lang: 'bn' | 'en'): string {
  const safe = Math.max(1, Math.round(minutes));
  if (safe < 60) {
    const n = toLocalDigits(safe, lang);
    return lang === 'bn' ? `${n} মিনিট আগে` : `${n}m ago`;
  }
  const hours = Math.floor(safe / 60);
  const remMins = safe % 60;
  if (hours < 24) {
    const h = toLocalDigits(hours, lang);
    if (remMins >= 10 && hours < 4) {
      const m = toLocalDigits(remMins, lang);
      return lang === 'bn' ? `${h} ঘণ্টা ${m} মি. আগে` : `${h}h ${m}m ago`;
    }
    return lang === 'bn' ? `${h} ঘণ্টা আগে` : `${h}h ago`;
  }
  const days = Math.floor(hours / 24);
  const d = toLocalDigits(days, lang);
  return lang === 'bn' ? `${d} দিন আগে` : `${d}d ago`;
}

export function formatOnlineForDuration(minutes: number, lang: 'bn' | 'en'): string {
  const safe = Math.max(1, Math.round(minutes));
  if (safe < 60) {
    const n = toLocalDigits(safe, lang);
    return lang === 'bn' ? `${n} মি. ধরে অনলাইন` : `Online ${n}m`;
  }
  const hours = Math.floor(safe / 60);
  const h = toLocalDigits(hours, lang);
  return lang === 'bn' ? `${h} ঘণ্টা ধরে অনলাইন` : `Online ${h}h`;
}

export function formatAccountLiveDate(isoDate: string, lang: 'bn' | 'en'): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return lang === 'bn' ? 'মার্চ ২০২৪' : 'Mar 2024';
  }
  try {
    return parsed.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
}

export function getFreelancerPresence(
  fl: Pick<FreelancerProfile, 'id' | 'ownerId' | 'displayName' | 'title' | 'location' | 'avatarUrl' | 'createdAt'>,
  currentUserId?: string | null,
  elapsedMinutes = 0
): PresenceRecord {
  const isCurrentUser = Boolean(currentUserId && fl.ownerId === currentUserId);
  const createdIso =
    fl.createdAt && typeof fl.createdAt.toDate === 'function'
      ? fl.createdAt.toDate().toISOString().slice(0, 10)
      : undefined;

  const preset = CATALOG_FREELANCER_PRESENCE[fl.id];
  if (isCurrentUser) {
    return {
      id: fl.id,
      name: fl.displayName,
      roleLabelBn: fl.title,
      roleLabelEn: fl.title,
      location: fl.location,
      avatarUrl: fl.avatarUrl,
      isOnline: true,
      offlineMinutesAgo: 0,
      onlineDurationMinutes: Math.max(1, elapsedMinutes + 1),
      accountLiveIso: createdIso || '2026-12-18',
      routeTargetId: fl.id,
    };
  }

  if (preset) {
    return {
      id: fl.id,
      name: fl.displayName,
      roleLabelBn: fl.title,
      roleLabelEn: fl.title,
      location: fl.location,
      avatarUrl: fl.avatarUrl,
      isOnline: preset.isOnline,
      offlineMinutesAgo: preset.isOnline ? 0 : preset.offlineMinutesAgo + elapsedMinutes,
      onlineDurationMinutes: preset.isOnline ? preset.onlineDurationMinutes + elapsedMinutes : 0,
      accountLiveIso: createdIso || preset.accountLiveIso,
      routeTargetId: fl.id,
    };
  }

  const seed = hashSeed(fl.id || fl.displayName);
  const isOnline = seed % 2 === 0;
  const baseOffline = 7 + (seed % 95);
  const baseOnline = 5 + (seed % 50);

  return {
    id: fl.id,
    name: fl.displayName,
    roleLabelBn: fl.title,
    roleLabelEn: fl.title,
    location: fl.location,
    avatarUrl: fl.avatarUrl,
    isOnline,
    offlineMinutesAgo: isOnline ? 0 : baseOffline + elapsedMinutes,
    onlineDurationMinutes: isOnline ? baseOnline + elapsedMinutes : 0,
    accountLiveIso: createdIso || '2025-07-12',
    routeTargetId: fl.id,
  };
}

export function getClientPresence(
  clientId: string,
  clientName: string,
  clientLocation = 'Dhaka, Bangladesh',
  currentUserId?: string | null,
  elapsedMinutes = 0
): PresenceRecord {
  const isCurrentUser = Boolean(currentUserId && clientId === currentUserId);
  if (isCurrentUser) {
    return {
      id: clientId,
      name: clientName,
      roleLabelBn: 'ভেরিফায়েড ক্লায়েন্ট',
      roleLabelEn: 'Verified Client',
      location: clientLocation,
      isOnline: true,
      offlineMinutesAgo: 0,
      onlineDurationMinutes: Math.max(1, elapsedMinutes + 1),
      accountLiveIso: '2026-12-18',
    };
  }

  const preset = CATALOG_CLIENT_PRESENCE[clientId];
  if (preset) {
    return {
      id: clientId,
      name: clientName,
      roleLabelBn: 'ভেরিফায়েড ক্লায়েন্ট',
      roleLabelEn: 'Verified Client',
      location: clientLocation,
      isOnline: preset.isOnline,
      offlineMinutesAgo: preset.isOnline ? 0 : preset.offlineMinutesAgo + elapsedMinutes,
      onlineDurationMinutes: preset.isOnline ? preset.onlineDurationMinutes + elapsedMinutes : 0,
      accountLiveIso: preset.accountLiveIso,
    };
  }

  const seed = hashSeed(clientId || clientName);
  const isOnline = seed % 3 !== 0;
  const baseOffline = 9 + (seed % 110);
  const baseOnline = 8 + (seed % 45);

  return {
    id: clientId,
    name: clientName,
    roleLabelBn: 'ক্লায়েন্ট অ্যাকাউন্ট',
    roleLabelEn: 'Client Account',
    location: clientLocation,
    isOnline,
    offlineMinutesAgo: isOnline ? 0 : baseOffline + elapsedMinutes,
    onlineDurationMinutes: isOnline ? baseOnline + elapsedMinutes : 0,
    accountLiveIso: '2024-09-10',
  };
}

export interface LivePlatformPresenceSummary {
  onlineFreelancersCount: number;
  onlineClientsCount: number;
  freelancerFeed: PresenceRecord[];
  clientFeed: PresenceRecord[];
}

export function buildLivePlatformPresence(
  allFreelancers: FreelancerProfile[],
  allJobs: JobPosting[],
  currentUserId: string | null | undefined,
  activeRole: WorkspaceRole,
  elapsedMinutes: number
): LivePlatformPresenceSummary {
  const freelancerFeed = allFreelancers
    .map((fl) => getFreelancerPresence(fl, currentUserId, elapsedMinutes))
    .sort((a, b) => Number(b.isOnline) - Number(a.isOnline) || a.offlineMinutesAgo - b.offlineMinutesAgo);

  const clientMap = new Map<string, PresenceRecord>();
  for (const job of allJobs) {
    if (!clientMap.has(job.clientId)) {
      clientMap.set(
        job.clientId,
        getClientPresence(
          job.clientId,
          job.clientName,
          job.clientLocation,
          currentUserId,
          elapsedMinutes
        )
      );
    }
  }
  const clientFeed = Array.from(clientMap.values()).sort(
    (a, b) => Number(b.isOnline) - Number(a.isOnline) || a.offlineMinutesAgo - b.offlineMinutesAgo
  );

  // Combine tracked profiles with active Bangladesh marketplace baseline pool
  const activeFreelancersFromList = freelancerFeed.filter((f) => f.isOnline).length;
  const activeClientsFromList = clientFeed.filter((c) => c.isOnline).length;
  const selfFreelancerBonus = currentUserId && activeRole === 'freelancer' ? 1 : 0;
  const selfClientBonus = currentUserId && activeRole === 'client' ? 1 : 0;

  return {
    onlineFreelancersCount: activeFreelancersFromList + 18 + selfFreelancerBonus,
    onlineClientsCount: activeClientsFromList + 6 + selfClientBonus,
    freelancerFeed,
    clientFeed,
  };
}
