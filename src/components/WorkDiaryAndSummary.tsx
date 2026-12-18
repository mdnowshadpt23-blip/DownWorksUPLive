import { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  HelpCircle,
  LayoutGrid,
  List,
  Monitor,
  MoreHorizontal,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  formatHrsMins,
  getDateKeyForOffset,
  loadTrackedSessions,
  saveTrackedSessions,
  TimeTrackerWidget,
  type TrackedSession,
  type TrackerContractOption,
} from './TimeTrackerWidget';
import type { AppRoute } from '../types/marketplace';

interface SharedTrackerProps {
  contracts: TrackerContractOption[];
  sessions: TrackedSession[];
  onSessionsChange: (next: TrackedSession[]) => void;
  onNavigate: (route: AppRoute, id?: string) => void;
}

function Windows11BadgeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden="true">
      <rect x="1" y="1" width="6.3" height="6.3" rx="0.7" />
      <rect x="8.7" y="1" width="6.3" height="6.3" rx="0.7" />
      <rect x="1" y="8.7" width="6.3" height="6.3" rx="0.7" />
      <rect x="8.7" y="8.7" width="6.3" height="6.3" rx="0.7" />
    </svg>
  );
}

// ============================================================================
// 1. WINDOWS 11 TIME TRACKER STUDIO (Strictly Windows — Latest Modern Design)
// ============================================================================
export function WindowsTimeTrackerStudio({
  contracts,
  sessions,
  onSessionsChange,
  onOpenWorkDiary,
  onToggleFloatingTracker,
  floatingOpen,
  onNavigate,
}: SharedTrackerProps & {
  onOpenWorkDiary: () => void;
  onToggleFloatingTracker: () => void;
  floatingOpen: boolean;
}) {
  const { pushToast } = useMarketplace();
  const { t } = useLanguage();

  const handleDownloadInstaller = () => {
    const text = [
      'DownWorksUp Time Tracker — Windows 10 / Windows 11 (64-bit)',
      'Release: v5.8.0 (Latest Fluent Desktop Edition)',
      'Supported OS: Windows 11 (22H2/23H2/24H2) & Windows 10 64-bit ONLY',
      'Minimum Requirements: 4GB RAM, 120MB disk space, .NET Desktop Runtime',
      'Features:',
      '  1. Live Contract Switcher & 1-Click ON/OFF Session Tracking',
      '  2. Automatic 10-Minute Work Diary Screenshot Capture',
      '  3. Keyboard/Mouse Activity Meter (10-bar verification)',
      '  4. Global Windows Shortcut: Ctrl + Alt + S',
      '  5. Automatic BDT (Taka) Weekly Timesheet & Payment Protection Sync',
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'DownWorksUp-TimeTracker-Win64-v5.8.txt';
    link.click();
    URL.revokeObjectURL(url);
    pushToast(
      'success',
      t(
        'Windows 10/11 টাইম ট্র্যাকার ইনস্টলার তথ্য ডাউনলোড হয়েছে।',
        'Windows 10/11 Time Tracker installer info downloaded.'
      )
    );
  };

  const todayKey = getDateKeyForOffset(0);
  const todaySeconds = sessions
    .filter((s) => s.dateKey === todayKey)
    .reduce((sum, s) => sum + s.seconds, 0);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006A4E]">
            <Windows11BadgeIcon className="w-3.5 h-3.5" />
            {t('শুধুমাত্র উইন্ডোজ ১০ ও উইন্ডোজ ১১ এর জন্য', 'Exclusively for Windows 10 & Windows 11 (64-bit)')}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0A0C0B] mt-1">
            {t('ডাউনওয়ার্কসআপ টাইম ট্র্যাকার (Windows)', 'DownWorksUp Time Tracker for Windows')}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleFloatingTracker}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-md cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            {floatingOpen
              ? t('ফ্লোটিং উইন্ডো লুকান', 'Hide Floating Window')
              : t('ফ্লোটিং উইন্ডো খুলুন', 'Launch Floating Window')}
          </button>
          <button
            type="button"
            onClick={handleDownloadInstaller}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t('Windows অ্যাপ ডাউনলোড', 'Download for Windows')}
          </button>
        </div>
      </div>

      {/* Main Split: Live Latest-Model Windows 11 Time Tracker App + Windows Specs & Protection */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 flex justify-center xl:justify-start">
          <TimeTrackerWidget
            contractOptions={contracts}
            onSessionSaved={onSessionsChange}
            onOpenWorkDiary={onOpenWorkDiary}
            onOpenManualTime={onOpenWorkDiary}
            onNavigate={onNavigate}
          />
        </div>

        <div className="xl:col-span-7 space-y-5">
          {/* Windows Desktop Capabilities Card */}
          <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
            <div className="px-6 py-4 bg-[#004432] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-md bg-white/15 flex items-center justify-center">
                  <Windows11BadgeIcon className="w-4 h-4 text-white" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold">
                    {t('লেটেস্ট উইন্ডোজ ১১ ফ্লুয়েন্ট ডিজাইন', 'Latest Windows 11 Fluent Edition')}
                  </h2>
                  <p className="text-xs text-[#C5DFD4]">
                    {t('v5.8 · শুধুমাত্র Windows 10/11 64-bit সাপোর্টেড', 'v5.8 · Windows 10 & 11 (64-bit) Only')}
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-[#FF8D98] tabular-nums">
                {formatHrsMins(todaySeconds)} {t('ঘণ্টা আজ', 'hrs today')}
              </span>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
              <div className="space-y-1.5">
                <p className="font-bold text-[#0A0C0B]">
                  {t('১০-মিনিট স্ক্রিন ক্যাপচার ও অ্যাক্টিভিটি', '10-Minute Screen Capture & Activity')}
                </p>
                <p className="text-[#262B28] leading-relaxed">
                  {t(
                    'প্রতিটি ১০ মিনিটের সেশনে স্বয়ংক্রিয় স্ক্রিন ক্যাপচার ও কিবোর্ড-মাউস অ্যাক্টিভিটি বার যুক্ত হয়ে সরাসরি ওয়ার্ক ডায়েরিতে সেভ হয়।',
                    'Every 10-minute segment logs verified activity bars and screen captures directly into your Work Diary.'
                  )}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-[#0A0C0B]">
                  {t('মেমো ও পেমেন্ট সুরক্ষা (৳ টাকা)', 'Memo & Hourly Payment Protection')}
                </p>
                <p className="text-[#262B28] leading-relaxed">
                  {t(
                    'কাজের স্পষ্ট মেমো লিখে রাখলে আপনার ঘণ্টাভিত্তিক প্রতিটি সেশন সম্পূর্ণ পেমেন্ট সুরক্ষার আওতায় থাকবে।',
                    'Clear work memos qualify every tracked hourly segment for full BDT hourly payment protection.'
                  )}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-[#0A0C0B]">
                  {t('উইন্ডোজ গ্লোবাল শর্টকাট', 'Windows Keyboard Shortcuts')}
                </p>
                <p className="text-[#262B28] leading-relaxed">
                  {t(
                    'যেকোনো সফটওয়্যারে কাজ করার সময় Ctrl + Alt + S চেপে টাইমার অন বা অফ করুন।',
                    'Press Ctrl + Alt + S from any Windows app to toggle time tracking without switching screens.'
                  )}
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-bold text-[#0A0C0B]">
                  {t('তাৎক্ষণিক ওয়ার্ক ডায়েরি সিঙ্ক', 'Instant Work Diary Sync')}
                </p>
                <p className="text-[#262B28] leading-relaxed">
                  {t(
                    'টাইমার বন্ধ করার সাথে সাথেই সেশনগুলো ওয়ার্ক ডায়েরি ও সাপ্তাহিক টাইমশিটে আপডেট হয়ে যায়।',
                    'Turning the switch OFF immediately logs your tracked block into Work Diary and Weekly Summary.'
                  )}
                </p>
              </div>
            </div>
          </section>

          {/* Hourly Weekly Billing Cycle Visual (Reference Image 23) */}
          <HourlyPaymentScheduleCard />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. HOURLY PAYMENT PROTECTION 3-WEEK BILLING TIMELINE (Reference Image 23)
// ============================================================================
export function HourlyPaymentScheduleCard() {
  const { t } = useLanguage();
  return (
    <section className="bg-white border border-[#D8DFDA] rounded-md p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[#0A0C0B] inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#006A4E]" />
            {t('ঘণ্টাভিত্তিক সাপ্তাহিক পেমেন্ট সাইকেল', 'Hourly Weekly Payment Cycle')}
          </h2>
          <p className="text-xs text-[#4A524D] mt-1">
            {t(
              'উইন্ডোজ টাইম ট্র্যাকারে লগ করা সময় প্রতি সোমবার ক্লায়েন্টকে ইনভয়েস করা হয় এবং পরবর্তী বুধবার উত্তোলনযোগ্য হয়।',
              'Hours logged in the Windows Time Tracker are invoiced every Monday and become available for BDT payout on the following Wednesday.'
            )}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[520px] space-y-2">
          <div className="grid grid-cols-17 gap-1 text-[11px] font-bold text-center">
            <div className="col-span-7 bg-[#F3F8F5] text-[#004432] py-1.5 rounded-t border border-[#D8DFDA]">
              {t('সপ্তাহ ১ — কাজের সময়', 'Week 1 — Log Time')}
            </div>
            <div className="col-span-7 bg-[#EDF1EE] text-[#141816] py-1.5 rounded-t border border-[#D8DFDA]">
              {t('সপ্তাহ ২ — রিভিউ পিরিয়ড', 'Week 2 — Client Review')}
            </div>
            <div className="col-span-3 bg-[#E2E7E4] text-[#0A0C0B] py-1.5 rounded-t border border-[#D8DFDA]">
              {t('সপ্তাহ ৩', 'Week 3')}
            </div>
          </div>

          <div className="grid grid-cols-17 gap-1 text-[10px] font-mono font-bold text-center">
            {['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'].map((day) => (
              <div key={`w1_${day}`} className="bg-[#006A4E] text-white py-2 rounded-[3px]">
                {day}
              </div>
            ))}
            <div className="bg-[#0A0C0B] text-white py-2 rounded-[3px]" title="Client Charged">
              MO
            </div>
            {['TU', 'WE', 'TH'].map((day) => (
              <div key={`w2_${day}`} className="bg-[#E5EAE7] text-[#262B28] py-2 rounded-[3px]">
                {day}
              </div>
            ))}
            <div className="bg-[#004432] text-white py-2 rounded-[3px]" title="Final Day to Dispute">
              FR
            </div>
            {['SA', 'SU'].map((day) => (
              <div key={`w2e_${day}`} className="bg-[#E5EAE7] text-[#4A524D] py-2 rounded-[3px]">
                {day}
              </div>
            ))}
            {['MO', 'TU'].map((day) => (
              <div key={`w3_${day}`} className="bg-[#E5EAE7] text-[#4A524D] py-2 rounded-[3px]">
                {day}
              </div>
            ))}
            <div className="bg-[#D92338] text-white py-2 rounded-[3px]" title="Funds Available">
              WE
            </div>
          </div>

          <div className="grid grid-cols-17 gap-1 text-[10px] text-center font-semibold pt-1">
            <div className="col-span-7 text-[#006A4E]">
              {t('বিলিং পিরিয়ড (সোম–রবি)', 'Billing Period')}
            </div>
            <div className="col-span-2 text-[#0A0C0B]">
              {t('ইনভয়েস', 'Invoiced')}
            </div>
            <div className="col-span-3 text-[#004432]">
              {t('রিভিউ শেষ (শুক্র)', 'Review Ends')}
            </div>
            <div className="col-span-2 text-[#5B6560]">
              {t('সিকিউরিটি', 'Security')}
            </div>
            <div className="col-span-3 text-[#D92338]">
              {t('টাকা উত্তোলনযোগ্য', 'Funds Available')}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 3. UPGRADED WORK DIARY PANEL (Images 9, 12, 13, 14, 19, 20, 21)
// ============================================================================
export function WorkDiaryPanel({
  contracts,
  sessions,
  onSessionsChange,
  onOpenTimeTracker,
}: Omit<SharedTrackerProps, 'onNavigate'> & {
  onOpenTimeTracker: () => void;
}) {
  const { pushToast } = useMarketplace();
  const { lang, t } = useLanguage();

  const [dayOffset, setDayOffset] = useState(0);
  const [selectedContract, setSelectedContract] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [tzMode, setTzMode] = useState<'BST' | 'UTC'>('BST');

  // Edit Memo Modal (Image 13)
  const [editingSession, setEditingSession] = useState<TrackedSession | null>(null);
  const [editMemoText, setEditMemoText] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Request Manual Time Modal (Image 14)
  const [showManualModal, setShowManualModal] = useState(false);
  const [manualContract, setManualContract] = useState(contracts[0]?.title || 'Active Contract');
  const [manualMinutes, setManualMinutes] = useState('30');
  const [manualMemo, setManualMemo] = useState('');

  const selectedDateKey = getDateKeyForOffset(dayOffset);
  const diaryDateLabel = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [dayOffset, lang]);

  const daySessions = useMemo(() => {
    return sessions.filter((s) => {
      if (s.dateKey !== selectedDateKey) return false;
      if (selectedContract !== 'all' && s.contractTitle !== selectedContract) return false;
      return true;
    });
  }, [sessions, selectedDateKey, selectedContract]);

  const trackedSeconds = daySessions
    .filter((s) => s.kind === 'auto')
    .reduce((sum, s) => sum + s.seconds, 0);
  const manualSeconds = daySessions
    .filter((s) => s.kind === 'manual')
    .reduce((sum, s) => sum + s.seconds, 0);
  const totalSeconds = trackedSeconds + manualSeconds;

  const openEditMemo = (session: TrackedSession) => {
    setEditingSession(session);
    setEditMemoText(session.memo);
    setOpenMenuId(null);
  };

  const handleSaveEditedMemo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSession) return;
    const updated = sessions.map((s) =>
      s.id === editingSession.id ? { ...s, memo: editMemoText.trim() } : s
    );
    saveTrackedSessions(updated);
    onSessionsChange(updated);
    setEditingSession(null);
    pushToast('success', t('ওয়ার্ক ডায়েরি মেমো আপডেট হয়েছে।', 'Work diary memo updated.'));
  };

  const handleRemoveSession = (id: string) => {
    const updated = sessions.filter((s) => s.id !== id);
    saveTrackedSessions(updated);
    onSessionsChange(updated);
    setOpenMenuId(null);
    pushToast('info', t('সেশনটি ওয়ার্ক ডায়েরি থেকে মুছে ফেলা হয়েছে।', 'Session removed from Work Diary.'));
  };

  const handleAddManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(10, Math.min(720, Number(manualMinutes) || 30));
    const chosenContract = contracts.find((c) => c.title === manualContract) || contracts[0];
    const now = new Date();
    const start = new Date(now.getTime() - mins * 60 * 1000);
    const fmt = (d: Date) =>
      d
        .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        .toLowerCase();

    const nextEntry: TrackedSession = {
      id: `mt_${Date.now()}`,
      contractTitle: chosenContract?.title || manualContract,
      clientName: chosenContract?.client || t('ক্লায়েন্ট', 'Client'),
      activity: t('ম্যানুয়াল সময়', 'Manual Time'),
      memo: manualMemo.trim(),
      seconds: mins * 60,
      hourlyRate: chosenContract?.hourlyRate || 1200,
      dateKey: selectedDateKey,
      startTimeLabel: fmt(start),
      endTimeLabel: fmt(now),
      recordedAt: fmt(now),
      kind: 'manual',
      activityScore: 8,
    };

    const updated = [nextEntry, ...sessions];
    saveTrackedSessions(updated);
    onSessionsChange(updated);
    setManualMemo('');
    setShowManualModal(false);
    pushToast(
      'success',
      t(`${formatHrsMins(mins * 60)} ঘণ্টা ম্যানুয়াল সময় যুক্ত হয়েছে।`, `Added ${formatHrsMins(mins * 60)} hrs manual time.`)
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Row matching Images 9 & 14 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
          {t('ওয়ার্ক ডায়েরি', 'Work diary')}
        </h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenTimeTracker}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-full cursor-pointer"
          >
            <Windows11BadgeIcon className="w-3.5 h-3.5" />
            {t('Windows টাইম ট্র্যাকার', 'Windows Time Tracker')}
          </button>
          <button
            type="button"
            onClick={() => setShowManualModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-full cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('ম্যানুয়াল সময় অনুরোধ করুন', 'Request Manual Time')}
          </button>
        </div>
      </div>

      <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
        {/* Filter & Controls Row (Images 9 & 19) */}
        <div className="px-6 py-4 border-b border-[#E8EEEA] flex flex-wrap items-center justify-between gap-3">
          {/* Date Picker */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center border border-[#C6D1CA] rounded-md bg-white overflow-hidden text-xs font-semibold text-[#0A0C0B]">
              <button
                type="button"
                onClick={() => setDayOffset((d) => d - 1)}
                className="px-2.5 py-2 hover:bg-[#F3F8F5] text-[#006A4E] cursor-pointer"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 py-2 inline-flex items-center gap-2 border-x border-[#E8EEEA]">
                <Calendar className="w-3.5 h-3.5 text-[#006A4E]" />
                {diaryDateLabel}
              </span>
              <button
                type="button"
                disabled={dayOffset >= 0}
                onClick={() => setDayOffset((d) => Math.min(0, d + 1))}
                className="px-2.5 py-2 hover:bg-[#F3F8F5] text-[#006A4E] disabled:opacity-35 cursor-pointer"
                aria-label="Next day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {dayOffset !== 0 && (
              <button
                type="button"
                onClick={() => setDayOffset(0)}
                className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
              >
                {t('আজ', 'Today')}
              </button>
            )}
          </div>

          {/* Contract Selector + Grid/List Toggle + Timezone */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedContract}
              onChange={(e) => setSelectedContract(e.target.value)}
              aria-label={t('কন্ট্রাক্ট নির্বাচন করুন', 'Select contract')}
              className="px-3 py-2 text-xs font-medium bg-white border border-[#C6D1CA] rounded-md text-[#0A0C0B] focus:outline-none focus:border-[#006A4E] max-w-[230px] cursor-pointer"
            >
              <option value="all">{t('সব কন্ট্রাক্ট', 'All contracts')}</option>
              {contracts.map((c) => (
                <option key={c.id} value={c.title}>
                  {c.title}
                </option>
              ))}
            </select>

            <div className="inline-flex border border-[#C6D1CA] rounded-md overflow-hidden">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title={t('গ্রিড ভিউ', 'Grid view')}
                className={`p-2 cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#006A4E] text-white'
                    : 'bg-white text-[#262B28] hover:bg-[#F3F8F5]'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title={t('তালিকা ভিউ', 'List view')}
                className={`p-2 cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#006A4E] text-white'
                    : 'bg-white text-[#262B28] hover:bg-[#F3F8F5]'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <select
              value={tzMode}
              onChange={(e) => setTzMode(e.target.value as 'BST' | 'UTC')}
              aria-label="Timezone"
              className="px-2.5 py-2 text-xs font-semibold bg-white border border-[#C6D1CA] rounded-md text-[#0A0C0B] focus:outline-none focus:border-[#006A4E] cursor-pointer"
            >
              <option value="BST">BST (UTC+6)</option>
              <option value="UTC">UTC</option>
            </select>
          </div>
        </div>

        {/* Summary Strip (Images 9 & 20) */}
        <div className="px-6 py-4 border-b border-[#E8EEEA] flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5">
            <span className="font-display text-base font-bold text-[#0A0C0B] tabular-nums">
              {t('মোট:', 'Total:')} {formatHrsMins(totalSeconds)} hrs
            </span>
            <button
              type="button"
              onClick={() => onSessionsChange(loadTrackedSessions())}
              title={t('রিফ্রেশ করুন', 'Refresh diary')}
              className="text-[#006A4E] hover:text-[#004432] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#1E2421] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#006A4E]" />
              {t('ট্র্যাকড:', 'Tracked:')} <strong>{formatHrsMins(trackedSeconds)} hrs</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-amber-500" />
              {t('ম্যানুয়াল:', 'Manual:')} <strong>{formatHrsMins(manualSeconds)} hrs</strong>
            </span>
          </div>
        </div>

        {/* Sessions Body */}
        {daySessions.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#F3F8F5] text-[#006A4E] mx-auto flex items-center justify-center">
              <Clock className="w-6 h-6" />
            </div>
            <p className="font-display text-sm font-bold text-[#0A0C0B]">
              {t('এই তারিখে কোনো রেকর্ডকৃত সময় নেই', 'No data for this date')}
            </p>
            <p className="text-xs text-[#4A524D] max-w-md mx-auto">
              {t(
                'উইন্ডোজ টাইম ট্র্যাকার চালু করে কাজ ট্র্যাক করুন অথবা উপরের বাটন থেকে ম্যানুয়াল সময় যোগ করুন।',
                'Start tracking with the Windows Time Tracker or click Request Manual Time to log your work.'
              )}
            </p>
            <button
              type="button"
              onClick={onOpenTimeTracker}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
            >
              <Windows11BadgeIcon className="w-3.5 h-3.5" />
              {t('Windows টাইম ট্র্যাকার চালু করুন', 'Open Windows Time Tracker')}
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          /* Hourly Slot Grid View (Images 20 & 21) */
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {daySessions.map((session) => (
              <div
                key={session.id}
                className="border border-[#D8DFDA] rounded-md overflow-hidden bg-white flex flex-col"
              >
                <div
                  className={`px-3 py-1.5 text-[11px] font-semibold truncate ${
                    session.memo
                      ? 'bg-[#006A4E] text-white'
                      : 'bg-amber-50 text-amber-800 border-b border-amber-200'
                  }`}
                >
                  {session.memo || t('মেমো নেই — যোগ করুন', 'Memo missing — click to add')}
                </div>
                <div className="p-3 space-y-2.5 flex-1">
                  {session.screenshotUrl ? (
                    <img
                      src={session.screenshotUrl}
                      alt={session.contractTitle}
                      className="w-full h-28 object-cover rounded border border-[#E8EEEA]"
                    />
                  ) : (
                    <div className="w-full h-28 rounded border border-dashed border-[#C6D1CA] bg-[#FAFBF9] flex flex-col items-center justify-center text-[11px] text-[#5B6560]">
                      <Clock className="w-5 h-5 text-amber-500 mb-1" />
                      {t('ম্যানুয়াল এন্ট্রি', 'Manual time entry')}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-[#262B28] tabular-nums">
                      {session.startTimeLabel} ({formatHrsMins(session.seconds)} hrs)
                    </span>
                    <div className="flex items-center gap-0.5" aria-hidden="true">
                      {Array.from({ length: 10 }, (_, idx) => (
                        <span
                          key={idx}
                          className={`w-1.5 h-2.5 rounded-[1px] ${
                            idx < session.activityScore ? 'bg-[#006A4E]' : 'bg-[#DCE3DE]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-[#EEF2EF] text-[11px]">
                    <span className="text-[#4A524D] truncate max-w-[130px]">
                      {session.contractTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditMemo(session)}
                      className="font-semibold text-[#006A4E] hover:underline cursor-pointer"
                    >
                      {t('মেমো এডিট', 'Edit Memo')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Classic Upwork Grouped List View (Images 9, 12, 14) */
          <div className="divide-y divide-[#E8EEEA]">
            {daySessions.map((session) => (
              <div key={session.id} className="p-6 space-y-3.5 hover:bg-[#FAFBF9] transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#0A0C0B]">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          session.kind === 'auto' ? 'bg-[#006A4E]' : 'bg-amber-500'
                        }`}
                      />
                      <span className="font-mono tabular-nums">
                        {session.startTimeLabel} - {session.endTimeLabel} (
                        {formatHrsMins(session.seconds)} hrs)
                      </span>
                      <span className="text-[#5B6560] font-normal">· {session.contractTitle}</span>
                    </div>

                    {session.memo ? (
                      <p className="text-sm text-[#1E2421] leading-relaxed">{session.memo}</p>
                    ) : (
                      <div className="space-y-2 pt-0.5">
                        <p className="text-xs italic text-[#262B28]">
                          {t(
                            'মেমো অনুপস্থিত। পেমেন্ট সুরক্ষা পেতে আপনার কাজের বিবরণ যোগ করুন।',
                            'Memo missing. Add it to get payment protection and let client know what you worked on.'
                          )}
                        </p>
                        <button
                          type="button"
                          onClick={() => openEditMemo(session)}
                          className="px-4 py-1.5 text-xs font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-full cursor-pointer"
                        >
                          {t('মেমো যোগ করুন', 'Add Memo')}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Action Menu (Edit group / Remove group — Image 14) */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((prev) => (prev === session.id ? null : session.id))
                      }
                      aria-label="Session options"
                      className="w-8 h-8 rounded-full border border-[#D8DFDA] bg-white hover:border-[#006A4E] text-[#4A524D] hover:text-[#006A4E] flex items-center justify-center cursor-pointer"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                    {openMenuId === session.id && (
                      <div className="absolute right-0 mt-1.5 w-48 bg-white border border-[#D8DFDA] rounded-md shadow-lg py-1 z-20 text-xs">
                        <button
                          type="button"
                          onClick={() => openEditMemo(session)}
                          className="w-full px-4 py-2 text-left text-[#0A0C0B] hover:bg-[#E8F4EF] cursor-pointer"
                        >
                          {t('গ্রুপ এডিট করুন', 'Edit group')} ({formatHrsMins(session.seconds)} hrs)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSession(session.id)}
                          className="w-full px-4 py-2 text-left text-[#D92338] hover:bg-[#FDF0F1] cursor-pointer"
                        >
                          {t('গ্রুপ মুছুন', 'Remove group')} ({formatHrsMins(session.seconds)} hrs)
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Screenshot Thumbnail + 10-bar Activity Meter (Images 9 & 12) */}
                {session.screenshotUrl && (
                  <div className="w-48 space-y-1.5 pt-1">
                    <img
                      src={session.screenshotUrl}
                      alt={session.memo || session.contractTitle}
                      className="w-full h-24 object-cover rounded border border-[#D8DFDA]"
                    />
                    <div className="grid grid-cols-10 gap-0.5" aria-hidden="true">
                      {Array.from({ length: 10 }, (_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 rounded-[1px] ${
                            idx < session.activityScore ? 'bg-[#006A4E]' : 'bg-[#DCE3DE]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-[11px] text-[#4A524D] text-right font-mono tabular-nums">
                      {session.startTimeLabel}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* EDIT TIME / MEMO MODAL (Exact Reference Image 13) */}
      {editingSession && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#D8DFDA] rounded-xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                {t('সময় ও মেমো এডিট করুন', 'Edit time')}
              </h2>
              <button
                type="button"
                onClick={() => setEditingSession(null)}
                className="p-1 text-[#4A524D] hover:text-[#0A0C0B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditedMemo} className="p-6 space-y-4">
              <p className="text-xs text-[#262B28]">
                {t(
                  'ক্লায়েন্ট যেন আপনার কাজটি সহজে বুঝতে পারেন সেভাবে কাজের বিবরণ লিখুন।',
                  'Include any details that will help client understand your work.'
                )}
              </p>
              <p className="text-xs font-bold text-[#0A0C0B] font-mono tabular-nums">
                {t('নির্বাচিত সময়:', 'Total selected:')}{' '}
                {formatHrsMins(editingSession.seconds)} hrs
              </p>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#0A0C0B]">
                  {t('মেমো', 'Memo')}
                </label>
                <textarea
                  rows={4}
                  maxLength={140}
                  value={editMemoText}
                  onChange={(e) => setEditMemoText(e.target.value)}
                  className="w-full p-3 text-sm text-[#0A0C0B] border border-[#006A4E] rounded-md focus:outline-none resize-none"
                />
                <p className="text-right font-mono text-[11px] text-[#5B6560] tabular-nums">
                  {Math.max(0, 140 - editMemoText.length)}{' '}
                  {t('অক্ষর বাকি', 'characters left')}
                </p>
              </div>

              <p className="text-[11px] text-[#4A524D] leading-relaxed">
                <strong>{t('নোট:', 'Note:')}</strong>{' '}
                {t(
                  'পেমেন্ট সুরক্ষা নিশ্চিত করতে মেমোতে আপনার কাজের সুস্পষ্ট বিবরণ থাকতে হবে।',
                  'memos must adequately describe the activity performed to qualify for payment protection.'
                )}
              </p>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSession(null)}
                  className="px-5 py-2 text-xs font-semibold text-[#006A4E] border border-[#C6D1CA] hover:bg-[#F3F8F5] rounded-full cursor-pointer"
                >
                  {t('বাতিল', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-full cursor-pointer"
                >
                  {t('সেভ করুন', 'Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REQUEST MANUAL TIME MODAL (Reference Image 14) */}
      {showManualModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#D8DFDA] rounded-xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                {t('ম্যানুয়াল সময় যোগ করুন', 'Request Manual Time')}
              </h2>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="p-1 text-[#4A524D] hover:text-[#0A0C0B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddManualSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0A0C0B] mb-1">
                  {t('কন্ট্রাক্ট', 'Contract')}
                </label>
                <select
                  value={manualContract}
                  onChange={(e) => setManualContract(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#C6D1CA] rounded-md focus:outline-none focus:border-[#006A4E]"
                >
                  {contracts.map((c) => (
                    <option key={c.id} value={c.title}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A0C0B] mb-1">
                  {t('মিনিট (১০-মিনিটের গুণিতক)', 'Duration in minutes')} ({diaryDateLabel})
                </label>
                <input
                  type="number"
                  step={10}
                  min={10}
                  max={720}
                  required
                  value={manualMinutes}
                  onChange={(e) => setManualMinutes(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#C6D1CA] rounded-md focus:outline-none focus:border-[#006A4E]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A0C0B] mb-1">
                  {t('কাজের বিবরণ (Memo)', 'Work memo')}
                </label>
                <textarea
                  rows={3}
                  maxLength={140}
                  required
                  value={manualMemo}
                  onChange={(e) => setManualMemo(e.target.value)}
                  placeholder={t(
                    'যেমন: ক্লায়েন্টের ফিডব্যাক অনুযায়ী ইউআই সংশোধন',
                    'e.g., Completed UI revisions and deliverable export'
                  )}
                  className="w-full p-3 text-xs border border-[#C6D1CA] rounded-md focus:outline-none focus:border-[#006A4E] resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#E8EEEA]">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#262B28] hover:bg-[#EDF1EE] rounded-full cursor-pointer"
                >
                  {t('বাতিল', 'Cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-full cursor-pointer"
                >
                  {t('সময় সেভ করুন', 'Save Time')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. WEEKLY SUMMARY & TIMESHEET REPORT (Images 17, 18, 25)
// ============================================================================
export function WeeklySummaryAndTimesheetPanel({
  contracts,
  sessions,
  onOpenWorkDiary,
}: {
  contracts: TrackerContractOption[];
  sessions: TrackedSession[];
  onOpenWorkDiary: () => void;
}) {
  const { pushToast } = useMarketplace();
  const { t, formatTaka } = useLanguage();

  const todayKey = getDateKeyForOffset(0);
  const last24Secs = sessions
    .filter((s) => s.dateKey === todayKey)
    .reduce((sum, s) => sum + s.seconds, 0);
  const thisWeekSecs = sessions.reduce((sum, s) => sum + s.seconds, 0);
  const primaryRate = contracts[0]?.hourlyRate || 1200;
  const thisWeekEarned = Math.round((thisWeekSecs / 3600) * primaryRate);

  // Build Mon-Sun 7-day grid for current week
  const weekDays = useMemo(() => {
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const now = new Date();
    const dayOfWeek = (now.getDay() + 6) % 7; // Monday = 0
    return names.map((label, idx) => {
      const d = new Date();
      d.setDate(now.getDate() - dayOfWeek + idx);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const daySecs = sessions
        .filter((s) => s.dateKey === key)
        .reduce((sum, s) => sum + s.seconds, 0);
      return {
        label,
        shortDate: `${d.getMonth() + 1}/${d.getDate()}`,
        key,
        seconds: daySecs,
      };
    });
  }, [sessions]);

  // Group sessions by dateKey for Weekly Summary table (Image 25)
  const groupedByDay = useMemo(() => {
    const map = new Map<string, TrackedSession[]>();
    for (const s of sessions) {
      const arr = map.get(s.dateKey) || [];
      arr.push(s);
      map.set(s.dateKey, arr);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [sessions]);

  const handleExportCsv = () => {
    const header = 'Date,Contract,Type,Hours,Rate (BDT),Amount (BDT),Memo\n';
    const rows = sessions
      .map((s) => {
        const hrs = (s.seconds / 3600).toFixed(2);
        const amt = Math.round((s.seconds / 3600) * (s.hourlyRate || primaryRate));
        return `"${s.dateKey}","${s.contractTitle.replace(/"/g, '""')}",${s.kind},${hrs},${s.hourlyRate || primaryRate},${amt},"${s.memo.replace(/"/g, '""')}"`;
      })
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'downworksup-weekly-summary.csv';
    link.click();
    URL.revokeObjectURL(url);
    pushToast('success', t('সাপ্তাহিক রিপোর্ট CSV ডাউনলোড হয়েছে।', 'Weekly summary CSV downloaded.'));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
          {t('সাপ্তাহিক সারসংক্ষেপ ও টাইমশিট', 'Weekly summary & Timesheet')}
        </h1>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenWorkDiary}
            className="px-4 py-2 text-xs font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-full cursor-pointer"
          >
            {t('ওয়ার্ক ডায়েরি দেখুন', 'Open Work Diary')}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-full cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t('CSV এক্সপোর্ট', 'Export CSV')}
          </button>
        </div>
      </div>

      {/* 4-Column Time & Earnings Metric Strip (Reference Image 17) */}
      <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E8EEEA]">
          <div className="p-5">
            <p className="text-xs font-semibold text-[#4A524D]">{t('গত ২৪ ঘণ্টা', 'Last 24hrs')}</p>
            <p className="font-mono text-2xl font-bold text-[#0A0C0B] tabular-nums mt-2">
              {formatHrsMins(last24Secs)}{' '}
              <span className="text-sm font-normal text-[#5B6560]">hrs</span>
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold text-[#4A524D] inline-flex items-center gap-1">
              {t('এই সপ্তাহে', 'This week')}
              <HelpCircle className="w-3.5 h-3.5 text-[#006A4E]" />
            </p>
            <p className="font-mono text-2xl font-bold text-[#006A4E] tabular-nums mt-2">
              {formatHrsMins(thisWeekSecs)}{' '}
              <span className="text-sm font-normal text-[#5B6560]">hrs</span>
            </p>
            <p className="text-[11px] text-[#5B6560] mt-0.5">
              {t('৪০ ঘণ্টার সাপ্তাহিক সীমা', 'Of 40hr weekly limit')}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold text-[#4A524D]">{t('এই সপ্তাহের আয়', 'Week earnings')}</p>
            <p className="font-mono text-2xl font-bold text-[#0A0C0B] tabular-nums mt-2">
              {formatTaka(thisWeekEarned)}
            </p>
            <p className="text-[11px] text-[#5B6560] mt-0.5 font-mono tabular-nums">
              {formatTaka(primaryRate, { perHour: true })}
            </p>
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold text-[#4A524D]">{t('মোট সেশন', 'Logged blocks')}</p>
            <p className="font-mono text-2xl font-bold text-[#0A0C0B] tabular-nums mt-2">
              {sessions.length}
            </p>
            <p className="text-[11px] text-[#5B6560] mt-0.5">
              {t('যাচাইকৃত ওয়ার্ক ডায়েরি', 'Verified in Work Diary')}
            </p>
          </div>
        </div>

        {/* Timesheet This Week Mon–Sun Bar (Reference Image 17) */}
        <div className="p-6 border-t border-[#E8EEEA] space-y-4">
          <h2 className="font-display text-base font-bold text-[#0A0C0B]">
            {t('এই সপ্তাহের টাইমশিট', 'Timesheet this week')}
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8EEEA] text-[#4A524D]">
                  {weekDays.map((day) => (
                    <th key={day.key} className="py-2.5 px-2 text-center font-semibold">
                      <div>{day.label}</div>
                      <div className="font-mono text-[11px] text-[#5B6560]">{day.shortDate}</div>
                    </th>
                  ))}
                  <th className="py-2.5 px-3 text-right font-semibold border-l border-[#E8EEEA]">
                    {t('ঘণ্টা', 'Hours')}
                  </th>
                  <th className="py-2.5 px-3 text-right font-semibold">{t('রেট', 'Rate')}</th>
                  <th className="py-2.5 px-3 text-right font-semibold">{t('পরিমাণ (৳)', 'Amount')}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-[#FAFBF9]">
                  {weekDays.map((day) => (
                    <td
                      key={day.key}
                      className={`py-3.5 px-2 text-center font-mono tabular-nums ${
                        day.seconds > 0
                          ? 'bg-[#E8F4EF] text-[#006A4E] font-bold'
                          : 'text-[#7A847E]'
                      }`}
                    >
                      {day.seconds > 0 ? formatHrsMins(day.seconds) : '—'}
                    </td>
                  ))}
                  <td className="py-3.5 px-3 text-right font-mono font-bold text-[#0A0C0B] tabular-nums border-l border-[#E8EEEA]">
                    {formatHrsMins(thisWeekSecs)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono font-semibold text-[#006A4E] tabular-nums">
                    {formatTaka(primaryRate, { perHour: true })}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono font-bold text-[#0A0C0B] tabular-nums">
                    {formatTaka(thisWeekEarned)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Weekly Summary Grouped by Day Table (Reference Image 25) */}
      <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
            {t('সাপ্তাহিক সারসংক্ষেপ (দিন অনুযায়ী)', 'Weekly summary (grouped by day)')}
          </h2>
          <span className="font-mono text-xs font-bold text-[#006A4E] tabular-nums">
            {t('মোট:', 'Total:')} {formatHrsMins(thisWeekSecs)} hrs · {formatTaka(thisWeekEarned)}
          </span>
        </div>

        {groupedByDay.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#4A524D]">
            {t(
              'উইন্ডোজ টাইম ট্র্যাকারে সেশন রেকর্ড করলে দিন অনুযায়ী হিসাব এখানে দেখাবে।',
              'Sessions logged from your Windows Time Tracker will appear grouped by day here.'
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8EEEA] text-[#4A524D] bg-[#FAFBF9]">
                  <th className="py-3 px-6">{t('কন্ট্রাক্ট', 'Contract')}</th>
                  <th className="py-3 px-4 text-right">{t('ঘণ্টা', 'Hours')}</th>
                  <th className="py-3 px-4 text-right">{t('পরিমাণ (৳)', 'Amount')}</th>
                  <th className="py-3 px-6 text-right">{t('ধরন', 'Type')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8EEEA]">
                {groupedByDay.map(([dateKey, items]) => {
                  const daySecs = items.reduce((s, x) => s + x.seconds, 0);
                  const dayAmt = items.reduce(
                    (s, x) => s + Math.round((x.seconds / 3600) * (x.hourlyRate || primaryRate)),
                    0
                  );
                  return (
                    <tr key={dateKey} className="hover:bg-[#FAFBF9]">
                      <td className="py-4 px-6">
                        <p className="font-bold text-[#0A0C0B] font-mono tabular-nums">{dateKey}</p>
                        <p className="text-[#006A4E] font-semibold mt-0.5">
                          {items[0].contractTitle}
                          {items.length > 1 ? ` (+${items.length - 1})` : ''}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-right font-mono font-bold text-[#0A0C0B] tabular-nums">
                        {formatHrsMins(daySecs)}
                      </td>
                      <td className="py-4 px-4 text-right font-mono font-bold text-[#006A4E] tabular-nums">
                        {formatTaka(dayAmt)}
                      </td>
                      <td className="py-4 px-6 text-right text-[#4A524D]">
                        {items.every((i) => i.kind === 'auto')
                          ? t('উইন্ডোজ ট্র্যাকড', 'Windows Tracked')
                          : t('ট্র্যাকড / ম্যানুয়াল', 'Tracked / Manual')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#F3F8F5] font-bold text-[#0A0C0B] border-t border-[#D8DFDA]">
                  <td className="py-3.5 px-6">{t('সর্বমোট', 'Total')}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {formatHrsMins(thisWeekSecs)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-[#006A4E] tabular-nums">
                    {formatTaka(thisWeekEarned)}
                  </td>
                  <td className="py-3.5 px-6" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <HourlyPaymentScheduleCard />
    </div>
  );
}
