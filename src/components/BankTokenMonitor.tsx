import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  ImagePlus,
  MonitorUp,
  Phone,
  Send,
  Star,
  Video,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSupport } from '../context/SupportContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { getSupportTopicLabel, toBnDigits } from '../data/supportCatalog';
import type { AppRoute } from '../types/marketplace';
import type { SupportChatAttachment } from '../types/support';

interface BankTokenMonitorProps {
  compact?: boolean;
  showActiveChat?: boolean;
  onNavigate?: (route: AppRoute, id?: string) => void;
  onCloseModal?: () => void;
}

export const BankTokenMonitor: React.FC<BankTokenMonitorProps> = ({
  compact = false,
  showActiveChat = false,
  onNavigate,
  onCloseModal,
}) => {
  const { lang, t } = useLanguage();
  const { user, account, pushToast } = useMarketplace();
  const {
    config,
    nowServingToken,
    waitingCount,
    queueBoardTokens,
    highestTokenNumber,
    myTokens,
    sendTokenMessage,
    cancelMyToken,
    requestVideoCall,
    respondCoBrowse,
    submitTokenFeedback,
  } = useSupport();

  const [countdownSec, setCountdownSec] = useState(() => Math.max(180, (waitingCount + 1) * 5 * 60 - 9));
  const [chatText, setChatText] = useState('');
  const [pendingAttachment, setPendingAttachment] = useState<SupportChatAttachment | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [csatRating, setCsatRating] = useState(5);
  const [csatComment, setCsatComment] = useState('');
  const [csatSaved, setCsatSaved] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const activeMyToken = useMemo(
    () =>
      myTokens.find((tk) => tk.status === 'serving' || tk.status === 'waiting') ||
      myTokens[0] ||
      null,
    [myTokens]
  );

  // Ticking live estimated wait clock
  useEffect(() => {
    const baseSec = Math.max(120, Math.min(2400, (waitingCount + 1) * 5 * 60 - 9));
    setCountdownSec(baseSec);
  }, [waitingCount, nowServingToken?.tokenNumber]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownSec((prev) => (prev > 15 ? prev - 1 : Math.max(180, (waitingCount + 1) * 300)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [waitingCount]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [activeMyToken?.messages?.length]);

  const minsLeft = Math.floor(countdownSec / 60);
  const secsLeft = countdownSec % 60;
  const clockStrRaw = `${String(minsLeft).padStart(2, '0')}:${String(secsLeft).padStart(2, '0')}`;
  const clockStr = lang === 'bn' ? toBnDigits(clockStrRaw) : clockStrRaw;
  const approxMin = Math.max(1, Math.ceil(countdownSec / 60));

  const servingNumStr = nowServingToken?.tokenNumber || '0145';
  const highNum = Math.max(Number(highestTokenNumber) || 148, Number(servingNumStr) || 145);
  const lowNum = Math.max(1, highNum - 12);
  const progressPercent = Math.max(
    14,
    Math.min(96, Math.round(((Number(servingNumStr) - lowNum) / Math.max(1, highNum - lowNum)) * 100))
  );

  const displaySlots = useMemo(() => {
    const nums = queueBoardTokens.map((tk) => tk.tokenNumber);
    const defaults = ['0148', '0147', '0145', '0140', '0138'];
    while (nums.length < 5) {
      const nextFallback = defaults[nums.length] || String(135 - nums.length).padStart(4, '0');
      if (!nums.includes(nextFallback)) nums.push(nextFallback);
      else nums.push(String(130 - nums.length).padStart(4, '0'));
    }
    return nums.slice(0, 5);
  }, [queueBoardTokens]);

  const handleAttachFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      pushToast('error', t('ফাইলটি সর্বোচ্চ ১.৫ MB এর মধ্যে হতে হবে।', 'File must be under 1.5 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPendingAttachment({
        name: file.name,
        size: file.size,
        mimeType: file.type || 'application/octet-stream',
        dataUrl: typeof reader.result === 'string' && file.type.startsWith('image/') ? reader.result : undefined,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMyToken) return;
    if (!chatText.trim() && !pendingAttachment) return;
    const senderName =
      account?.displayName || user?.displayName || activeMyToken.requesterName || t('ইউজার', 'User');
    await sendTokenMessage(activeMyToken.id, chatText, 'user', senderName, pendingAttachment || undefined);
    setChatText('');
    setPendingAttachment(null);
  };

  const ad = config.monitorAd;

  return (
    <div className="space-y-4">
      {/* Dark Framed TV Bank-Style Live Support Display */}
      <div className="rounded-[24px] bg-[#0B1218] p-3 sm:p-4 shadow-2xl border-[3px] border-[#1A2530]">
        <div className="rounded-2xl bg-[#E7F2FE] p-3 sm:p-4 space-y-3.5 text-[#0A192F]">
          {/* Upper Split: Left Promo + 5-Slot Queue | Right Huge Now Serving Card */}
          <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-12' : 'lg:grid-cols-12'} gap-3.5 items-stretch`}>
            {/* Left Column: Sponsored Display Banner + 5-Slot Token Bar */}
            <div className={`${compact ? 'md:col-span-7' : 'lg:col-span-7'} flex flex-col justify-between gap-3`}>
              {/* Promo Display Banner */}
              <div className="relative rounded-xl overflow-hidden bg-[#0E2417] min-h-[185px] sm:min-h-[215px] flex-1 shadow-md border border-[#1E3A8A]/20">
                <img
                  src={ad.mediaUrl || './assets/aistudio/image_6c293a9f.png'}
                  alt={lang === 'bn' ? ad.headlineBn : ad.headlineEn}
                  className="w-full h-full object-cover absolute inset-0"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/15" />
                <div className="relative z-10 h-full min-h-[185px] sm:min-h-[215px] p-3.5 flex flex-col justify-end">
                  <span className="inline-block w-fit text-[10px] font-bold uppercase tracking-wider text-[#97EA3B] mb-1">
                    {t('স্পন্সর্ড · ডাউনওয়ার্কসআপ প্রোমো', 'Sponsored · DownWorksUp Display')}
                  </span>
                  <div className="flex items-end justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="text-white font-bold text-sm sm:text-base leading-snug line-clamp-2">
                        {lang === 'bn' ? ad.headlineBn : ad.headlineEn}
                      </p>
                      <p className="text-white/80 text-[11px] sm:text-xs line-clamp-1 mt-0.5">
                        {lang === 'bn' ? ad.subtextBn : ad.subtextEn}
                      </p>
                    </div>
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => {
                          onCloseModal?.();
                          onNavigate((ad.targetRoute as AppRoute) || 'search-talent');
                        }}
                        className="keep-white shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white text-[#0A192F] text-[11px] font-bold shadow hover:bg-slate-100 cursor-pointer"
                      >
                        {t('বিস্তারিত', 'Details')}
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* 5-Slot Token Number Bar */}
              <div className="rounded-xl overflow-hidden border border-[#1D5BFF]/30 bg-white shadow-sm grid grid-cols-6">
                <div className="bg-[#0F3C8A] text-white px-2 py-2.5 flex flex-col items-center justify-center text-center leading-tight">
                  <span className="text-[10px] font-extrabold tracking-wide uppercase">TOKEN</span>
                  <span className="text-[9px] text-blue-200 uppercase">NUMBER</span>
                </div>
                {displaySlots.map((slotNum, idx) => {
                  const isServingSlot = slotNum === servingNumStr;
                  const isMine = activeMyToken?.tokenNumber === slotNum;
                  return (
                    <div
                      key={`${slotNum}-${idx}`}
                      className={`px-1 py-2.5 flex flex-col items-center justify-center border-l border-[#BFDBFE] font-mono font-extrabold text-sm sm:text-base tabular-nums transition-colors ${
                        isServingSlot
                          ? 'bg-[#DBEAFE] text-[#E11D2E]'
                          : isMine
                            ? 'bg-[#ECFCCB] text-[#14532D]'
                            : 'bg-[#F0F7FF] text-[#DC2626]'
                      }`}
                    >
                      <span>{slotNum}</span>
                      {isMine && (
                        <span className="text-[8px] font-sans font-bold uppercase text-[#14532D] leading-none mt-0.5">
                          {t('আপনি', 'YOU')}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Live Now Serving Card */}
            <div className={`${compact ? 'md:col-span-5' : 'lg:col-span-5'} flex flex-col gap-2.5`}>
              {/* Top Royal Blue Status Strip */}
              <div className="rounded-xl bg-[#1557C0] text-white px-3 py-2 flex items-center justify-between gap-2 shadow-sm">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold truncate">
                  <Volume2 className="w-3.5 h-3.5 text-[#97EA3B] shrink-0" />
                  {t('ডাউনওয়ার্কসআপ সাপোর্ট', 'DownWorksUp Support')}
                </span>
                <span className="text-[11px] font-bold bg-white/15 px-2 py-0.5 rounded-md whitespace-nowrap">
                  {t(`অপেক্ষায়: ${toBnDigits(waitingCount)}`, `Waiting: ${waitingCount}`)}
                </span>
              </div>

              {/* Crisp White Now Serving Box */}
              <div className="keep-white flex-1 rounded-2xl bg-white border border-[#BFDBFE] p-3.5 shadow-sm flex flex-col items-center justify-between text-center">
                <div>
                  <p className="text-[11px] font-extrabold tracking-widest uppercase text-[#0F172A]">
                    TOKEN
                  </p>
                  <p className="text-[10px] tracking-widest uppercase text-slate-500 -mt-0.5">
                    NUMBER
                  </p>
                  <p className="font-mono text-4xl sm:text-5xl font-black text-[#DC2626] tracking-tight tabular-nums my-1">
                    {servingNumStr}
                  </p>
                  <span className="inline-block px-3 py-1 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-bold">
                    {t('এখন লাইভ সাপোর্ট চলছে', 'Now Serving Live Support')}
                  </span>
                </div>

                {/* Estimated Wait Clock Box */}
                <div className="w-full mt-3 pt-3 border-t border-slate-100 rounded-xl bg-[#F8FBFF] border border-[#DBEAFE] p-2.5 space-y-1.5">
                  <p className="inline-flex items-center justify-center gap-1 text-[11px] font-bold text-[#1E3A8A]">
                    <Clock className="w-3.5 h-3.5 text-[#EA580C]" />
                    {t('আনুমানিক অপেক্ষার সময়', 'Estimated Wait Time')}
                  </p>
                  <div className="mx-auto w-fit px-4 py-1 rounded-xl bg-white border-2 border-[#60A5FA] shadow-xs">
                    <span className="font-mono text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tabular-nums tracking-wider">
                      {clockStr}
                    </span>
                  </div>
                  <div className="inline-block px-3 py-0.5 rounded-full bg-[#EA580C] text-white text-[11px] font-bold">
                    {t(`প্রায় ${toBnDigits(approxMin)} মিনিট বাকি`, `~${approxMin} min left`)}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    {t(
                      `আনুমানিক ${toBnDigits(approxMin)} মিনিটের মধ্যে আপনাকে ডাকা হবে।`,
                      `You will be called in approximately ${approxMin} minutes.`
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Dark Blue Queue Progress Slider Bar */}
          <div className="rounded-xl bg-[#0C3778] text-white px-4 py-3 space-y-2 shadow-inner">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-bold">
              <span className="inline-flex items-center gap-1.5">
                {t('মোট টোকেন:', 'Total Tokens:')}
                <span className="px-2 py-0.5 rounded bg-white/15 text-[#FDE047] font-mono tabular-nums">
                  {highestTokenNumber}
                </span>
              </span>
              <span className="text-blue-200 text-[11px] hidden sm:inline">
                {t(
                  'প্রতিটি টোকেন পাস হলে সিরিয়াল ভলিউম ডানদিকে এগিয়ে যাবে',
                  'Queue bar advances automatically as each token is served'
                )}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {t('শেষ / চলমান:', 'Now Serving:')}
                <span className="px-2 py-0.5 rounded bg-[#EF0000] text-white font-mono tabular-nums">
                  {servingNumStr}
                </span>
              </span>
            </div>

            <div className="relative h-3 rounded-full bg-[#06204A] border border-white/15 overflow-visible flex items-center">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#FACC15] to-[#F97316] transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
              <span
                className="w-4 h-4 rounded-full bg-[#FDE047] border-2 border-white shadow-[0_0_10px_rgba(253,224,71,0.9)] absolute -ml-2 transition-all duration-500"
                style={{ left: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <p className="text-center text-[10px] font-bold tracking-[0.22em] uppercase text-slate-400 mt-2.5">
          DOWNWORKSUP · LIVE SUPPORT DISPLAY
        </p>
      </div>

      {/* Optional Active User Token Live Chat Drawer */}
      {showActiveChat && activeMyToken && (
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-[#F4FCE8] border-b border-[#84CC16]/35 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-extrabold text-[#14532D]">
                  #{activeMyToken.tokenNumber}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    activeMyToken.status === 'serving'
                      ? 'bg-[#15803D] text-white'
                      : activeMyToken.status === 'waiting'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {activeMyToken.status === 'serving'
                    ? t('এখন চ্যাট চালু', 'Serving Now')
                    : activeMyToken.status === 'waiting'
                      ? t('সিরিয়ালে অপেক্ষায়', 'Waiting in Queue')
                      : activeMyToken.status === 'completed'
                        ? t('সম্পন্ন', 'Completed')
                        : t('বাতিল', 'Cancelled')}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {getSupportTopicLabel(activeMyToken.topic, lang)}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {config.supportVideoCallEnabled &&
                (activeMyToken.status === 'waiting' || activeMyToken.status === 'serving') && (
                  <button
                    type="button"
                    disabled={activeMyToken.videoCallStatus === 'requested'}
                    onClick={() => void requestVideoCall(activeMyToken.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1D5BFF] hover:bg-[#1648CC] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" />
                    {activeMyToken.videoCallStatus === 'requested'
                      ? t('কল অনুরোধ পাঠানো হয়েছে', 'Call Requested')
                      : activeMyToken.videoCallStatus === 'approved'
                        ? t('ভিডিও কল অনুমোদিত', 'Video Call Approved')
                        : t('ভিডিও কল', 'Video Call')}
                  </button>
                )}

              {config.supportAudioCallEnabled &&
                (activeMyToken.status === 'waiting' || activeMyToken.status === 'serving') && (
                  <a
                    href="tel:+8801711004829"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#14532D] hover:bg-[#15803D] text-white text-xs font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    {t('কল', 'Call')}
                  </a>
                )}

              {(activeMyToken.status === 'waiting' || activeMyToken.status === 'serving') && (
                <button
                  type="button"
                  onClick={() => setConfirmCancel((p) => !p)}
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-red-200 text-[#EF0000] hover:bg-red-50 text-xs font-semibold cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  {t('বাতিল', 'Cancel')}
                </button>
              )}
            </div>
          </div>

          {/* Cancel inline confirmation */}
          {confirmCancel && (
            <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 flex items-center justify-between gap-2 text-xs">
              <span className="text-red-800 font-medium">
                {t('আপনি কি নিশ্চিতভাবে এই টোকেনটি বাতিল করতে চান?', 'Are you sure you want to cancel this queue token?')}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    void cancelMyToken(activeMyToken.id);
                    setConfirmCancel(false);
                  }}
                  className="px-3 py-1 rounded bg-[#EF0000] text-white font-bold cursor-pointer"
                >
                  {t('হ্যাঁ, বাতিল করুন', 'Yes, Cancel')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancel(false)}
                  className="px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 cursor-pointer"
                >
                  {t('না', 'No')}
                </button>
              </div>
            </div>
          )}

          {/* Co-browse consent banner */}
          {activeMyToken.coBrowseStatus === 'requested' && (
            <div className="px-4 py-2.5 bg-indigo-50 border-b border-indigo-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-indigo-900 font-semibold">
                <MonitorUp className="w-4 h-4 text-indigo-600" />
                {t(
                  'সাপোর্ট এজেন্ট আপনাকে গাইড করার জন্য কো-ব্রাউজ অনুমতি চেয়েছেন।',
                  'Support agent requested guided co-browsing assistance.'
                )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void respondCoBrowse(activeMyToken.id, true)}
                  className="px-3 py-1 rounded bg-[#15803D] text-white font-bold cursor-pointer"
                >
                  {t('অনুমোদন দিন', 'Approve')}
                </button>
                <button
                  type="button"
                  onClick={() => void respondCoBrowse(activeMyToken.id, false)}
                  className="px-3 py-1 rounded border border-slate-300 bg-white text-slate-700 cursor-pointer"
                >
                  {t('বাতিল', 'Decline')}
                </button>
              </div>
            </div>
          )}

          {/* Messages Feed */}
          <div ref={chatScrollRef} className="max-h-56 overflow-y-auto p-3.5 space-y-2.5 bg-slate-50/70">
            {(activeMyToken.messages || []).map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <span className="text-[10px] text-slate-500 mb-0.5 px-1">{msg.senderName}</span>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed shadow-xs ${
                      isUser
                        ? 'bg-[#14532D] text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-[#0A0C0B] rounded-bl-sm'
                    }`}
                  >
                    {msg.text && <p className="whitespace-pre-wrap">{msg.text}</p>}
                    {msg.attachment && (
                      <div className="mt-1.5">
                        {msg.attachment.dataUrl ? (
                          <img
                            src={msg.attachment.dataUrl}
                            alt={msg.attachment.name}
                            className="max-h-36 rounded-lg border border-white/20"
                          />
                        ) : (
                          <span className="inline-block text-[11px] underline">
                            📎 {msg.attachment.name}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chat Composer or Post-Chat CSAT Feedback */}
          {activeMyToken.status === 'completed' ? (
            <div className="p-4 bg-[#F4FCE8] border-t border-[#84CC16]/35 space-y-2.5">
              {csatSaved || activeMyToken.csatRating ? (
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14532D]">
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                  {t('আপনার মূল্যবান রেটিং ও মতামতের জন্য ধন্যবাদ!', 'Thank you for rating our support service!')}
                </p>
              ) : (
                <>
                  <p className="text-xs font-bold text-[#14532D]">
                    {t('আমাদের লাইভ সাপোর্ট কেমন লাগলো? রেটিং দিন:', 'Rate your live support experience:')}
                  </p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setCsatRating(star)}
                        className="p-1 cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= csatRating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={csatComment}
                      onChange={(e) => setCsatComment(e.target.value)}
                      placeholder={t('সংক্ষিপ্ত মতামত লিখুন (ঐচ্ছিক)...', 'Optional comment...')}
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        void submitTokenFeedback(activeMyToken.id, csatRating, csatComment);
                        setCsatSaved(true);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-bold cursor-pointer"
                    >
                      {t('জমা দিন', 'Submit')}
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : activeMyToken.status !== 'cancelled' ? (
            <form onSubmit={(e) => void handleSendChat(e)} className="p-3 bg-white border-t border-slate-200 space-y-2">
              {pendingAttachment && (
                <div className="flex items-center justify-between px-2.5 py-1 rounded-lg bg-slate-100 text-xs">
                  <span className="truncate">📎 {pendingAttachment.name}</span>
                  <button
                    type="button"
                    onClick={() => setPendingAttachment(null)}
                    className="text-slate-500 hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={handleAttachFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={t('ছবি বা ফাইল যুক্ত করুন', 'Attach screenshot or file')}
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={t('সাপোর্ট এজেন্টকে মেসেজ লিখুন...', 'Type a message to the support agent...')}
                  className="flex-1 px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#15803D]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#14532D] text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {t('পাঠান', 'Send')}
                </button>
              </div>
            </form>
          ) : null}
        </div>
      )}
    </div>
  );
};
