import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useMarketplace } from './MarketplaceContext';
import {
  createDefaultAuditLogs,
  createDefaultSupportConfig,
  createDefaultSupportCounters,
  createDefaultSupportTickets,
  createDefaultSupportTokens,
  getOrCreateVisitorClientId,
  playSupportAlertChime,
} from '../data/supportCatalog';
import type {
  AdminAuditLogEntry,
  SupportCategoryId,
  SupportChatAttachment,
  SupportConfig,
  SupportContactTicket,
  SupportCounterItem,
  SupportModalMode,
  SupportPriority,
  SupportTicketStatus,
  SupportTokenItem,
  SupportTokenStatus,
} from '../types/support';

const LS_KEY_CONFIG = 'dwu_support_config_v1';
const LS_KEY_COUNTERS = 'dwu_support_counters_v1';
const LS_KEY_TOKENS = 'dwu_support_tokens_v1';
const LS_KEY_TICKETS = 'dwu_support_tickets_v1';
const LS_KEY_AUDIT = 'dwu_admin_audit_logs_v1';

function readLocal<T>(key: string, fallback: () => T): T {
  if (typeof window === 'undefined') return fallback();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback();
  } catch {
    return fallback();
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

interface SupportModalOpenOptions {
  mode?: SupportModalMode;
  category?: SupportCategoryId;
  topic?: string;
}

interface SupportContextValue {
  config: SupportConfig;
  counters: SupportCounterItem[];
  tokens: SupportTokenItem[];
  tickets: SupportContactTicket[];
  auditLogs: AdminAuditLogEntry[];
  visitorClientId: string;
  myTokens: SupportTokenItem[];
  nowServingToken: SupportTokenItem | null;
  waitingCount: number;
  openTicketsCount: number;
  queueBoardTokens: SupportTokenItem[];
  highestTokenNumber: string;
  alertSoundEnabled: boolean;
  setAlertSoundEnabled: (enabled: boolean) => void;

  // Global modal controls (triggered from Floating FAB, Footer, Contact Page, etc.)
  modalOpen: boolean;
  modalMode: SupportModalMode;
  modalCategory: SupportCategoryId;
  modalTopic?: string;
  openSupportModal: (opts?: SupportModalOpenOptions) => void;
  closeSupportModal: () => void;

  // Customer actions
  bookSupportToken: (input: {
    category: SupportCategoryId;
    topic: string;
    requesterName: string;
    requesterContact: string;
  }) => Promise<SupportTokenItem>;
  sendTokenMessage: (
    tokenId: string,
    text: string,
    sender: 'user' | 'support',
    senderName: string,
    attachment?: SupportChatAttachment
  ) => Promise<void>;
  cancelMyToken: (tokenId: string) => Promise<void>;
  requestVideoCall: (tokenId: string) => Promise<void>;
  respondCoBrowse: (tokenId: string, accepted: boolean) => Promise<void>;
  submitTokenFeedback: (tokenId: string, rating: number, comment: string) => Promise<void>;
  submitSupportTicket: (input: {
    category: SupportCategoryId;
    topic: string;
    name: string;
    contact: string;
    message: string;
  }) => Promise<SupportContactTicket>;

  // Admin & Agent actions
  adminUpdateTokenStatus: (
    tokenId: string,
    status: SupportTokenStatus,
    counterNumber?: string
  ) => Promise<void>;
  adminUpdateTokenPriority: (tokenId: string, priority: SupportPriority) => Promise<void>;
  adminDecideVideoCall: (tokenId: string, approved: boolean) => Promise<void>;
  adminTriggerCoBrowse: (tokenId: string) => Promise<void>;
  adminSaveInternalNote: (tokenId: string, note: string) => Promise<void>;
  adminDeleteToken: (tokenId: string) => Promise<void>;
  adminReplyTicket: (
    ticketId: string,
    replyText: string,
    nextStatus: SupportTicketStatus
  ) => Promise<void>;
  adminUpdateSupportConfig: (next: SupportConfig) => Promise<void>;
  adminAddCounter: (counterNumber: string, label: string, agentName?: string) => Promise<void>;
  adminToggleCounter: (counterId: string) => Promise<void>;
  adminDeleteCounter: (counterId: string) => Promise<void>;
  recordAuditLog: (action: string, detailBn: string, detailEn: string) => Promise<void>;
}

const SupportContext = createContext<SupportContextValue | null>(null);

export function SupportProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = useMarketplace();
  const visitorClientId = useMemo(() => getOrCreateVisitorClientId(), []);

  const [config, setConfig] = useState<SupportConfig>(() =>
    readLocal(LS_KEY_CONFIG, createDefaultSupportConfig)
  );
  const [counters, setCounters] = useState<SupportCounterItem[]>(() =>
    readLocal(LS_KEY_COUNTERS, createDefaultSupportCounters)
  );
  const [tokens, setTokens] = useState<SupportTokenItem[]>(() =>
    readLocal(LS_KEY_TOKENS, createDefaultSupportTokens)
  );
  const [tickets, setTickets] = useState<SupportContactTicket[]>(() =>
    readLocal(LS_KEY_TICKETS, createDefaultSupportTickets)
  );
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>(() =>
    readLocal(LS_KEY_AUDIT, createDefaultAuditLogs)
  );
  const [alertSoundEnabled, setAlertSoundEnabledState] = useState<boolean>(() => config.alertSoundEnabled !== false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<SupportModalMode>('ai_bot');
  const [modalCategory, setModalCategory] = useState<SupportCategoryId>('visitor');
  const [modalTopic, setModalTopic] = useState<string | undefined>(undefined);

  const prevWaitingCountRef = useRef<number>(0);
  const initializedRef = useRef(false);

  // Sync cross-tab localStorage changes immediately
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LS_KEY_TOKENS && e.newValue) {
        try {
          setTokens(JSON.parse(e.newValue) as SupportTokenItem[]);
        } catch {
          // ignore
        }
      } else if (e.key === LS_KEY_TICKETS && e.newValue) {
        try {
          setTickets(JSON.parse(e.newValue) as SupportContactTicket[]);
        } catch {
          // ignore
        }
      } else if (e.key === LS_KEY_CONFIG && e.newValue) {
        try {
          setConfig(JSON.parse(e.newValue) as SupportConfig);
        } catch {
          // ignore
        }
      } else if (e.key === LS_KEY_COUNTERS && e.newValue) {
        try {
          setCounters(JSON.parse(e.newValue) as SupportCounterItem[]);
        } catch {
          // ignore
        }
      } else if (e.key === LS_KEY_AUDIT && e.newValue) {
        try {
          setAuditLogs(JSON.parse(e.newValue) as AdminAuditLogEntry[]);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Real-time Firestore subscriptions (gracefully merges live cloud docs with defaults)
  useEffect(() => {
    const unsubs: Array<() => void> = [];

    try {
      unsubs.push(
        onSnapshot(
          doc(db, 'supportConfig', 'global'),
          (snap) => {
            if (snap.exists()) {
              const cloudCfg = snap.data() as SupportConfig;
              if (cloudCfg && Array.isArray(cloudCfg.weeklySchedule)) {
                setConfig(cloudCfg);
                writeLocal(LS_KEY_CONFIG, cloudCfg);
              }
            }
          },
          () => {
            // Silently fallback to local cache if rules haven't propagated yet
          }
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'supportCounters'), limit(20)),
          (snap) => {
            if (!snap.empty) {
              const list = snap.docs
                .map((d) => ({ ...(d.data() as SupportCounterItem), id: d.id }))
                .sort((a, b) => a.counterNumber.localeCompare(b.counterNumber));
              setCounters(list);
              writeLocal(LS_KEY_COUNTERS, list);
            }
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'supportTokens'), orderBy('createdAt', 'desc'), limit(60)),
          (snap) => {
            if (!snap.empty) {
              const list = snap.docs.map((d) => ({
                ...(d.data() as SupportTokenItem),
                id: d.id,
              }));
              setTokens(list);
              writeLocal(LS_KEY_TOKENS, list);
            }
          },
          () => {}
        )
      );

      if (isAdmin) {
        unsubs.push(
          onSnapshot(
            query(collection(db, 'supportTickets'), orderBy('createdAt', 'desc'), limit(60)),
            (snap) => {
              if (!snap.empty) {
                const list = snap.docs.map((d) => ({
                  ...(d.data() as SupportContactTicket),
                  id: d.id,
                }));
                setTickets(list);
                writeLocal(LS_KEY_TICKETS, list);
              }
            },
            () => {}
          )
        );

        unsubs.push(
          onSnapshot(
            query(collection(db, 'adminAuditLogs'), orderBy('createdAt', 'desc'), limit(40)),
            (snap) => {
              if (!snap.empty) {
                const list = snap.docs.map((d) => ({
                  ...(d.data() as AdminAuditLogEntry),
                  id: d.id,
                }));
                setAuditLogs(list);
                writeLocal(LS_KEY_AUDIT, list);
              }
            },
            () => {}
          )
        );
      }
    } catch {
      // Fallback to local state
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isAdmin]);

  // Play soft chime when a new waiting token enters queue for Admin
  const waitingCount = useMemo(
    () => tokens.filter((t) => t.status === 'waiting').length,
    [tokens]
  );

  useEffect(() => {
    if (!initializedRef.current) {
      prevWaitingCountRef.current = waitingCount;
      initializedRef.current = true;
      return;
    }
    if (isAdmin && alertSoundEnabled && waitingCount > prevWaitingCountRef.current) {
      playSupportAlertChime();
    }
    prevWaitingCountRef.current = waitingCount;
  }, [waitingCount, isAdmin, alertSoundEnabled]);

  const myTokens = useMemo(() => {
    return tokens.filter(
      (t) =>
        (user?.uid && t.userId === user.uid) ||
        (t.visitorClientId && t.visitorClientId === visitorClientId)
    );
  }, [tokens, user?.uid, visitorClientId]);

  const nowServingToken = useMemo(() => {
    return (
      tokens.find((t) => t.status === 'serving') ||
      tokens.find((t) => t.status === 'waiting') ||
      tokens[0] ||
      null
    );
  }, [tokens]);

  const queueBoardTokens = useMemo(() => {
    const activeSorted = [...tokens]
      .filter((t) => t.status !== 'cancelled')
      .sort((a, b) => Number(b.tokenNumber) - Number(a.tokenNumber));
    return activeSorted.slice(0, 5);
  }, [tokens]);

  const highestTokenNumber = useMemo(() => {
    let maxNum = 148;
    for (const t of tokens) {
      const n = Number(t.tokenNumber);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
    return String(maxNum).padStart(4, '0');
  }, [tokens]);

  const openTicketsCount = useMemo(
    () => tickets.filter((t) => t.status !== 'resolved').length,
    [tickets]
  );

  const openSupportModal = useCallback((opts?: SupportModalOpenOptions) => {
    if (opts?.mode) setModalMode(opts.mode);
    if (opts?.category) setModalCategory(opts.category);
    setModalTopic(opts?.topic);
    setModalOpen(true);
  }, []);

  const closeSupportModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const setAlertSoundEnabled = useCallback((enabled: boolean) => {
    setAlertSoundEnabledState(enabled);
    if (enabled) playSupportAlertChime();
  }, []);

  const recordAuditLog = useCallback(
    async (action: string, detailBn: string, detailEn: string) => {
      const entry: AdminAuditLogEntry = {
        id: `audit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        action,
        detailBn,
        detailEn,
        actorEmail: user?.email || 'mdnowshad.pt23@gmail.com',
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => {
        const next = [entry, ...prev].slice(0, 40);
        writeLocal(LS_KEY_AUDIT, next);
        return next;
      });
      if (isAdmin) {
        try {
          await setDoc(doc(db, 'adminAuditLogs', entry.id), entry);
        } catch {
          // local cache already updated
        }
      }
    },
    [user?.email, isAdmin]
  );

  const bookSupportToken = useCallback(
    async (input: {
      category: SupportCategoryId;
      topic: string;
      requesterName: string;
      requesterContact: string;
    }): Promise<SupportTokenItem> => {
      const nextNum = Number(highestTokenNumber) + 1;
      const tokenNumber = String(nextNum).padStart(4, '0');
      const nowIso = new Date().toISOString();
      const activeCounter = counters.find((c) => c.active)?.counterNumber || '01';
      const newToken: SupportTokenItem = {
        id: `dwu-tok-${tokenNumber}-${Date.now().toString(36)}`,
        tokenNumber,
        counterNumber: activeCounter,
        category: input.category,
        topic: input.topic,
        requesterName: input.requesterName.trim() || 'DownWorksUp User',
        requesterContact: input.requesterContact.trim() || '',
        userId: user?.uid || '',
        visitorClientId,
        status: 'waiting',
        priority: input.topic === 'billing_urgent' ? 'urgent' : 'normal',
        videoCallStatus: 'none',
        coBrowseStatus: 'none',
        messages: [
          {
            id: `smsg-${Date.now().toString(36)}`,
            sender: 'support',
            senderName: 'DownWorksUp সাপোর্ট ডেস্ক',
            text: `আসসালামু আলাইকুম ${input.requesterName.trim() || ''}! আপনার লাইভ সাপোর্ট টোকেন #${tokenNumber} সফলভাবে তৈরি হয়েছে। আমাদের এজেন্ট শীঘ্রই যুক্ত হবেন — চাইলে এখনই আপনার বিস্তারিত লিখে রাখতে পারেন।`,
            createdAt: nowIso,
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setTokens((prev) => {
        const next = [newToken, ...prev];
        writeLocal(LS_KEY_TOKENS, next);
        return next;
      });

      if (alertSoundEnabled) playSupportAlertChime();

      try {
        await setDoc(doc(db, 'supportTokens', newToken.id), newToken);
      } catch {
        // Persist smoothly in localStorage even for guest visitors
      }

      return newToken;
    },
    [highestTokenNumber, counters, user?.uid, visitorClientId, alertSoundEnabled]
  );

  const sendTokenMessage = useCallback(
    async (
      tokenId: string,
      text: string,
      sender: 'user' | 'support',
      senderName: string,
      attachment?: SupportChatAttachment
    ) => {
      const clean = text.trim();
      if (!clean && !attachment) return;
      const nowIso = new Date().toISOString();
      const newMsg = {
        id: `smsg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        sender,
        senderName,
        text: clean,
        ...(attachment ? { attachment } : {}),
        createdAt: nowIso,
      };

      let updatedToken: SupportTokenItem | null = null;
      setTokens((prev) => {
        const next = prev.map((t) => {
          if (t.id !== tokenId) return t;
          updatedToken = {
            ...t,
            messages: [...(t.messages || []), newMsg],
            updatedAt: nowIso,
          };
          return updatedToken;
        });
        writeLocal(LS_KEY_TOKENS, next);
        return next;
      });

      if (updatedToken) {
        try {
          await setDoc(doc(db, 'supportTokens', tokenId), updatedToken);
        } catch {
          // fallback persisted locally
        }
      }
    },
    []
  );

  const updateTokenField = useCallback(
    async (tokenId: string, patch: Partial<SupportTokenItem>) => {
      const nowIso = new Date().toISOString();
      let updatedToken: SupportTokenItem | null = null;
      setTokens((prev) => {
        const next = prev.map((t) => {
          if (t.id !== tokenId) return t;
          updatedToken = { ...t, ...patch, updatedAt: nowIso };
          return updatedToken;
        });
        writeLocal(LS_KEY_TOKENS, next);
        return next;
      });
      if (updatedToken) {
        try {
          await setDoc(doc(db, 'supportTokens', tokenId), updatedToken);
        } catch {
          // local sync ready
        }
      }
    },
    []
  );

  const cancelMyToken = useCallback(
    async (tokenId: string) => {
      await updateTokenField(tokenId, { status: 'cancelled' });
    },
    [updateTokenField]
  );

  const requestVideoCall = useCallback(
    async (tokenId: string) => {
      await updateTokenField(tokenId, { videoCallStatus: 'requested' });
      await sendTokenMessage(
        tokenId,
        '📹 ইউজার লাইভ ভিডিও / স্ক্রিন সাপোর্ট কলের অনুরোধ পাঠিয়েছেন।',
        'user',
        'System'
      );
    },
    [updateTokenField, sendTokenMessage]
  );

  const respondCoBrowse = useCallback(
    async (tokenId: string, accepted: boolean) => {
      await updateTokenField(tokenId, {
        coBrowseStatus: accepted ? 'accepted' : 'declined',
      });
      await sendTokenMessage(
        tokenId,
        accepted
          ? '✅ ইউজার গাইডেড কো-ব্রাউজ সহায়তা অনুমোদন করেছেন।'
          : '❌ ইউজার কো-ব্রাউজ অনুরোধ বাতিল করেছেন।',
        'user',
        'System'
      );
    },
    [updateTokenField, sendTokenMessage]
  );

  const submitTokenFeedback = useCallback(
    async (tokenId: string, rating: number, comment: string) => {
      await updateTokenField(tokenId, {
        csatRating: Math.max(1, Math.min(5, rating)),
        csatComment: comment.trim().slice(0, 400),
      });
    },
    [updateTokenField]
  );

  const submitSupportTicket = useCallback(
    async (input: {
      category: SupportCategoryId;
      topic: string;
      name: string;
      contact: string;
      message: string;
    }): Promise<SupportContactTicket> => {
      const nowIso = new Date().toISOString();
      const codeNum = 1025 + tickets.length + Math.floor(Math.random() * 50);
      const newTicket: SupportContactTicket = {
        id: `dwu-tkt-${Date.now().toString(36)}`,
        ticketCode: `DWU-${codeNum}`,
        category: input.category,
        topic: input.topic,
        name: input.name.trim(),
        contact: input.contact.trim(),
        message: input.message.trim(),
        userId: user?.uid || '',
        status: 'open',
        replies: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setTickets((prev) => {
        const next = [newTicket, ...prev];
        writeLocal(LS_KEY_TICKETS, next);
        return next;
      });
      try {
        await setDoc(doc(db, 'supportTickets', newTicket.id), newTicket);
      } catch {
        // local sync persisted
      }
      return newTicket;
    },
    [tickets.length, user?.uid]
  );

  const adminUpdateTokenStatus = useCallback(
    async (tokenId: string, status: SupportTokenStatus, counterNumber?: string) => {
      const target = tokens.find((t) => t.id === tokenId);
      await updateTokenField(tokenId, {
        status,
        ...(counterNumber ? { counterNumber } : {}),
      });
      if (status === 'serving' && alertSoundEnabled) {
        playSupportAlertChime();
      }
      if (target) {
        await recordAuditLog(
          `SUPPORT_TOKEN_${status.toUpperCase()}`,
          `টোকেন #${target.tokenNumber} (${target.requesterName}) স্ট্যাটাস "${status}" আপডেট করা হয়েছে।`,
          `Token #${target.tokenNumber} (${target.requesterName}) status updated to "${status}".`
        );
      }
    },
    [tokens, updateTokenField, alertSoundEnabled, recordAuditLog]
  );

  const adminUpdateTokenPriority = useCallback(
    async (tokenId: string, priority: SupportPriority) => {
      await updateTokenField(tokenId, { priority });
    },
    [updateTokenField]
  );

  const adminDecideVideoCall = useCallback(
    async (tokenId: string, approved: boolean) => {
      await updateTokenField(tokenId, {
        videoCallStatus: approved ? 'approved' : 'rejected',
      });
      await sendTokenMessage(
        tokenId,
        approved
          ? '🎥 সাপোর্ট এজেন্ট আপনার লাইভ ভিডিও কল অনুমোদন করেছেন! কল সেশন প্রস্তুত।'
          : 'ভিডিও কল অনুরোধটি এই মুহূর্তে গ্রহণ করা সম্ভব হয়নি; অনুগ্রহ করে লাইভ চ্যাটে চালিয়ে যান।',
        'support',
        'DownWorksUp Support Agent'
      );
    },
    [updateTokenField, sendTokenMessage]
  );

  const adminTriggerCoBrowse = useCallback(
    async (tokenId: string) => {
      await updateTokenField(tokenId, { coBrowseStatus: 'requested' });
      await sendTokenMessage(
        tokenId,
        '🖥️ সাপোর্ট এজেন্ট আপনাকে গাইড করার জন্য কো-ব্রাউজ অনুমতি চেয়েছেন।',
        'support',
        'DownWorksUp Support Agent'
      );
    },
    [updateTokenField, sendTokenMessage]
  );

  const adminSaveInternalNote = useCallback(
    async (tokenId: string, note: string) => {
      await updateTokenField(tokenId, { internalNote: note.slice(0, 600) });
    },
    [updateTokenField]
  );

  const adminDeleteToken = useCallback(
    async (tokenId: string) => {
      const target = tokens.find((t) => t.id === tokenId);
      setTokens((prev) => {
        const next = prev.filter((t) => t.id !== tokenId);
        writeLocal(LS_KEY_TOKENS, next);
        return next;
      });
      try {
        await deleteDoc(doc(db, 'supportTokens', tokenId));
      } catch {
        // ignore
      }
      if (target) {
        await recordAuditLog(
          'SUPPORT_TOKEN_DELETED',
          `টোকেন #${target.tokenNumber} অ্যাডমিন দ্বারা স্থায়ীভাবে মুছে ফেলা হয়েছে।`,
          `Support token #${target.tokenNumber} permanently deleted by admin.`
        );
      }
    },
    [tokens, recordAuditLog]
  );

  const adminReplyTicket = useCallback(
    async (ticketId: string, replyText: string, nextStatus: SupportTicketStatus) => {
      const clean = replyText.trim();
      const nowIso = new Date().toISOString();
      let updated: SupportContactTicket | null = null;

      setTickets((prev) => {
        const next = prev.map((t) => {
          if (t.id !== ticketId) return t;
          const nextReplies = clean
            ? [
                ...(t.replies || []),
                {
                  id: `rep-${Date.now().toString(36)}`,
                  sender: 'admin' as const,
                  senderName: 'DownWorksUp Support Desk',
                  text: clean,
                  createdAt: nowIso,
                },
              ]
            : t.replies || [];
          updated = { ...t, status: nextStatus, replies: nextReplies, updatedAt: nowIso };
          return updated;
        });
        writeLocal(LS_KEY_TICKETS, next);
        return next;
      });

      if (updated) {
        try {
          await setDoc(doc(db, 'supportTickets', ticketId), updated);
        } catch {
          // ignore
        }
        await recordAuditLog(
          'SUPPORT_TICKET_REPLIED',
          `টিকিট ${(updated as SupportContactTicket).ticketCode} উত্তর ও স্ট্যাটাস (${nextStatus}) আপডেট হয়েছে।`,
          `Support ticket ${(updated as SupportContactTicket).ticketCode} replied & set to ${nextStatus}.`
        );
      }
    },
    [recordAuditLog]
  );

  const adminUpdateSupportConfig = useCallback(
    async (next: SupportConfig) => {
      const stamped: SupportConfig = { ...next, updatedAt: new Date().toISOString() };
      setConfig(stamped);
      setAlertSoundEnabledState(stamped.alertSoundEnabled !== false);
      writeLocal(LS_KEY_CONFIG, stamped);
      try {
        await setDoc(doc(db, 'supportConfig', 'global'), stamped);
      } catch {
        // ignore
      }
      await recordAuditLog(
        'SUPPORT_CONFIG_UPDATED',
        'লাইভ চ্যাট সময়সূচী, কল সুইচ ও টোকেন মনিটর ব্যানার আপডেট করা হয়েছে।',
        'Live chat schedule, call switches & queue monitor banner updated.'
      );
    },
    [recordAuditLog]
  );

  const adminAddCounter = useCallback(
    async (counterNumber: string, label: string, agentName?: string) => {
      const cleanNum = counterNumber.trim().padStart(2, '0');
      const item: SupportCounterItem = {
        id: `counter-${cleanNum}-${Date.now().toString(36)}`,
        counterNumber: cleanNum,
        label: label.trim() || `সাপোর্ট ডেস্ক ${cleanNum}`,
        active: true,
        agentName: agentName?.trim() || 'Support Agent',
        createdAt: new Date().toISOString(),
      };
      setCounters((prev) => {
        const next = [...prev, item];
        writeLocal(LS_KEY_COUNTERS, next);
        return next;
      });
      try {
        await setDoc(doc(db, 'supportCounters', item.id), item);
      } catch {
        // ignore
      }
    },
    []
  );

  const adminToggleCounter = useCallback(async (counterId: string) => {
    let toggled: SupportCounterItem | null = null;
    setCounters((prev) => {
      const next = prev.map((c) => {
        if (c.id !== counterId) return c;
        toggled = { ...c, active: !c.active };
        return toggled;
      });
      writeLocal(LS_KEY_COUNTERS, next);
      return next;
    });
    if (toggled) {
      try {
        await updateDoc(doc(db, 'supportCounters', counterId), {
          active: (toggled as SupportCounterItem).active,
        });
      } catch {
        // ignore
      }
    }
  }, []);

  const adminDeleteCounter = useCallback(async (counterId: string) => {
    setCounters((prev) => {
      const next = prev.filter((c) => c.id !== counterId);
      writeLocal(LS_KEY_COUNTERS, next);
      return next;
    });
    try {
      await deleteDoc(doc(db, 'supportCounters', counterId));
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<SupportContextValue>(
    () => ({
      config,
      counters,
      tokens,
      tickets,
      auditLogs,
      visitorClientId,
      myTokens,
      nowServingToken,
      waitingCount,
      openTicketsCount,
      queueBoardTokens,
      highestTokenNumber,
      alertSoundEnabled,
      setAlertSoundEnabled,
      modalOpen,
      modalMode,
      modalCategory,
      modalTopic,
      openSupportModal,
      closeSupportModal,
      bookSupportToken,
      sendTokenMessage,
      cancelMyToken,
      requestVideoCall,
      respondCoBrowse,
      submitTokenFeedback,
      submitSupportTicket,
      adminUpdateTokenStatus,
      adminUpdateTokenPriority,
      adminDecideVideoCall,
      adminTriggerCoBrowse,
      adminSaveInternalNote,
      adminDeleteToken,
      adminReplyTicket,
      adminUpdateSupportConfig,
      adminAddCounter,
      adminToggleCounter,
      adminDeleteCounter,
      recordAuditLog,
    }),
    [
      config,
      counters,
      tokens,
      tickets,
      auditLogs,
      visitorClientId,
      myTokens,
      nowServingToken,
      waitingCount,
      openTicketsCount,
      queueBoardTokens,
      highestTokenNumber,
      alertSoundEnabled,
      setAlertSoundEnabled,
      modalOpen,
      modalMode,
      modalCategory,
      modalTopic,
      openSupportModal,
      closeSupportModal,
      bookSupportToken,
      sendTokenMessage,
      cancelMyToken,
      requestVideoCall,
      respondCoBrowse,
      submitTokenFeedback,
      submitSupportTicket,
      adminUpdateTokenStatus,
      adminUpdateTokenPriority,
      adminDecideVideoCall,
      adminTriggerCoBrowse,
      adminSaveInternalNote,
      adminDeleteToken,
      adminReplyTicket,
      adminUpdateSupportConfig,
      adminAddCounter,
      adminToggleCounter,
      adminDeleteCounter,
      recordAuditLog,
    ]
  );

  return <SupportContext.Provider value={value}>{children}</SupportContext.Provider>;
}

export function useSupport(): SupportContextValue {
  const ctx = useContext(SupportContext);
  if (!ctx) {
    throw new Error('useSupport must be used inside SupportProvider');
  }
  return ctx;
}
