import React, { useEffect, useState } from 'react';
import {
  Bot,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Headphones,
  Mail,
  Send,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { useSupport } from '../context/SupportContext';
import {
  AI_QUICK_PROMPTS,
  SUPPORT_CATEGORIES,
  formatSupportTime12h,
  generateDownWorksUpAiReply,
  getSupportCategoryMeta,
  getTodayLiveChatStatus,
} from '../data/supportCatalog';
import { BankTokenMonitor } from './BankTokenMonitor';
import type { AppRoute } from '../types/marketplace';
import type { SupportCategoryId, SupportModalMode } from '../types/support';

interface LiveSupportModalProps {
  onNavigate: (route: AppRoute, id?: string) => void;
}

export const LiveSupportModal: React.FC<LiveSupportModalProps> = ({ onNavigate }) => {
  const { lang, t } = useLanguage();
  const { user, account, pushToast } = useMarketplace();
  const {
    config,
    myTokens,
    modalOpen,
    modalMode,
    modalCategory,
    modalTopic,
    closeSupportModal,
    bookSupportToken,
    submitSupportTicket,
  } = useSupport();

  const [category, setCategory] = useState<SupportCategoryId>(modalCategory || 'visitor');
  const [topic, setTopic] = useState<string>(
    modalTopic || getSupportCategoryMeta(modalCategory || 'visitor').topics[0].value
  );
  const [mode, setMode] = useState<SupportModalMode>(modalMode || 'ai_bot');
  const [showWeeklySchedule, setShowWeeklySchedule] = useState(false);

  // AI Chatbot state
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const [aiInput, setAiInput] = useState('');

  // Token & Email form state
  const [requesterName, setRequesterName] = useState('');
  const [requesterContact, setRequesterContact] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketConfirmation, setTicketConfirmation] = useState<string | null>(null);

  useEffect(() => {
    setMode(modalMode || 'ai_bot');
    const nextCat = modalCategory || (user ? 'member_kyc' : 'visitor');
    setCategory(nextCat);
    setTopic(modalTopic || getSupportCategoryMeta(nextCat).topics[0].value);
  }, [modalMode, modalCategory, modalTopic, modalOpen, user]);

  useEffect(() => {
    if (account?.displayName || user?.displayName) {
      setRequesterName((prev) => prev || account?.displayName || user?.displayName || '');
    }
    if (user?.email) {
      setRequesterContact((prev) => prev || user.email || '');
    }
  }, [account?.displayName, user?.displayName, user?.email]);

  useEffect(() => {
    setAiMessages([
      {
        role: 'assistant',
        text:
          lang === 'bn'
            ? 'আসসালামু আলাইকুম! আমি DownWorksUp ২৪/৭ এআই সাপোর্ট অ্যাসিস্ট্যান্ট। ফ্রিল্যান্সার হায়ার, ৳১০০/ঘণ্টা ও ৳৫০০ ফিক্সড প্রজেক্ট, ফেস ও এনআইডি Blue Tick KYC অথবা বিকাশ/নগদ/ব্যাংক পেআউট সম্পর্কে যেকোনো প্রশ্ন করুন।'
            : 'Assalamu Alaikum! I am the DownWorksUp 24/7 AI Support Assistant. Ask anything about hiring talent, ৳100/hr & ৳500 fixed contracts, Face & NID Blue Tick KYC, or bKash/Nagad/Bank escrow payouts.',
      },
    ]);
  }, [lang]);

  if (!modalOpen) return null;

  const todayStatus = getTodayLiveChatStatus(config, lang);
  const activeCatMeta = getSupportCategoryMeta(category);
  const activeMyToken = myTokens.find((tk) => tk.status === 'serving' || tk.status === 'waiting') || null;

  const handleCategorySwitch = (nextCat: SupportCategoryId) => {
    setCategory(nextCat);
    setTopic(getSupportCategoryMeta(nextCat).topics[0].value);
  };

  const handleAskAi = (promptText?: string) => {
    const clean = (promptText ?? aiInput).trim();
    if (!clean) return;
    const { reply } = generateDownWorksUpAiReply(clean, lang);
    setAiMessages((prev) => [
      ...prev,
      { role: 'user', text: clean },
      { role: 'assistant', text: reply },
    ]);
    if (!promptText) setAiInput('');
  };

  const handleBookToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requesterName.trim()) {
      pushToast('error', t('অনুগ্রহ করে আপনার নাম লিখুন।', 'Please enter your name.'));
      return;
    }
    setSubmitting(true);
    try {
      const created = await bookSupportToken({
        category,
        topic,
        requesterName,
        requesterContact,
      });
      pushToast(
        'success',
        t(
          `লাইভ সাপোর্ট টোকেন #${created.tokenNumber} তৈরি হয়েছে! নিচে লাইভ চ্যাট শুরু করুন।`,
          `Live support token #${created.tokenNumber} issued! Chat with our desk below.`
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendEmailTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requesterName.trim() || !requesterContact.trim() || emailMessage.trim().length < 10) {
      pushToast(
        'error',
        t(
          'অনুগ্রহ করে আপনার নাম, ইমেইল/মোবাইল এবং অন্তত ১০ অক্ষরের বার্তা লিখুন।',
          'Please enter your name, email/phone, and a message of at least 10 characters.'
        )
      );
      return;
    }
    setSubmitting(true);
    try {
      const created = await submitSupportTicket({
        category,
        topic,
        name: requesterName,
        contact: requesterContact,
        message: emailMessage,
      });
      setTicketConfirmation(created.ticketCode);
      setEmailMessage('');
      pushToast(
        'success',
        t(
          `সাপোর্ট টিকিট ${created.ticketCode} জমা হয়েছে! অ্যাডমিন টিম শীঘ্রই উত্তর দেবেন।`,
          `Support ticket ${created.ticketCode} submitted! Our support team will reply soon.`
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const categoryIcons = {
    visitor: Headphones,
    member_kyc: Users,
    billing_escrow: ShieldCheck,
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('সাপোর্ট, লাইভ চ্যাট ও টোকেন কিউ মনিটর', 'Support, Live Chat & Token Queue Monitor')}
    >
      <div className="relative w-full max-w-[1320px] max-h-[94vh] overflow-y-auto rounded-[24px] bg-white text-[#0A0C0B] shadow-2xl border border-slate-200 p-4 sm:p-6 space-y-4 my-auto">
        {/* Top Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#EA580C]">
              {t(
                '২৪/৭ ডাউনওয়ার্কসআপ সহায়তা ডেস্ক · লাইভ টোকেন সাপোর্ট',
                '24/7 DownWorksUp Help Desk · Live Queue Token Support'
              )}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A0C0B] tracking-tight">
              {t('সাপোর্ট, লাইভ চ্যাট ও টোকেন কিউ মনিটর', 'Support, Live Chat & Token Queue Monitor')}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Green Live Schedule Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#059669] to-[#10B981] text-white text-xs font-bold shadow-sm">
              <CalendarClock className="w-4 h-4 shrink-0" />
              <span>
                {t('আজকের লাইভ চ্যাট:', "Today's Live Chat:")} {todayStatus.todayHoursText}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px]">
                {todayStatus.isOpenNow ? t('এখন খোলা', 'Open Now') : t('অফলাইন', 'Offline')}
              </span>
            </div>

            {/* Blue Weekly Schedule Toggle */}
            <button
              type="button"
              onClick={() => setShowWeeklySchedule((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <span>{t('রবি–শনি সময়সূচী', 'Sun–Sat Hours')}</span>
              {showWeeklySchedule ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {/* Red Close Pill */}
            <button
              type="button"
              onClick={closeSupportModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t('বন্ধ করুন', 'Close')}</span>
            </button>
          </div>
        </div>

        {/* Collapsible Weekly Schedule Drawer */}
        {showWeeklySchedule && (
          <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
            {config.weeklySchedule.map((slot) => (
              <div
                key={slot.day}
                className={`rounded-lg p-2 border text-center ${
                  slot.enabled
                    ? 'bg-white border-emerald-200'
                    : 'bg-slate-100 border-slate-200 text-slate-400'
                }`}
              >
                <p className="font-bold text-[#0A0C0B]">{lang === 'bn' ? slot.labelBn : slot.labelEn}</p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {slot.enabled
                    ? `${formatSupportTime12h(slot.startTime, lang)} – ${formatSupportTime12h(slot.endTime, lang)}`
                    : t('বন্ধ', 'Closed')}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Blue Live Announcement Notice Strip */}
        <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] px-4 py-2.5 text-xs sm:text-sm text-[#1E40AF]">
          <span className="font-bold">{t('লাইভ চ্যাট ঘোষণা:', 'Live Chat Notice:')}</span>{' '}
          <span>{todayStatus.noticeText}</span>
        </div>

        {/* 3 Horizontal Support Category Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {SUPPORT_CATEGORIES.map((cat) => {
            const Icon = categoryIcons[cat.id];
            const selected = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySwitch(cat.id)}
                className={`text-left rounded-2xl p-3.5 border-2 transition-all flex items-start gap-3 cursor-pointer ${
                  selected
                    ? 'bg-[#EFF6FF] border-[#2563EB] shadow-sm'
                    : 'bg-white border-slate-200 hover:border-blue-300'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    selected
                      ? 'bg-[#1D4ED8] text-white shadow-sm'
                      : 'bg-[#EFF6FF] text-[#1D4ED8]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#1D4ED8]">
                    {t(`সাপোর্ট ক্যাটাগরি ${cat.counterHint}`, `Support Category ${cat.counterHint}`)}
                  </p>
                  <p className="font-bold text-sm text-[#0A0C0B] leading-snug">
                    {lang === 'bn' ? cat.titleBn : cat.titleEn}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                    {lang === 'bn' ? cat.subtitleBn : cat.subtitleEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Workspace: Left Controls (AI / Live Token / Email) | Right TV Token Monitor */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-4">
            {/* 3 Mode Switcher Pills */}
            <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setMode('live_chat')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mode === 'live_chat'
                    ? 'bg-[#1D4ED8] text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <Ticket className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('লাইভ টোকেন', 'Live Token')}</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('ai_bot')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mode === 'ai_bot'
                    ? 'bg-[#059669] text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <Bot className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('AI চ্যাটবট (২৪/৭)', 'AI Bot (24/7)')}</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('contact_form')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  mode === 'contact_form'
                    ? 'bg-[#EA580C] text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white/70'
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('ইমেইল ফর্ম', 'Email Form')}</span>
              </button>
            </div>

            {/* MODE 1: 24/7 AI CHATBOT */}
            {mode === 'ai_bot' && (
              <div className="space-y-3">
                {/* Quick Question Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {AI_QUICK_PROMPTS.map((chip) => (
                    <button
                      key={chip.en}
                      type="button"
                      onClick={() => handleAskAi(lang === 'bn' ? chip.bn : chip.en)}
                      className="px-2.5 py-1 rounded-full bg-slate-50 hover:bg-[#ECFCCB] border border-slate-200 hover:border-[#84CC16] text-[11px] font-semibold text-slate-700 cursor-pointer transition-colors"
                    >
                      {lang === 'bn' ? chip.bn : chip.en}
                    </button>
                  ))}
                </div>

                {/* Chat Transcript */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 h-64 overflow-y-auto space-y-2.5">
                  <p className="text-[11px] font-bold text-slate-500">DownWorksUp AI Support</p>
                  {aiMessages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-[#14532D] text-white rounded-br-sm'
                            : 'bg-white border border-slate-200 text-[#0A0C0B] rounded-bl-sm shadow-2xs'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  ))}
                </div>

                {/* AI Prompt Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskAi();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder={t('আপনার প্রশ্ন লিখুন (তাৎক্ষণিক উত্তর পাবেন)...', 'Type your question for instant help...')}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#059669]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-bold cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {t('জিজ্ঞাসা', 'Ask')}
                  </button>
                </form>

                {/* Escalate to Live Human Agent Banner */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {t('সরাসরি মানুষ সাপোর্ট এজেন্টের সাহায্য প্রয়োজন?', 'Need help from a live human agent?')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMode('live_chat')}
                    className="px-3.5 py-1.5 rounded-full bg-[#1D5BFF] hover:bg-[#1648CC] text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    {t('এজেন্টের সাথে কথা বলুন (টোকেন নিন)', 'Talk to Agent (Get Token)')}
                  </button>
                </div>
              </div>
            )}

            {/* MODE 2: LIVE QUEUE TOKEN BOOKING */}
            {mode === 'live_chat' && (
              <div className="space-y-3.5">
                {activeMyToken ? (
                  <div className="rounded-xl bg-[#F4FCE8] border border-[#84CC16]/50 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14532D]">
                        <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                        {t('আপনার সক্রিয় লাইভ টোকেন চালু আছে', 'Your Active Live Token Is Ready')}
                      </span>
                      <span className="font-mono text-base font-black text-[#DC2626]">
                        #{activeMyToken.tokenNumber}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {t(
                        'ডানদিকের লাইভ মনিটরের নিচে আপনার টোকেন চ্যাট বক্সে সরাসরি মেসেজ, স্ক্রিনশট বা ভিডিও কল অনুরোধ পাঠাতে পারবেন।',
                        'Use your live token chat box right below the queue monitor to send messages, screenshots, or a video call request.'
                      )}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleBookToken(e)} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t('সহায়তার বিষয় নির্বাচন করুন', 'Select Support Topic')}
                      </label>
                      <select
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#1D5BFF]"
                      >
                        {activeCatMeta.topics.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {lang === 'bn' ? opt.labelBn : opt.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {t('আপনার নাম', 'Your Name')}
                        </label>
                        <input
                          type="text"
                          required
                          value={requesterName}
                          onChange={(e) => setRequesterName(e.target.value)}
                          placeholder={t('পূর্ণ নাম লিখুন', 'Full name')}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#1D5BFF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {t('ইমেইল বা মোবাইল', 'Email or Mobile')}
                        </label>
                        <input
                          type="text"
                          value={requesterContact}
                          onChange={(e) => setRequesterContact(e.target.value)}
                          placeholder="name@email.com / +8801..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#1D5BFF]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#1D5BFF] hover:bg-[#1648CC] disabled:opacity-60 text-white text-sm font-bold shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Ticket className="w-4 h-4" />
                      {submitting
                        ? t('টোকেন তৈরি হচ্ছে...', 'Issuing Token...')
                        : t('লাইভ সাপোর্ট টোকেন সংগ্রহ করুন', 'Get Live Support Queue Token')}
                    </button>
                  </form>
                )}

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
                  <p className="font-bold text-[#0A0C0B]">
                    {t('কাস্টমার কেয়ার হটলাইন (সকাল ৯টা – রাত ১০টা)', 'Customer Care Hotline (9 AM – 10 PM BD)')}
                  </p>
                  <p>📞 +880 1711-004829 · WhatsApp: +880 1844-920517</p>
                  <p>✉️ support@downworksup.bd</p>
                </div>
              </div>
            )}

            {/* MODE 3: STRUCTURED EMAIL SUPPORT FORM */}
            {mode === 'contact_form' && (
              <div className="space-y-3">
                {ticketConfirmation ? (
                  <div className="rounded-xl bg-[#F4FCE8] border border-[#84CC16]/50 p-4 space-y-2.5 text-center">
                    <CheckCircle2 className="w-9 h-9 text-[#15803D] mx-auto" />
                    <p className="font-bold text-sm text-[#14532D]">
                      {t('আপনার সাপোর্ট টিকিট সফলভাবে জমা হয়েছে!', 'Support Ticket Submitted Successfully!')}
                    </p>
                    <p className="font-mono text-base font-black text-[#1D4ED8]">{ticketConfirmation}</p>
                    <p className="text-xs text-slate-600">
                      {t(
                        'আমাদের সাপোর্ট টিম অ্যাডমিন ডেস্ক থেকে আপনার টিকিট পর্যালোচনা করে দ্রুত উত্তর পাঠাবে।',
                        'Our support team has received your ticket in the admin desk and will reply shortly.'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setTicketConfirmation(null)}
                      className="px-4 py-1.5 rounded-lg bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                    >
                      {t('আরেকটি টিকিট পাঠান', 'Submit Another Ticket')}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleSendEmailTicket(e)} className="space-y-2.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {t('বিষয়', 'Topic')}
                      </label>
                      <select
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
                      >
                        {activeCatMeta.topics.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {lang === 'bn' ? opt.labelBn : opt.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        value={requesterName}
                        onChange={(e) => setRequesterName(e.target.value)}
                        placeholder={t('আপনার পূর্ণ নাম', 'Your Full Name')}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                      />
                      <input
                        type="text"
                        required
                        value={requesterContact}
                        onChange={(e) => setRequesterContact(e.target.value)}
                        placeholder={t('ইমেইল বা মোবাইল নম্বর', 'Email or Mobile Number')}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                      />
                    </div>
                    <textarea
                      rows={4}
                      required
                      value={emailMessage}
                      onChange={(e) => setEmailMessage(e.target.value)}
                      placeholder={t(
                        'আপনার প্রজেক্ট, এসক্রো পেমেন্ট, KYC বা অ্যাকাউন্ট সমস্যার বিস্তারিত লিখুন...',
                        'Describe your project, escrow payment, KYC verification, or account question...'
                      )}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm resize-none"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Mail className="w-4 h-4" />
                      {submitting
                        ? t('পাঠানো হচ্ছে...', 'Submitting...')
                        : t('সাপোর্ট ইমেইল টিকিট পাঠান', 'Submit Support Ticket')}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Right Panel: Bank-Style Live Token Queue Display + Active Token Chat */}
          <div className="lg:col-span-7">
            <BankTokenMonitor
              showActiveChat={mode === 'live_chat' || Boolean(activeMyToken)}
              onNavigate={onNavigate}
              onCloseModal={closeSupportModal}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
