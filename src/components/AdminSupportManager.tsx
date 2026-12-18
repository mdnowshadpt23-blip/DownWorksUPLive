import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Headphones,
  Mail,
  MonitorUp,
  Phone,
  Play,
  Plus,
  RotateCcw,
  Save,
  Send,
  Settings,
  SkipForward,
  Star,
  Ticket,
  Trash2,
  Video,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { useSupport } from '../context/SupportContext';
import { getSupportTopicLabel, toBnDigits } from '../data/supportCatalog';
import { BankTokenMonitor } from './BankTokenMonitor';
import type {
  SupportConfig,
  SupportPriority,
  SupportTicketStatus,
  SupportTokenStatus,
} from '../types/support';

type SupportAdminSubTab = 'queue' | 'tickets' | 'settings';

const CANNED_REPLIES = [
  {
    labelBn: 'স্বাগতম ও শুরু',
    labelEn: 'Greeting',
    textBn: 'আসসালামু আলাইকুম! আমি DownWorksUp সাপোর্ট ডেস্ক থেকে বলছি। অনুগ্রহ করে আপনার সমস্যার বিস্তারিত জানান।',
    textEn: 'Assalamu Alaikum! This is the DownWorksUp Support Desk. Please share the details so we can help immediately.',
  },
  {
    labelBn: 'KYC Blue Tick গাইড',
    labelEn: 'KYC Blue Tick',
    textBn: 'আপনার ড্যাশবোর্ডের "ভেরিফিকেশন (KYC)" ট্যাবে ফেস, এনআইডি ও ঠিকানা জমা দিলে আমরা যাচাই করে Blue Tick চালু করে দিচ্ছি।',
    textEn: 'Please submit Face, NID, and Address proof under your Dashboard Verification (KYC) tab and we will activate your Blue Tick promptly.',
  },
  {
    labelBn: 'বিকাশ/নগদ এসক্রো',
    labelEn: 'Escrow & Payout',
    textBn: 'আপনার প্রজেক্ট ফান্ড নিরাপদ ৳ এসক্রোতে রয়েছে। মাইলস্টোন অনুমোদনের পর বিকাশ, নগদ, রকেট বা ব্যাংক অ্যাকাউন্টে উত্তোলন করতে পারবেন।',
    textEn: 'Your milestone funds are safely held in BDT Escrow. Once approved, you can withdraw directly to bKash, Nagad, Rocket, or local bank.',
  },
];

export const AdminSupportManager: React.FC = () => {
  const { lang, t } = useLanguage();
  const { pushToast } = useMarketplace();
  const {
    config,
    counters,
    tokens,
    tickets,
    waitingCount,
    openTicketsCount,
    sendTokenMessage,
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
  } = useSupport();

  const [subTab, setSubTab] = useState<SupportAdminSubTab>('queue');
  const [statusFilter, setStatusFilter] = useState<'all' | SupportTokenStatus>('all');
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(
    tokens.find((tk) => tk.status === 'serving' || tk.status === 'waiting')?.id || tokens[0]?.id || null
  );
  const [agentReply, setAgentReply] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [selectedCounter, setSelectedCounter] = useState<string>(counters[0]?.counterNumber || '01');

  // Ticket reply state
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [ticketStatuses, setTicketStatuses] = useState<Record<string, SupportTicketStatus>>({});

  // Settings draft state
  const [configDraft, setConfigDraft] = useState<SupportConfig>(config);
  const [newCounterNum, setNewCounterNum] = useState('');
  const [newCounterLabel, setNewCounterLabel] = useState('');
  const [newCounterAgent, setNewCounterAgent] = useState('');

  const filteredTokens = useMemo(() => {
    return tokens.filter((tk) => (statusFilter === 'all' ? true : tk.status === statusFilter));
  }, [tokens, statusFilter]);

  const activeToken = useMemo(() => {
    return tokens.find((tk) => tk.id === selectedTokenId) || filteredTokens[0] || null;
  }, [tokens, selectedTokenId, filteredTokens]);

  const handleSendAgentMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeToken || !agentReply.trim()) return;
    await sendTokenMessage(
      activeToken.id,
      agentReply,
      'support',
      `DownWorksUp Desk #${activeToken.counterNumber || '01'}`
    );
    setAgentReply('');
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    await adminUpdateSupportConfig(configDraft);
    pushToast(
      'success',
      t('লাইভ সাপোর্ট সময়সূচী, কল সেটিংস ও মনিটর ব্যানার সেভ হয়েছে।', 'Support schedule, call toggles & TV banner saved.')
    );
  };

  const handleAddCounter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCounterNum.trim() || !newCounterLabel.trim()) return;
    await adminAddCounter(newCounterNum, newCounterLabel, newCounterAgent);
    setNewCounterNum('');
    setNewCounterLabel('');
    setNewCounterAgent('');
    pushToast('success', t('নতুন সাপোর্ট কাউন্টার যুক্ত হয়েছে।', 'New support counter created.'));
  };

  const priorityBadge: Record<SupportPriority, string> = {
    low: 'bg-slate-100 text-slate-700',
    normal: 'bg-blue-50 text-blue-700',
    high: 'bg-amber-100 text-amber-800',
    urgent: 'bg-red-100 text-red-700 font-bold',
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation + Master Call Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('queue')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
              subTab === 'queue'
                ? 'bg-[#1D5BFF] text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Ticket className="w-4 h-4" />
            {t('লাইভ টোকেন কিউ ও চ্যাট', 'Live Token Queue & Chat')}
            <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px]">
              {lang === 'bn' ? toBnDigits(waitingCount) : waitingCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('tickets')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
              subTab === 'tickets'
                ? 'bg-[#1D5BFF] text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Mail className="w-4 h-4" />
            {t('ইমেইল সাপোর্ট টিকিট', 'Email Support Tickets')}
            <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px]">
              {lang === 'bn' ? toBnDigits(openTicketsCount) : openTicketsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setConfigDraft(config);
              setSubTab('settings');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
              subTab === 'settings'
                ? 'bg-[#1D5BFF] text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Settings className="w-4 h-4" />
            {t('কাউন্টার, সময়সূচী ও টিভি ব্যানার', 'Counters, Schedule & TV Banner')}
          </button>
        </div>

        {/* Master Audio & Video Call Switches */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              void adminUpdateSupportConfig({
                ...config,
                supportAudioCallEnabled: !config.supportAudioCallEnabled,
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
              config.supportAudioCallEnabled
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            {config.supportAudioCallEnabled
              ? t('অডিও কল: চালু', 'Audio Call: ON')
              : t('অডিও কল: বন্ধ', 'Audio Call: OFF')}
          </button>

          <button
            type="button"
            onClick={() =>
              void adminUpdateSupportConfig({
                ...config,
                supportVideoCallEnabled: !config.supportVideoCallEnabled,
              })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
              config.supportVideoCallEnabled
                ? 'bg-blue-50 border-blue-300 text-blue-800'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            {config.supportVideoCallEnabled
              ? t('ভিডিও কল: চালু', 'Video Call: ON')
              : t('ভিডিও কল: বন্ধ', 'Video Call: OFF')}
          </button>
        </div>
      </div>

      {/* SUBTAB 1: LIVE TOKEN QUEUE & AGENT CHAT DESK */}
      {subTab === 'queue' && (
        <div className="space-y-6">
          {/* Live Bank-Style Monitor Mirror */}
          <BankTokenMonitor compact showActiveChat={false} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Queue Token List */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-[#0A0C0B] inline-flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-[#1D5BFF]" />
                  {t('সাপোর্ট টোকেন কিউ তালিকা', 'Support Token Queue')}
                </h3>
                <select
                  value={selectedCounter}
                  onChange={(e) => setSelectedCounter(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold bg-white"
                >
                  {counters.map((c) => (
                    <option key={c.id} value={c.counterNumber}>
                      {t(`কাউন্টার ${c.counterNumber}`, `Counter ${c.counterNumber}`)} — {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex flex-wrap gap-1.5">
                {(['all', 'waiting', 'serving', 'completed', 'skipped'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[#1D5BFF] text-white'
                        : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    {st === 'all'
                      ? t('সব', 'All')
                      : st === 'waiting'
                        ? t('অপেক্ষায়', 'Waiting')
                        : st === 'serving'
                          ? t('চলমান', 'Serving')
                          : st === 'completed'
                            ? t('সম্পন্ন', 'Completed')
                            : t('স্কিপড', 'Skipped')}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
                {filteredTokens.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    {t('এই ফিল্টারে কোনো সাপোর্ট টোকেন নেই।', 'No support tokens in this filter.')}
                  </div>
                ) : (
                  filteredTokens.map((tk) => {
                    const selected = activeToken?.id === tk.id;
                    return (
                      <div
                        key={tk.id}
                        onClick={() => {
                          setSelectedTokenId(tk.id);
                          setNoteDraft(tk.internalNote || '');
                        }}
                        className={`p-3.5 cursor-pointer transition-colors ${
                          selected ? 'bg-[#EFF6FF]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-sm font-black text-[#DC2626]">
                                #{tk.tokenNumber}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  tk.status === 'serving'
                                    ? 'bg-[#15803D] text-white'
                                    : tk.status === 'waiting'
                                      ? 'bg-amber-100 text-amber-900'
                                      : tk.status === 'completed'
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {tk.status}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] ${priorityBadge[tk.priority]}`}>
                                {tk.priority}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-[#0A0C0B] mt-1 truncate">
                              {tk.requesterName}
                            </p>
                            <p className="text-xs text-slate-600 truncate">
                              {getSupportTopicLabel(tk.topic, lang)}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {tk.status !== 'serving' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedTokenId(tk.id);
                                  void adminUpdateTokenStatus(tk.id, 'serving', selectedCounter);
                                }}
                                title={t('কল / সার্ভ করুন', 'Call & Serve')}
                                className="px-2.5 py-1 rounded-lg bg-[#15803D] hover:bg-[#14532D] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Play className="w-3 h-3" />
                                {t('কল', 'Call')}
                              </button>
                            )}
                            {tk.status === 'serving' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void adminUpdateTokenStatus(tk.id, 'completed');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#1D5BFF] hover:bg-[#1648CC] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                {t('সম্পন্ন', 'Done')}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right: Active Token Workspace & Live Chat */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {activeToken ? (
                <>
                  <div className="p-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-lg font-black text-[#DC2626]">
                            #{activeToken.tokenNumber}
                          </span>
                          <span className="font-bold text-base text-[#0A0C0B]">
                            {activeToken.requesterName}
                          </span>
                          {activeToken.requesterContact && (
                            <span className="text-xs text-slate-500">({activeToken.requesterContact})</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {getSupportTopicLabel(activeToken.topic, lang)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={activeToken.priority}
                          onChange={(e) =>
                            void adminUpdateTokenPriority(activeToken.id, e.target.value as SupportPriority)
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                        >
                          <option value="low">Low</option>
                          <option value="normal">Normal</option>
                          <option value="high">High</option>
                          <option value="urgent">Urgent</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => void adminUpdateTokenStatus(activeToken.id, 'serving', selectedCounter)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          {t('সার্ভ', 'Serve')}
                        </button>
                        <button
                          type="button"
                          onClick={() => void adminUpdateTokenStatus(activeToken.id, 'completed')}
                          className="px-2.5 py-1.5 rounded-lg bg-[#1D5BFF] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {t('সম্পন্ন', 'Complete')}
                        </button>
                        <button
                          type="button"
                          onClick={() => void adminUpdateTokenStatus(activeToken.id, 'skipped')}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <SkipForward className="w-3 h-3" />
                          {t('স্কিপ', 'Skip')}
                        </button>
                        <button
                          type="button"
                          onClick={() => void adminUpdateTokenStatus(activeToken.id, 'waiting')}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          {t('রি-কিউ', 'Re-queue')}
                        </button>
                        <button
                          type="button"
                          onClick={() => void adminDeleteToken(activeToken.id)}
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          title={t('মুছে ফেলুন', 'Delete Token')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Advanced Agent Controls: Video Call Decision + Co-Browse + CSAT */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => void adminTriggerCoBrowse(activeToken.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 font-bold hover:bg-indigo-100 cursor-pointer"
                      >
                        <MonitorUp className="w-3.5 h-3.5" />
                        {t('কো-ব্রাউজ অনুরোধ পাঠান', 'Request Co-Browse')}
                        {activeToken.coBrowseStatus && activeToken.coBrowseStatus !== 'none' && (
                          <span className="uppercase text-[10px]">({activeToken.coBrowseStatus})</span>
                        )}
                      </button>

                      {activeToken.videoCallStatus === 'requested' && (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 font-bold">
                          <Video className="w-3.5 h-3.5 text-blue-600" />
                          <span>{t('ভিডিও কল অনুরোধ:', 'Video Request:')}</span>
                          <button
                            type="button"
                            onClick={() => void adminDecideVideoCall(activeToken.id, true)}
                            className="px-2 py-0.5 rounded bg-[#15803D] text-white cursor-pointer"
                          >
                            {t('অনুমোদন', 'Approve')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void adminDecideVideoCall(activeToken.id, false)}
                            className="px-2 py-0.5 rounded bg-[#DC2626] text-white cursor-pointer"
                          >
                            {t('প্রত্যাখ্যান', 'Reject')}
                          </button>
                        </div>
                      )}

                      {activeToken.csatRating && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                          CSAT: {activeToken.csatRating}/5
                          {activeToken.csatComment && ` — "${activeToken.csatComment}"`}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Live Transcript */}
                  <div className="p-4 h-72 overflow-y-auto space-y-2.5 bg-slate-50/40">
                    {(activeToken.messages || []).length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-10">
                        {t('এখনো কোনো মেসেজ নেই। নিচ থেকে প্রথম উত্তর পাঠান।', 'No messages yet. Send the first response below.')}
                      </p>
                    ) : (
                      activeToken.messages.map((msg) => {
                        const isSupport = msg.sender === 'support';
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${isSupport ? 'items-end' : 'items-start'}`}
                          >
                            <span className="text-[10px] text-slate-500 px-1 mb-0.5">{msg.senderName}</span>
                            <div
                              className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm ${
                                isSupport
                                  ? 'bg-[#1D5BFF] text-white rounded-br-sm'
                                  : 'bg-white border border-slate-200 text-[#0A0C0B] rounded-bl-sm'
                              }`}
                            >
                              {msg.text}
                              {msg.attachment?.dataUrl && (
                                <img
                                  src={msg.attachment.dataUrl}
                                  alt={msg.attachment.name}
                                  className="mt-2 max-h-36 rounded-lg"
                                />
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Quick Canned Replies + Composer */}
                  <div className="p-4 border-t border-slate-200 space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {CANNED_REPLIES.map((cr) => (
                        <button
                          key={cr.labelEn}
                          type="button"
                          onClick={() => setAgentReply(lang === 'bn' ? cr.textBn : cr.textEn)}
                          className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-[11px] font-semibold text-slate-700 hover:text-blue-700 cursor-pointer"
                        >
                          ⚡ {lang === 'bn' ? cr.labelBn : cr.labelEn}
                        </button>
                      ))}
                    </div>

                    <form onSubmit={(e) => void handleSendAgentMessage(e)} className="flex gap-2">
                      <input
                        type="text"
                        value={agentReply}
                        onChange={(e) => setAgentReply(e.target.value)}
                        placeholder={t('কাস্টমারকে সরাসরি উত্তর লিখুন...', 'Type a live reply to customer...')}
                        className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#1D5BFF] hover:bg-[#1648CC] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {t('পাঠান', 'Send')}
                      </button>
                    </form>

                    {/* Private Internal Agent Note */}
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                      <input
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder={t('অভ্যন্তরীণ এজেন্ট নোট (শুধু অ্যাডমিন দেখবে)...', 'Internal staff note (admin-only)...')}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-amber-50/40 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          void adminSaveInternalNote(activeToken.id, noteDraft);
                          pushToast('success', t('অভ্যন্তরীণ নোট সংরক্ষিত হয়েছে।', 'Internal note saved.'));
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold cursor-pointer"
                      >
                        {t('নোট সেভ', 'Save Note')}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-12 text-center text-sm text-slate-500">
                  {t('বাম তালিকা থেকে একটি সাপোর্ট টোকেন নির্বাচন করুন।', 'Select a support token from the queue list.')}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: EMAIL / OFFLINE SUPPORT TICKETS */}
      {subTab === 'tickets' && (
        <div className="space-y-4">
          {tickets.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              {t('এখনো কোনো ইমেইল সাপোর্ট টিকিট জমা পড়েনি।', 'No offline email support tickets yet.')}
            </div>
          ) : (
            tickets.map((tkt) => {
              const draftText = ticketReplies[tkt.id] ?? '';
              const nextStatus = ticketStatuses[tkt.id] ?? tkt.status;
              return (
                <div
                  key={tkt.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-black text-[#1D5BFF]">
                          {tkt.ticketCode}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            tkt.status === 'resolved'
                              ? 'bg-emerald-100 text-emerald-800'
                              : tkt.status === 'in_progress'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {tkt.status}
                        </span>
                      </div>
                      <p className="font-bold text-base text-[#0A0C0B] mt-1">
                        {tkt.name} <span className="text-xs font-normal text-slate-500">({tkt.contact})</span>
                      </p>
                      <p className="text-xs text-[#15803D] font-semibold">
                        {getSupportTopicLabel(tkt.topic, lang)}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(tkt.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3.5 border border-slate-100">
                    {tkt.message}
                  </p>

                  {tkt.replies && tkt.replies.length > 0 && (
                    <div className="space-y-2 pl-4 border-l-2 border-[#1D5BFF]">
                      {tkt.replies.map((rep) => (
                        <div key={rep.id} className="bg-blue-50/70 rounded-xl p-3 text-xs sm:text-sm">
                          <p className="font-bold text-[#1D4ED8] text-xs">{rep.senderName}</p>
                          <p className="text-slate-800 mt-0.5">{rep.text}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      value={draftText}
                      onChange={(e) => setTicketReplies((p) => ({ ...p, [tkt.id]: e.target.value }))}
                      placeholder={t('অ্যাডমিন উত্তর লিখুন...', 'Write admin response...')}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                    />
                    <select
                      value={nextStatus}
                      onChange={(e) =>
                        setTicketStatuses((p) => ({
                          ...p,
                          [tkt.id]: e.target.value as SupportTicketStatus,
                        }))
                      }
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                    >
                      <option value="open">{t('ওপেন', 'Open')}</option>
                      <option value="in_progress">{t('প্রক্রিয়াধীন', 'In Progress')}</option>
                      <option value="resolved">{t('সমাধান হয়েছে', 'Resolved')}</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        void adminReplyTicket(tkt.id, draftText, nextStatus);
                        setTicketReplies((p) => ({ ...p, [tkt.id]: '' }));
                        pushToast('success', t('টিকিট আপডেট ও উত্তর পাঠানো হয়েছে।', 'Ticket reply saved & status updated.'));
                      }}
                      className="px-4 py-2 rounded-xl bg-[#1D5BFF] hover:bg-[#1648CC] text-white text-xs sm:text-sm font-bold cursor-pointer"
                    >
                      {t('উত্তর ও আপডেট', 'Reply & Update')}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SUBTAB 3: COUNTERS, WEEKLY SCHEDULE & TV MONITOR BANNER */}
      {subTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Multi-Counter Management */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-base text-[#0A0C0B]">
              {t('সাপোর্ট কাউন্টার ম্যানেজমেন্ট', 'Multi-Counter Desk Management')}
            </h3>

            <div className="space-y-2.5">
              {counters.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0A0C0B] truncate">
                      #{c.counterNumber} · {c.label}
                    </p>
                    <p className="text-xs text-slate-500">{c.agentName || 'Support Agent'}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void adminToggleCounter(c.id)}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer ${
                        c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {c.active ? t('চালু', 'Active') : t('বন্ধ', 'Off')}
                    </button>
                    {counters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => void adminDeleteCounter(c.id)}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={(e) => void handleAddCounter(e)} className="space-y-2.5 pt-3 border-t border-slate-100">
              <p className="text-xs font-bold text-slate-700">{t('নতুন কাউন্টার যুক্ত করুন', 'Add New Support Counter')}</p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={newCounterNum}
                  onChange={(e) => setNewCounterNum(e.target.value)}
                  placeholder="03"
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
                <input
                  type="text"
                  required
                  value={newCounterLabel}
                  onChange={(e) => setNewCounterLabel(e.target.value)}
                  placeholder={t('ডেস্কের নাম', 'Desk label')}
                  className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <input
                type="text"
                value={newCounterAgent}
                onChange={(e) => setNewCounterAgent(e.target.value)}
                placeholder={t('দায়িত্বপ্রাপ্ত এজেন্টের নাম (ঐচ্ছিক)', 'Assigned agent name (optional)')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#14532D] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('কাউন্টার যুক্ত করুন', 'Create Counter')}
              </button>
            </form>
          </div>

          {/* Schedule & TV Display Ad Editor */}
          <form
            onSubmit={(e) => void handleSaveConfig(e)}
            className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-5"
          >
            <h3 className="font-bold text-base text-[#0A0C0B]">
              {t('সাপ্তাহিক সময়সূচী, ঘোষণা ও টিভি ডিসপ্লে ব্যানার', 'Weekly Schedule, Live Notice & TV Display Banner')}
            </h3>

            <div className="space-y-2">
              {configDraft.weeklySchedule.map((slot, idx) => (
                <div
                  key={slot.day}
                  className="grid grid-cols-12 items-center gap-2 text-xs p-2 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <label className="col-span-4 flex items-center gap-2 font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={slot.enabled}
                      onChange={(e) => {
                        const copy = [...configDraft.weeklySchedule];
                        copy[idx] = { ...slot, enabled: e.target.checked };
                        setConfigDraft({ ...configDraft, weeklySchedule: copy });
                      }}
                    />
                    <span>{lang === 'bn' ? slot.labelBn : slot.labelEn}</span>
                  </label>
                  <input
                    type="time"
                    value={slot.startTime}
                    onChange={(e) => {
                      const copy = [...configDraft.weeklySchedule];
                      copy[idx] = { ...slot, startTime: e.target.value };
                      setConfigDraft({ ...configDraft, weeklySchedule: copy });
                    }}
                    className="col-span-4 px-2 py-1 rounded-lg border border-slate-300 bg-white"
                  />
                  <input
                    type="time"
                    value={slot.endTime}
                    onChange={(e) => {
                      const copy = [...configDraft.weeklySchedule];
                      copy[idx] = { ...slot, endTime: e.target.value };
                      setConfigDraft({ ...configDraft, weeklySchedule: copy });
                    }}
                    className="col-span-4 px-2 py-1 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700">
                {t('লাইভ চ্যাট ঘোষণা (বাংলা)', 'Live Chat Announcement (Bangla)')}
              </label>
              <textarea
                rows={2}
                value={configDraft.customNoticeBn}
                onChange={(e) => setConfigDraft({ ...configDraft, customNoticeBn: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
              />

              <label className="block text-xs font-bold text-slate-700">
                {t('টিভি মনিটর প্রোমো হেডলাইন (বাংলা)', 'TV Monitor Banner Headline (Bangla)')}
              </label>
              <input
                type="text"
                value={configDraft.monitorAd.headlineBn}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    monitorAd: { ...configDraft.monitorAd, headlineBn: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
              />

              <label className="block text-xs font-bold text-slate-700">
                {t('টিভি মনিটর প্রোমো ছবি URL', 'TV Monitor Banner Image URL')}
              </label>
              <input
                type="text"
                value={configDraft.monitorAd.mediaUrl}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    monitorAd: { ...configDraft.monitorAd, mediaUrl: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#1D5BFF] hover:bg-[#1648CC] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <Save className="w-4 h-4" />
              {t('সাপোর্ট সেটিংস সংরক্ষণ করুন', 'Save Support Settings')}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
