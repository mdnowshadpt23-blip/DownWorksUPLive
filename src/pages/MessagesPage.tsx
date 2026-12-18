import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  StickyNote,
  Users,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { ImageWithFallback } from '../components/ImageWithFallback';
import {
  formatAccountLiveDate,
  formatOnlineForDuration,
  formatRelativeDuration,
  getClientPresence,
  getFreelancerPresence,
  usePresenceMinuteTick,
} from '../data/presenceTracker';
import type { AppRoute, ChatMessage } from '../types/marketplace';

interface MessagesPageProps {
  initialConversationId?: string;
  onNavigate: (route: AppRoute, id?: string) => void;
}

function formatMessageTime(ts?: { toDate?: () => Date }): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  try {
    return ts.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function formatListDate(ts?: { toDate?: () => Date }): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  try {
    const d = ts.toDate();
    const now = new Date();
    const sameDay =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();
    return sameDay
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export function MessagesPage({ initialConversationId, onNavigate }: MessagesPageProps) {
  const {
    user,
    activeRole,
    allFreelancers,
    conversations,
    unreadMessagesCount,
    signInWithGoogle,
    sendChatMessage,
    markConversationRead,
    saveConversationNote,
    subscribeConversationMessages,
  } = useMarketplace();
  const { lang, t } = useLanguage();
  const presenceTick = usePresenceMinuteTick();

  const [selectedId, setSelectedId] = useState<string>(initialConversationId || '');
  const [listSearch, setListSearch] = useState('');
  const [onlyUnread, setOnlyUnread] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [showAttachInput, setShowAttachInput] = useState(false);
  const [sending, setSending] = useState(false);

  // Right inspector accordions (Upwork-style right panel)
  const [showInspector, setShowInspector] = useState(true);
  const [openSearchPanel, setOpenSearchPanel] = useState(false);
  const [threadSearch, setThreadSearch] = useState('');
  const [openPeoplePanel, setOpenPeoplePanel] = useState(true);
  const [openFilesPanel, setOpenFilesPanel] = useState(false);
  const [openNotesPanel, setOpenNotesPanel] = useState(true);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSavedFlag, setNoteSavedFlag] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  // Sync initialConversationId prop when navigating from notification / profile
  useEffect(() => {
    if (initialConversationId) {
      setSelectedId(initialConversationId);
    }
  }, [initialConversationId]);

  // Default to first conversation when conversations load
  useEffect(() => {
    if (!selectedId && conversations.length > 0) {
      setSelectedId(conversations[0].id);
    } else if (selectedId && conversations.length > 0) {
      const exists = conversations.some((c) => c.id === selectedId);
      if (!exists) setSelectedId(conversations[0].id);
    }
  }, [conversations, selectedId]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId) || null,
    [conversations, selectedId]
  );

  // Subscribe to real-time messages for selected conversation
  useEffect(() => {
    if (!selectedId || !user) {
      setMessages([]);
      return;
    }
    const unsub = subscribeConversationMessages(selectedId, (items) => {
      setMessages(items);
    });
    return () => unsub();
  }, [selectedId, user, subscribeConversationMessages]);

  // Mark conversation read whenever activeConversation has current user in unreadBy
  useEffect(() => {
    if (!user || !activeConversation) return;
    if (activeConversation.unreadBy.includes(user.uid)) {
      void markConversationRead(activeConversation.id);
    }
  }, [user, activeConversation, markConversationRead]);

  // Load saved personal note for active conversation
  useEffect(() => {
    if (!user || !activeConversation) {
      setNoteDraft('');
      return;
    }
    setNoteDraft(activeConversation.personalNotes?.[user.uid] || '');
    setNoteSavedFlag(false);
  }, [user, activeConversation]);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedId]);

  const filteredConversations = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return conversations.filter((c) => {
      if (onlyUnread && user && !c.unreadBy.includes(user.uid)) return false;
      if (!q) return true;
      const names = Object.values(c.participantNames).join(' ').toLowerCase();
      return (
        names.includes(q) ||
        c.jobTitle.toLowerCase().includes(q) ||
        c.lastMessageText.toLowerCase().includes(q)
      );
    });
  }, [conversations, listSearch, onlyUnread, user]);

  const otherParticipant = useMemo(() => {
    if (!user || !activeConversation) return null;
    const otherId =
      activeConversation.participantIds.find((id) => id !== user.uid) ||
      activeConversation.participantIds[0];
    return {
      id: otherId,
      name: activeConversation.participantNames[otherId] || 'DownWorksUp Member',
      role: activeConversation.participantRoles[otherId] || '',
      avatar: activeConversation.participantAvatars[otherId] || '',
    };
  }, [user, activeConversation]);

  const otherPresence = useMemo(() => {
    if (!otherParticipant) return null;
    const normalizedId = otherParticipant.id.replace(/^catalog_/, '');
    const matchedFl = allFreelancers.find(
      (f) => f.id === normalizedId || f.ownerId === otherParticipant.id
    );
    if (matchedFl) {
      return getFreelancerPresence(matchedFl, user?.uid, presenceTick);
    }
    return getClientPresence(
      otherParticipant.id,
      otherParticipant.name,
      'Bangladesh',
      user?.uid,
      presenceTick
    );
  }, [otherParticipant, allFreelancers, user?.uid, presenceTick]);

  const threadSearchMatches = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return [];
    return messages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) || (m.attachmentName || '').toLowerCase().includes(q)
    );
  }, [messages, threadSearch]);

  const sharedAttachments = useMemo(
    () => messages.filter((m) => Boolean(m.attachmentName?.trim())),
    [messages]
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draft.trim()) return;
    setSending(true);
    try {
      const ok = await sendChatMessage(activeConversation.id, draft, attachmentName);
      if (ok) {
        setDraft('');
        setAttachmentName('');
        setShowAttachInput(false);
      }
    } finally {
      setSending(false);
    }
  };

  const handleSaveNote = async () => {
    if (!activeConversation) return;
    setSavingNote(true);
    try {
      await saveConversationNote(activeConversation.id, noteDraft);
      setNoteSavedFlag(true);
    } finally {
      setSavingNote(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)] flex items-center justify-center p-6">
        <div className="bg-white border border-[#D8DFDA] rounded-lg max-w-md w-full p-8 text-center">
          <div className="w-12 h-12 mx-auto rounded-lg bg-[#E8F4EF] text-[#006A4E] flex items-center justify-center mb-4">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#0A0C0B]">
            {t('মেসেজ ও সরাসরি চ্যাট', 'Messages & Direct Chat')}
          </h1>
          <p className="text-sm text-[#262B28] mt-2 leading-relaxed">
            {t(
              'ক্লায়েন্ট বা ফ্রিল্যান্সারদের সাথে রিয়েল-টাইমে মেসেজ বিনিময় করতে আপনার অ্যাকাউন্টে লগইন করুন।',
              'Sign in to your DownWorksUp account to exchange real-time messages with clients and freelancers.'
            )}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-4 py-2 text-sm font-medium text-[#0A0C0B] border border-[#D8DFDA] hover:bg-[#F3F8F5] rounded-lg cursor-pointer"
            >
              {t('লগ ইন', 'Log In')}
            </button>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] rounded-lg cursor-pointer"
            >
              {t('Google দিয়ে সাইন ইন', 'Continue with Google')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 py-5">
        <div className="bg-white border border-[#D8DFDA] rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-7rem)]">
          {/* LEFT COLUMN: Conversation List (Upwork-style green active highlight) */}
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#D8DFDA] flex flex-col bg-white">
            <div className="p-4 border-b border-[#E8EEEA] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-display text-xl font-bold text-[#0A0C0B]">
                  {t('মেসেজসমূহ', 'Messages')}
                </h1>
                {unreadMessagesCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-[3px] bg-[#D92338] text-white font-mono text-xs font-bold tabular-nums">
                    {unreadMessagesCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#4A524D] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={listSearch}
                    onChange={(e) => setListSearch(e.target.value)}
                    placeholder={t('কথোপকথন খুঁজুন...', 'Search messages...')}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyUnread((prev) => !prev)}
                  className={`px-2.5 py-2 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                    onlyUnread
                      ? 'bg-[#006A4E] text-white border-[#006A4E]'
                      : 'bg-white text-[#262B28] border-[#D8DFDA] hover:bg-[#F3F8F5]'
                  }`}
                >
                  {t('অপঠিত', 'Unread')}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#EEF2EF]">
              {filteredConversations.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm font-semibold text-[#0A0C0B]">
                    {t('কোনো মেসেজ পাওয়া যায়নি', 'No conversations yet')}
                  </p>
                  <p className="text-xs text-[#4A524D] mt-1 leading-relaxed">
                    {activeRole === 'client'
                      ? t(
                          'ট্যালেন্ট প্রোফাইল বা প্রস্তাবনা থেকে যেকোনো ফ্রিল্যান্সারকে সরাসরি মেসেজ পাঠান।',
                          'Open any specialist profile or proposal to start a direct chat.'
                        )
                      : t(
                          'ক্লায়েন্টদের সাথে কথোপকথন শুরু হলে তা এখানে রিয়েল-টাইমে দেখা যাবে।',
                          'Conversations with hiring teams and support will appear here in real time.'
                        )}
                  </p>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const otherId =
                    conv.participantIds.find((id) => id !== user.uid) || conv.participantIds[0];
                  const otherName = conv.participantNames[otherId] || 'DownWorksUp';
                  const otherAvatar = conv.participantAvatars[otherId] || '';
                  const isActive = conv.id === activeConversation?.id;
                  const isUnread = conv.unreadBy.includes(user.uid);

                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSelectedId(conv.id)}
                      className={`w-full text-left px-3.5 py-3.5 flex items-start gap-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#006A4E] text-white'
                          : 'bg-white hover:bg-[#F3F8F5] text-[#0A0C0B]'
                      }`}
                    >
                      <ImageWithFallback
                        src={otherAvatar}
                        alt={otherName}
                        fallbackLabel={otherName}
                        className="w-10 h-10 rounded-full object-cover shrink-0 border border-white/40"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p
                            className={`text-sm font-semibold truncate ${
                              isActive ? 'text-white' : 'text-[#0A0C0B]'
                            }`}
                          >
                            {otherName}
                          </p>
                          <span
                            className={`text-[11px] font-mono tabular-nums shrink-0 ${
                              isActive ? 'text-[#D6E8E0]' : 'text-[#4A524D]'
                            }`}
                          >
                            {formatListDate(conv.updatedAt)}
                          </span>
                        </div>
                        <p
                          className={`text-xs truncate mt-0.5 ${
                            isActive ? 'text-[#E8F4EF]' : 'text-[#262B28] font-medium'
                          }`}
                        >
                          {conv.jobTitle}
                        </p>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <p
                            className={`text-xs truncate ${
                              isActive
                                ? 'text-white/90'
                                : isUnread
                                  ? 'text-[#0A0C0B] font-semibold'
                                  : 'text-[#4A524D]'
                            }`}
                          >
                            {conv.lastSenderId === user.uid ? `${t('আপনি', 'You')}: ` : ''}
                            {conv.lastMessageText}
                          </p>
                          {isUnread && !isActive && (
                            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-[3px] bg-[#D92338] text-white font-mono text-[10px] font-bold tabular-nums shrink-0">
                              1
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* CENTER COLUMN: Active Conversation Thread & Composer */}
          <section
            className={`${
              showInspector ? 'lg:col-span-6' : 'lg:col-span-9'
            } flex flex-col bg-white border-b lg:border-b-0 ${
              showInspector ? 'lg:border-r border-[#D8DFDA]' : ''
            }`}
          >
            {!activeConversation || !otherParticipant ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                <MessageSquare className="w-10 h-10 text-[#006A4E]/40 mb-3" />
                <p className="font-display text-base font-semibold text-[#0A0C0B]">
                  {t('একটি কথোপকথন নির্বাচন করুন', 'Select a conversation')}
                </p>
                <p className="text-xs text-[#4A524D] mt-1 max-w-sm">
                  {t(
                    'বাম পাশের তালিকা থেকে যেকোনো কথোপকথনে ক্লিক করে সরাসরি মেসেজ আদান-প্রদান করুন।',
                    'Pick a thread from the left list to read and send live messages.'
                  )}
                </p>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <div className="px-5 py-4 border-b border-[#D8DFDA] flex items-center justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-3">
                    <div className="relative shrink-0">
                      <ImageWithFallback
                        src={otherParticipant.avatar}
                        alt={otherParticipant.name}
                        fallbackLabel={otherParticipant.name}
                        className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#D8DFDA]"
                      />
                      {otherPresence && (
                        <span
                          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white dark:ring-[#0D211A] ${
                            otherPresence.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                          }`}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-base font-bold text-[#0A0C0B] truncate">
                          {otherParticipant.name}
                        </h2>
                        {otherPresence && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              otherPresence.isOnline
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#00503A] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-700/60'
                                : 'bg-[#F3F5F4] dark:bg-[#132920] text-[#4A524D] dark:text-[#A9C2B6] border border-[#D8DFDA] dark:border-[#1E4435]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                otherPresence.isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                              }`}
                            />
                            {otherPresence.isOnline
                              ? `${t('এখন অনলাইন', 'Online now')} · ${formatOnlineForDuration(otherPresence.onlineDurationMinutes, lang)}`
                              : t(
                                  `${formatRelativeDuration(otherPresence.offlineMinutesAgo, 'bn')} অফলাইনে গেছেন · সর্বশেষ অনলাইন ${formatRelativeDuration(otherPresence.offlineMinutesAgo, 'bn')}`,
                                  `Offline ${formatRelativeDuration(otherPresence.offlineMinutesAgo, 'en')} · Last online ${formatRelativeDuration(otherPresence.offlineMinutesAgo, 'en')}`
                                )}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#4A524D] truncate flex items-center gap-1.5 mt-0.5">
                        <Briefcase className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                        <span className="truncate">{activeConversation.jobTitle}</span>
                        {otherPresence && (
                          <span className="hidden sm:inline text-[11px] text-[#6B5016] dark:text-[#E5C784] shrink-0">
                            · {t('লাইভ:', 'Live:')}{' '}
                            {formatAccountLiveDate(otherPresence.accountLiveIso, lang)}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInspector((prev) => !prev)}
                    className="px-3 py-1.5 text-xs font-medium text-[#0A0C0B] border border-[#D8DFDA] hover:bg-[#F3F8F5] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showInspector ? t('প্যানেল লুকান', 'Hide Info') : t('বিস্তারিত', 'Details')}
                  </button>
                </div>

                {/* Message Feed */}
                <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4 bg-[#FAFBF9]">
                  {messages.length === 0 ? (
                    <div className="text-center py-12 text-xs text-[#4A524D]">
                      {t('এই কথোপকথনে এখনো কোনো বার্তা নেই।', 'No messages in this thread yet.')}
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.senderId === user.uid;
                      const senderAvatar = activeConversation.participantAvatars[msg.senderId] || '';
                      return (
                        <div
                          key={msg.id}
                          className={`flex items-start gap-3 ${
                            isMine ? 'bg-[#E8F4EF]/70 border border-[#006A4E]/15' : 'bg-white border border-[#E4EAE6]'
                          } rounded-lg p-3.5`}
                        >
                          <ImageWithFallback
                            src={senderAvatar}
                            alt={msg.senderName}
                            fallbackLabel={msg.senderName}
                            className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#D8DFDA]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="text-sm font-semibold text-[#0A0C0B]">
                                {msg.senderName}
                                {isMine && (
                                  <span className="ml-1.5 text-[11px] font-normal text-[#006A4E]">
                                    ({t('আপনি', 'You')})
                                  </span>
                                )}
                              </p>
                              <span className="text-[11px] font-mono text-[#4A524D] tabular-nums shrink-0">
                                {formatMessageTime(msg.createdAt)}
                              </span>
                            </div>
                            <p className="text-sm text-[#141816] mt-1 leading-relaxed whitespace-pre-line break-words">
                              {msg.text}
                            </p>
                            {msg.attachmentName && (
                              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-[#D8DFDA] rounded-md text-xs text-[#0A0C0B]">
                                <FileText className="w-3.5 h-3.5 text-[#D92338] shrink-0" />
                                <span className="font-medium">{msg.attachmentName}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* Composer */}
                <form
                  onSubmit={(e) => void handleSend(e)}
                  className="p-4 border-t border-[#D8DFDA] bg-white space-y-2.5"
                >
                  {showAttachInput && (
                    <div className="flex items-center gap-2 bg-[#F6F7F5] border border-[#D8DFDA] rounded-lg px-3 py-2">
                      <Paperclip className="w-4 h-4 text-[#006A4E] shrink-0" />
                      <input
                        type="text"
                        maxLength={160}
                        value={attachmentName}
                        onChange={(e) => setAttachmentName(e.target.value)}
                        placeholder={t(
                          'ফাইলের নাম বা লিংক লিখুন (যেমন: Design_Brief.pdf)',
                          'Enter file name or link (e.g., Design_Feedback.pdf)'
                        )}
                        className="flex-1 text-xs bg-transparent text-[#0A0C0B] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setAttachmentName('');
                          setShowAttachInput(false);
                        }}
                        className="p-1 text-[#4A524D] hover:text-[#0A0C0B] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAttachInput((prev) => !prev)}
                      title={t('ফাইল রেফারেন্স যুক্ত করুন', 'Attach file reference')}
                      className={`p-2.5 rounded-lg border transition-colors shrink-0 cursor-pointer ${
                        showAttachInput || attachmentName
                          ? 'border-[#006A4E] bg-[#E8F4EF] text-[#00503A]'
                          : 'border-[#D8DFDA] text-[#4A524D] hover:text-[#0A0C0B] hover:bg-[#F3F8F5]'
                      }`}
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>
                    <textarea
                      rows={2}
                      maxLength={2000}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          void handleSend(e);
                        }
                      }}
                      placeholder={t(
                        'মেসেজ লিখুন... (Enter চেপে পাঠান)',
                        'Send a message... (Press Enter to send)'
                      )}
                      className="flex-1 px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg resize-none focus:outline-none focus:border-[#006A4E]"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      {t('পাঠান', 'Send')}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>

          {/* RIGHT COLUMN: Context & Tools Inspector (Upwork-style right panel) */}
          {showInspector && activeConversation && otherParticipant && (
            <aside className="lg:col-span-3 bg-[#FAFBF9] flex flex-col divide-y divide-[#D8DFDA]">
              {/* Contact Card */}
              <div className="p-5 text-center bg-white">
                <ImageWithFallback
                  src={otherParticipant.avatar}
                  alt={otherParticipant.name}
                  fallbackLabel={otherParticipant.name}
                  className="w-16 h-16 rounded-full object-cover mx-auto border border-[#D8DFDA]"
                />
                <h3 className="font-display text-base font-bold text-[#0A0C0B] mt-3">
                  {otherParticipant.name}
                </h3>
                {otherParticipant.role && (
                  <p className="text-xs text-[#4A524D] mt-0.5">{otherParticipant.role}</p>
                )}
                <div className="mt-4 flex items-center justify-center gap-2">
                  {activeRole === 'client' ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('client-dashboard')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                    >
                      {t('ক্লায়েন্ট হাব', 'Client Hub')}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('freelancer-dashboard')}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                    >
                      {t('ফ্রিল্যান্সার হাব', 'Freelancer Hub')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('billing')}
                    className="px-3 py-1.5 text-xs font-medium text-[#0A0C0B] border border-[#D8DFDA] hover:bg-[#F3F8F5] rounded-md cursor-pointer"
                  >
                    {t('বিলিং (৳)', 'Billing (৳)')}
                  </button>
                </div>
              </div>

              {/* Search Messages */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => setOpenSearchPanel((p) => !p)}
                  className="w-full flex items-center justify-between text-sm font-semibold text-[#0A0C0B] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="w-4 h-4 text-[#006A4E]" />
                    {t('মেসেজ খুঁজুন', 'Search messages')}
                  </span>
                  {openSearchPanel ? (
                    <ChevronUp className="w-4 h-4 text-[#4A524D]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#4A524D]" />
                  )}
                </button>
                {openSearchPanel && (
                  <div className="mt-3 space-y-2">
                    <input
                      type="text"
                      value={threadSearch}
                      onChange={(e) => setThreadSearch(e.target.value)}
                      placeholder={t('এই চ্যাটে খুঁজুন...', 'Search in this chat...')}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                    />
                    {threadSearch.trim() && (
                      <div className="max-h-36 overflow-y-auto space-y-1.5">
                        {threadSearchMatches.length === 0 ? (
                          <p className="text-xs text-[#4A524D]">
                            {t('কোনো মিল পাওয়া যায়নি।', 'No matching messages.')}
                          </p>
                        ) : (
                          threadSearchMatches.map((m) => (
                            <div
                              key={m.id}
                              className="p-2 bg-white border border-[#E4EAE6] rounded text-xs"
                            >
                              <p className="font-semibold text-[#0A0C0B]">{m.senderName}</p>
                              <p className="text-[#262B28] line-clamp-2">{m.text}</p>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* People */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => setOpenPeoplePanel((p) => !p)}
                  className="w-full flex items-center justify-between text-sm font-semibold text-[#0A0C0B] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#006A4E]" />
                    {t('অংশগ্রহণকারী', 'People')}
                  </span>
                  {openPeoplePanel ? (
                    <ChevronUp className="w-4 h-4 text-[#4A524D]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#4A524D]" />
                  )}
                </button>
                {openPeoplePanel && (
                  <ul className="mt-3 space-y-2 text-xs">
                    {activeConversation.participantIds.map((pid) => (
                      <li key={pid} className="flex items-center gap-2.5">
                        <ImageWithFallback
                          src={activeConversation.participantAvatars[pid] || ''}
                          alt={activeConversation.participantNames[pid] || pid}
                          fallbackLabel={activeConversation.participantNames[pid] || 'M'}
                          className="w-7 h-7 rounded-full object-cover border border-[#D8DFDA] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#0A0C0B] truncate">
                            {activeConversation.participantNames[pid] || 'Member'}
                            {pid === user.uid ? ` (${t('আপনি', 'You')})` : ''}
                          </p>
                          <p className="text-[11px] text-[#4A524D] truncate">
                            {activeConversation.participantRoles[pid] || ''}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Files & Links */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => setOpenFilesPanel((p) => !p)}
                  className="w-full flex items-center justify-between text-sm font-semibold text-[#0A0C0B] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-[#006A4E]" />
                    {t('ফাইল ও লিংক', 'Files and links')} ({sharedAttachments.length})
                  </span>
                  {openFilesPanel ? (
                    <ChevronUp className="w-4 h-4 text-[#4A524D]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#4A524D]" />
                  )}
                </button>
                {openFilesPanel && (
                  <div className="mt-3 space-y-1.5 text-xs">
                    {sharedAttachments.length === 0 ? (
                      <p className="text-[#4A524D]">
                        {t('এখনো কোনো ফাইল শেয়ার হয়নি।', 'No files shared yet.')}
                      </p>
                    ) : (
                      sharedAttachments.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center gap-2 p-2 bg-white border border-[#E4EAE6] rounded-md"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#D92338] shrink-0" />
                          <span className="truncate font-medium text-[#0A0C0B]">
                            {m.attachmentName}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Personal Notepad */}
              <div className="p-4">
                <button
                  type="button"
                  onClick={() => setOpenNotesPanel((p) => !p)}
                  className="w-full flex items-center justify-between text-sm font-semibold text-[#0A0C0B] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <StickyNote className="w-4 h-4 text-[#006A4E]" />
                    {t('ব্যক্তিগত নোটপ্যাড', 'Personal notepad')}
                  </span>
                  {openNotesPanel ? (
                    <ChevronUp className="w-4 h-4 text-[#4A524D]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#4A524D]" />
                  )}
                </button>
                {openNotesPanel && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      rows={4}
                      maxLength={1000}
                      value={noteDraft}
                      onChange={(e) => {
                        setNoteDraft(e.target.value);
                        setNoteSavedFlag(false);
                      }}
                      placeholder={t(
                        'শুধুমাত্র আপনার জন্য ব্যক্তিগত নোট লিখুন...',
                        'Private notes visible only to you...'
                      )}
                      className="w-full p-2.5 text-xs bg-white border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                    />
                    <div className="flex items-center justify-between">
                      {noteSavedFlag ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#006A4E]">
                          <Check className="w-3.5 h-3.5" />
                          {t('সংরক্ষিত', 'Saved')}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#4A524D]">
                          {t('ব্যক্তিগত সংরক্ষণ', 'Synced privately')}
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={savingNote}
                        onClick={() => void handleSaveNote()}
                        className="px-3 py-1 text-xs font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-md cursor-pointer"
                      >
                        {savingNote ? t('সেভ হচ্ছে...', 'Saving...') : t('সেভ করুন', 'Save Note')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
