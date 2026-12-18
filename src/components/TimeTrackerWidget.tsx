import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  Clock,
  Download,
  Keyboard,
  MessageSquare,
  Minus,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Square,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import type { AppRoute } from '../types/marketplace';

export interface TrackedSession {
  id: string;
  contractTitle: string;
  clientName: string;
  activity: string;
  memo: string;
  seconds: number;
  hourlyRate: number;
  dateKey: string;
  startTimeLabel: string;
  endTimeLabel: string;
  recordedAt: string;
  kind: 'auto' | 'manual';
  activityScore: number; // 1..10 segments
  screenshotUrl?: string;
}

export const TRACKED_SESSIONS_STORAGE_KEY = 'downworksup_tracked_sessions_v1';

export function getDateKeyForOffset(dayOffset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function getTodayDateKey(): string {
  return getDateKeyForOffset(0);
}

export function loadTrackedSessions(): TrackedSession[] {
  try {
    const raw = window.localStorage.getItem(TRACKED_SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => ({
        id: String(item.id || `ts_${Date.now()}`),
        contractTitle: String(item.contractTitle || 'Active Contract'),
        clientName: String(item.clientName || 'Client'),
        activity: String(item.activity || 'Project Work'),
        memo: String(item.memo || ''),
        seconds: Number(item.seconds) || 600,
        hourlyRate: Number(item.hourlyRate) || 1200,
        dateKey: String(item.dateKey || getTodayDateKey()),
        startTimeLabel: String(item.startTimeLabel || item.recordedAt || '10:00 am'),
        endTimeLabel: String(item.endTimeLabel || item.recordedAt || '10:10 am'),
        recordedAt: String(item.recordedAt || '10:00 am'),
        kind: item.kind === 'manual' ? 'manual' : 'auto',
        activityScore: Math.max(1, Math.min(10, Number(item.activityScore) || 7)),
        screenshotUrl: typeof item.screenshotUrl === 'string' ? item.screenshotUrl : undefined,
      }));
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

export function saveTrackedSessions(sessions: TrackedSession[]): void {
  try {
    window.localStorage.setItem(
      TRACKED_SESSIONS_STORAGE_KEY,
      JSON.stringify(sessions.slice(0, 80))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function formatHrsMins(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export interface TrackerContractOption {
  id: string;
  title: string;
  client: string;
  hourlyRate?: number;
  weeklyLimit?: number;
}

interface TimeTrackerWidgetProps {
  contractOptions?: TrackerContractOption[];
  onSessionSaved?: (sessions: TrackedSession[]) => void;
  onOpenWorkDiary?: () => void;
  onOpenManualTime?: () => void;
  onClose?: () => void;
  onNavigate: (route: AppRoute, id?: string) => void;
}

const REMINDER_OPTIONS = [
  { value: 0, bn: 'কোনো রিমাইন্ডার নয়', en: 'No reminder' },
  { value: 15, bn: 'প্রতি ১৫ মিনিটে', en: 'Every 15 minutes' },
  { value: 30, bn: 'প্রতি ৩০ মিনিটে', en: 'Every 30 minutes' },
  { value: 60, bn: 'প্রতি ১ ঘণ্টায়', en: 'Every 1 hour' },
];

function Windows11Logo({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden="true">
      <rect x="1" y="1" width="6.3" height="6.3" rx="0.7" />
      <rect x="8.7" y="1" width="6.3" height="6.3" rx="0.7" />
      <rect x="1" y="8.7" width="6.3" height="6.3" rx="0.7" />
      <rect x="8.7" y="8.7" width="6.3" height="6.3" rx="0.7" />
    </svg>
  );
}

export function TimeTrackerWidget({
  contractOptions = [],
  onSessionSaved,
  onOpenWorkDiary,
  onOpenManualTime,
  onClose,
  onNavigate,
}: TimeTrackerWidgetProps) {
  const { account, myFreelancerProfile, pushToast } = useMarketplace();
  const { t, formatTaka } = useLanguage();

  const contracts: TrackerContractOption[] = useMemo(() => {
    if (contractOptions.length > 0) return contractOptions;
    return [
      {
        id: 'default_hourly_1',
        title:
          myFreelancerProfile?.title ||
          t('ফুল-স্ট্যাক ওয়েব অ্যাপ্লিকেশন ডেভেলপমেন্ট', 'Full-Stack Web Application Build'),
        client: t('ঢাকা ডিজিটাল স্টুডিও', 'Dhaka Digital Studio'),
        hourlyRate: myFreelancerProfile?.hourlyRate || 1200,
        weeklyLimit: 40,
      },
      {
        id: 'default_hourly_2',
        title: t('ইউআই/ইউএক্স ডিজাইন ও প্রোটোটাইপিং', 'UI/UX Design & Prototyping Sprint'),
        client: t('বেঙ্গল কমার্স লিমিটেড', 'Bengal Commerce Ltd.'),
        hourlyRate: myFreelancerProfile?.hourlyRate || 950,
        weeklyLimit: 30,
      },
    ];
  }, [contractOptions, myFreelancerProfile?.title, myFreelancerProfile?.hourlyRate, t]);

  const [screen, setScreen] = useState<'session' | 'contracts' | 'add-memo'>('session');
  const [selectedContractId, setSelectedContractId] = useState(contracts[0].id);
  const [contractSearch, setContractSearch] = useState('');
  const [minimized, setMinimized] = useState(false);
  const [expandedWidth, setExpandedWidth] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sessionStartDate, setSessionStartDate] = useState<Date | null>(null);
  const [memo, setMemo] = useState('');
  const [remindMinutes, setRemindMinutes] = useState(0);
  const [timezoneMode, setTimezoneMode] = useState<'UTC' | 'BST'>('BST');

  const [latestCaptureUrl, setLatestCaptureUrl] = useState<string | null>(null);
  const [latestCaptureTime, setLatestCaptureTime] = useState<string | null>(null);
  const [latestActivityScore, setLatestActivityScore] = useState<number>(8);
  const [capturingNow, setCapturingNow] = useState(false);

  const [showTodayTip, setShowTodayTip] = useState(false);
  const [showShortcutTip, setShowShortcutTip] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [shortcutsEnabled, setShortcutsEnabled] = useState(true);
  const [winNotification, setWinNotification] = useState<string | null>(null);
  const [sessionsCache, setSessionsCache] = useState<TrackedSession[]>(() => loadTrackedSessions());

  const notifTimerRef = useRef<number | null>(null);

  const activeContract =
    contracts.find((c) => c.id === selectedContractId) || contracts[0];

  const freelancerName =
    myFreelancerProfile?.displayName ||
    account?.displayName ||
    t('ফ্রিল্যান্সার', 'Freelancer');

  const showWindowsBanner = useCallback((text: string) => {
    setWinNotification(text);
    if (notifTimerRef.current) window.clearTimeout(notifTimerRef.current);
    notifTimerRef.current = window.setTimeout(() => setWinNotification(null), 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (notifTimerRef.current) window.clearTimeout(notifTimerRef.current);
    };
  }, []);

  // Tick live timer every second while ON
  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  // Memo reminder while running
  useEffect(() => {
    if (!isRunning || remindMinutes <= 0) return;
    const id = window.setInterval(() => {
      showWindowsBanner(
        t('আপনার কাজের মেমো আপডেট করুন', 'Reminder: update your current work memo')
      );
    }, remindMinutes * 60 * 1000);
    return () => window.clearInterval(id);
  }, [isRunning, remindMinutes, showWindowsBanner, t]);

  // Keyboard shortcut Ctrl+Alt+S to start/stop timer (Windows desktop feel)
  useEffect(() => {
    if (!shortcutsEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setIsRunning((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcutsEnabled]);

  const todayKey = getTodayDateKey();
  const loggedTodaySeconds = useMemo(
    () =>
      sessionsCache
        .filter((s) => s.contractTitle === activeContract.title && s.dateKey === todayKey)
        .reduce((sum, s) => sum + s.seconds, 0),
    [sessionsCache, activeContract.title, todayKey]
  );

  const loggedWeekSeconds = useMemo(
    () =>
      sessionsCache
        .filter((s) => s.contractTitle === activeContract.title)
        .reduce((sum, s) => sum + s.seconds, 0),
    [sessionsCache, activeContract.title]
  );

  const totalTodaySeconds = loggedTodaySeconds + elapsedSeconds;
  const totalWeekSeconds = loggedWeekSeconds + elapsedSeconds;
  const weeklyLimitHrs = activeContract.weeklyLimit || 40;
  const weekProgressPct = Math.min(100, (totalWeekSeconds / (weeklyLimitHrs * 3600)) * 100);

  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;
  const remainingChars = Math.max(0, 140 - memo.length);

  // Create a crisp synthetic preview canvas fallback if Display Capture is unavailable/cancelled
  const buildFallbackCaptureDataUrl = useCallback((): string => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    // Windows 11 desktop backdrop in subtle bottle green slate
    ctx.fillStyle = '#0F1F1A';
    ctx.fillRect(0, 0, 480, 270);
    // Simulated active workspace window
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(24, 22, 432, 206);
    ctx.fillStyle = '#004432';
    ctx.fillRect(24, 22, 432, 26);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`DownWorksUp — ${activeContract.title.slice(0, 38)}`, 36, 39);
    // Simulated editor / workspace rows
    ctx.fillStyle = '#E8F4EF';
    ctx.fillRect(36, 60, 110, 152);
    ctx.fillStyle = '#F6F7F5';
    ctx.fillRect(156, 60, 288, 72);
    ctx.fillStyle = '#006A4E';
    ctx.fillRect(168, 74, 150, 10);
    ctx.fillStyle = '#94A39B';
    ctx.fillRect(168, 92, 240, 8);
    ctx.fillRect(168, 106, 195, 8);
    ctx.fillStyle = '#F6F7F5';
    ctx.fillRect(156, 142, 288, 70);
    ctx.fillStyle = '#D92338';
    ctx.fillRect(168, 156, 90, 9);
    ctx.fillStyle = '#94A39B';
    ctx.fillRect(168, 174, 220, 8);
    // Windows 11 taskbar
    ctx.fillStyle = '#182420';
    ctx.fillRect(0, 240, 480, 30);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '10px monospace';
    ctx.fillText(
      new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      420,
      259
    );
    return canvas.toDataURL('image/png');
  }, [activeContract.title]);

  const handleCaptureScreen = useCallback(async () => {
    setCapturingNow(true);
    let capturedDataUrl = '';
    try {
      if (navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function') {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { width: 640, height: 360 },
          audio: false,
        });
        const video = document.createElement('video');
        video.srcObject = stream;
        await video.play();
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 270;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          capturedDataUrl = canvas.toDataURL('image/jpeg', 0.72);
        }
        stream.getTracks().forEach((tr) => tr.stop());
      }
    } catch {
      // User dismissed browser screen picker or sandbox disallows DisplayMedia — use clean workspace capture
    }

    if (!capturedDataUrl) {
      capturedDataUrl = buildFallbackCaptureDataUrl();
    }

    const score = Math.floor(Math.random() * 3) + 7; // 7..9 active segments
    setLatestCaptureUrl(capturedDataUrl);
    setLatestActivityScore(score);
    setLatestCaptureTime(t('এইমাত্র', 'Just now'));
    setCapturingNow(false);
    showWindowsBanner(t('স্ক্রিন ক্যাপচার সম্পন্ন হয়েছে', 'Screen captured for Work Diary'));
  }, [buildFallbackCaptureDataUrl, showWindowsBanner, t]);

  const saveCurrentSession = useCallback(
    (explicitSeconds?: number) => {
      const secs = Math.max(600, explicitSeconds ?? elapsedSeconds);
      const endDate = new Date();
      const startDate = sessionStartDate || new Date(endDate.getTime() - secs * 1000);
      const fmt = (d: Date) =>
        d
          .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
          .toLowerCase();

      const nextEntry: TrackedSession = {
        id: `ts_${Date.now()}`,
        contractTitle: activeContract.title,
        clientName: activeContract.client,
        activity: t('ঘণ্টাভিত্তিক সেশন', 'Hourly Tracked Session'),
        memo: memo.trim(),
        seconds: secs,
        hourlyRate: activeContract.hourlyRate || myFreelancerProfile?.hourlyRate || 1200,
        dateKey: getTodayDateKey(),
        startTimeLabel: fmt(startDate),
        endTimeLabel: fmt(endDate),
        recordedAt: fmt(endDate),
        kind: 'auto',
        activityScore: latestActivityScore,
        screenshotUrl: latestCaptureUrl || buildFallbackCaptureDataUrl(),
      };

      const updated = [nextEntry, ...loadTrackedSessions()];
      saveTrackedSessions(updated);
      setSessionsCache(updated);
      onSessionSaved?.(updated);
    },
    [
      elapsedSeconds,
      sessionStartDate,
      activeContract,
      memo,
      myFreelancerProfile?.hourlyRate,
      latestActivityScore,
      latestCaptureUrl,
      buildFallbackCaptureDataUrl,
      onSessionSaved,
      t,
    ]
  );

  const startTrackingNow = () => {
    setScreen('session');
    setIsRunning(true);
    setSessionStartDate(new Date());
    setShowShortcutTip(false);
    showWindowsBanner(t('টাইম ট্র্যাকিং শুরু হয়েছে', 'Time tracking started'));
    if (!latestCaptureUrl) {
      const snap = buildFallbackCaptureDataUrl();
      setLatestCaptureUrl(snap);
      setLatestCaptureTime(t('এইমাত্র', 'Just now'));
    }
  };

  const stopTrackingNow = () => {
    setIsRunning(false);
    if (elapsedSeconds >= 5) {
      saveCurrentSession(Math.max(600, elapsedSeconds));
      pushToast(
        'success',
        t(
          'সেশনটি ওয়ার্ক ডায়েরিতে সেভ হয়েছে (১০-মিনিট সেগমেন্ট)।',
          'Session saved to your Work Diary (10-minute segment).'
        )
      );
    }
    setElapsedSeconds(0);
    setSessionStartDate(null);
    showWindowsBanner(t('টাইম ট্র্যাকিং বন্ধ করা হয়েছে', 'Time tracking stopped'));
  };

  const handleToggleSwitch = () => {
    if (isRunning) {
      stopTrackingNow();
    } else if (!memo.trim()) {
      setScreen('add-memo');
    } else {
      startTrackingNow();
    }
  };

  const handleDownloadWindowsSetup = () => {
    const content = [
      'DownWorksUp Time Tracker for Windows 10 / Windows 11 (64-bit)',
      'Version: 5.8.0-win64 (Latest Fluent Model)',
      'Platform: Windows Only (x64 / ARM64)',
      '------------------------------------------------------------',
      `Account: ${freelancerName}`,
      'Features:',
      '- Automatic 10-minute Work Diary screenshot sync',
      '- Real-time keyboard & mouse activity level tracking',
      '- Hourly Payment Protection in BDT (Taka)',
      '- Shortcut: Ctrl + Alt + S to toggle ON / OFF',
      '',
      'Web App Mode: Launch directly from DownWorksUp > My Jobs > Time Tracker (Windows).',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'DownWorksUp-TimeTracker-Windows11-Setup-Guide.txt';
    link.click();
    URL.revokeObjectURL(url);
    pushToast(
      'success',
      t(
        'Windows 10/11 টাইম ট্র্যাকার সেটআপ গাইড ডাউনলোড হয়েছে।',
        'Windows 10/11 Time Tracker package guide downloaded.'
      )
    );
  };

  const filteredContracts = useMemo(() => {
    const q = contractSearch.trim().toLowerCase();
    if (!q) return contracts;
    return contracts.filter((c) => `${c.title} ${c.client}`.toLowerCase().includes(q));
  }, [contracts, contractSearch]);

  const todayWeekday = useMemo(() => {
    return new Date().toLocaleDateString('en-US', { weekday: 'short' });
  }, []);

  // Minimized Windows 11 Floating Taskbar Pill
  if (minimized) {
    return (
      <div className="bg-[#004432] text-white border border-white/20 rounded-xl shadow-2xl px-3.5 py-2.5 flex items-center gap-3 w-fit">
        <span className="w-6 h-6 rounded-md bg-[#006A4E] flex items-center justify-center text-white shrink-0">
          <Windows11Logo className="w-3.5 h-3.5" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#D6E8E0] truncate max-w-[140px]">
            {activeContract.title}
          </p>
          <p className="font-mono text-xs font-bold tabular-nums">
            {hours}h {String(minutes).padStart(2, '0')}m {String(seconds).padStart(2, '0')}s ·{' '}
            <span className={isRunning ? 'text-[#5EF2B7]' : 'text-[#FF8D98]'}>
              {isRunning ? 'ON' : 'OFF'}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMinimized(false)}
          title={t('বড় করুন', 'Restore window')}
          className="px-2.5 py-1 text-xs font-semibold bg-white/15 hover:bg-white/25 rounded-md cursor-pointer"
        >
          {t('খুলুন', 'Restore')}
        </button>
      </div>
    );
  }

  return (
    <div
      className={`relative bg-white border border-[#C6D1CA] rounded-xl shadow-[0_20px_50px_-14px_rgba(0,68,50,0.28)] overflow-hidden transition-all w-full ${
        expandedWidth ? 'max-w-[440px]' : 'max-w-[368px]'
      }`}
    >
      {/* Windows 11 Fluent Toast Banner (Image 10) */}
      {winNotification && (
        <div className="absolute top-11 left-3 right-3 z-30 bg-[#0A0C0B] text-white rounded-lg shadow-xl border border-white/15 px-3.5 py-2.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-6 h-6 rounded-full bg-[#006A4E] text-white font-display text-[10px] font-bold flex items-center justify-center shrink-0">
              DW
            </span>
            <span className="text-xs font-medium truncate">{winNotification}</span>
          </div>
          <button
            type="button"
            onClick={() => setWinNotification(null)}
            className="text-white/70 hover:text-white cursor-pointer"
            aria-label="Close notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* AUTHENTIC WINDOWS 11 FLUENT TITLE BAR (Strictly Windows — ZERO macOS dots!) */}
      <div className="h-10 bg-[#14532D] text-white flex items-center justify-between pl-3.5 select-none border-b border-[#EF0000]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="keep-white w-6 h-6 rounded-[6px] bg-white p-0.5 flex items-center justify-center shrink-0 shadow-xs">
            <img
              src="./assets/aistudio/favicon_app_icon___app_intro_logo_129c5022.png"
              alt="DownWorksUp"
              className="w-full h-full object-contain"
            />
          </span>
          <span className="font-display text-xs font-semibold tracking-tight truncate">
            DownWorks<span className="text-[#97EA3B]">Up</span>{' '}
            <span className="text-[#D5EAD8] font-normal">Time Tracker</span>
          </span>
          <span className="hidden sm:inline-block text-[10px] font-mono text-[#97EA3B] border-l border-white/20 pl-2">
            Win 11
          </span>
        </div>

        {/* Native Windows 11 Caption Buttons: Minimize (—), Maximize/Resize (□), Close (×) */}
        <div className="flex items-stretch h-full shrink-0">
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label={t('মিনিমাইজ', 'Minimize')}
            title={t('মিনিমাইজ', 'Minimize')}
            className="w-10 h-full flex items-center justify-center text-[#D6E8E0] hover:bg-white/12 transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setExpandedWidth((p) => !p)}
            aria-label={t('সাইজ পরিবর্তন', 'Resize window')}
            title={t('সাইজ পরিবর্তন', 'Resize')}
            className="w-10 h-full flex items-center justify-center text-[#D6E8E0] hover:bg-white/12 transition-colors cursor-pointer"
          >
            <Square className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => (onClose ? onClose() : setMinimized(true))}
            aria-label={t('বন্ধ করুন', 'Close')}
            title={t('বন্ধ করুন', 'Close')}
            className="w-11 h-full flex items-center justify-center text-white hover:bg-[#D92338] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SCREEN A: CONTRACTS LIST VIEW (Images 2 & 3)                       */}
      {/* ================================================================= */}
      {screen === 'contracts' && (
        <div className="min-h-[440px] flex flex-col">
          <div className="p-4 border-b border-[#E8EEEA] space-y-3 bg-[#FAFBF9]">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#5B6560] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={contractSearch}
                  onChange={(e) => setContractSearch(e.target.value)}
                  placeholder={t('কন্ট্রাক্ট খুঁজুন', 'Search contracts')}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#C6D1CA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setSessionsCache(loadTrackedSessions());
                  showWindowsBanner(t('কন্ট্রাক্ট তালিকা রিফ্রেশ হয়েছে', 'Contracts refreshed'));
                }}
                title={t('রিফ্রেশ করুন', 'Refresh contracts')}
                className="w-9 h-9 rounded-full border border-[#C6D1CA] bg-white hover:bg-[#E8F4EF] text-[#006A4E] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#4A524D] px-0.5">
              <span>{t('ক্লায়েন্ট ও কন্ট্রাক্ট', 'Client Name')}</span>
              <span>{t('এই সপ্তাহে ঘণ্টা', 'Hours this week')}</span>
            </div>
          </div>

          <div className="flex-1 divide-y divide-[#EEF2EF] max-h-[340px] overflow-y-auto">
            {filteredContracts.map((c) => {
              const cWeekSecs = sessionsCache
                .filter((s) => s.contractTitle === c.title)
                .reduce((sum, s) => sum + s.seconds, 0);
              const isSelected = c.id === activeContract.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedContractId(c.id);
                    setScreen('session');
                  }}
                  className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F3F8F5] transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#E8F4EF]/65' : 'bg-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm font-bold text-[#0A0C0B] truncate">
                      {c.title}
                    </p>
                    <p className="text-xs text-[#4A524D] truncate mt-0.5">
                      {c.client} ·{' '}
                      <span className="font-mono text-[#006A4E] font-semibold tabular-nums">
                        {formatTaka(c.hourlyRate || 1200, { perHour: true })}
                      </span>
                    </p>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#0A0C0B] tabular-nums shrink-0">
                    {cWeekSecs > 0 ? `${formatHrsMins(cWeekSecs)} hrs` : '—'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SCREEN B: ADD MEMO BEFORE STARTING TRACKER (Image 7)              */}
      {/* ================================================================= */}
      {screen === 'add-memo' && (
        <div className="p-5 min-h-[440px] flex flex-col justify-between">
          <div className="space-y-4">
            <div className="pb-3 border-b border-[#E8EEEA]">
              <p className="font-display text-base font-bold text-[#0A0C0B]">
                {t('মেমো যোগ করুন', 'Add Memo')}
              </p>
              <p className="text-xs text-[#4A524D] mt-0.5 truncate">{activeContract.title}</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#0A0C0B]">
                {t('মেমো (কাজের বিবরণ)', 'Memo')}
              </label>
              <textarea
                rows={4}
                maxLength={140}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder={t(
                  'আপনি এখন কী কাজ করছেন তা লিখুন (পেমেন্ট সুরক্ষার জন্য)...',
                  'What are you working on?'
                )}
                className="w-full p-3 text-xs text-[#0A0C0B] placeholder:text-[#6B756F] border border-[#C6D1CA] rounded-lg focus:outline-none focus:border-[#006A4E] resize-none"
              />
              <p className="font-mono text-[11px] text-[#5B6560] tabular-nums">
                {remainingChars} {t('অক্ষর বাকি', 'characters remaining')}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#0A0C0B]">
                {t('মেমো পরিবর্তনের রিমাইন্ডার:', 'Reminder to change memo every:')}
              </label>
              <select
                value={remindMinutes}
                onChange={(e) => setRemindMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-white border border-[#C6D1CA] rounded-lg focus:outline-none focus:border-[#006A4E] cursor-pointer"
              >
                {REMINDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.bn, opt.en)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-5 mt-5 border-t border-[#E8EEEA] grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setScreen('session')}
              className="py-2.5 text-xs font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#F3F8F5] rounded-full cursor-pointer transition-colors"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="button"
              onClick={startTrackingNow}
              className="py-2.5 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-full cursor-pointer transition-colors"
            >
              {t('ট্র্যাকিং শুরু করুন', 'Start Tracking')}
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* SCREEN C: MAIN ACTIVE SESSION TRACKER (Images 1, 4, 6, 11)         */}
      {/* ================================================================= */}
      {screen === 'session' && (
        <div className="relative">
          {/* Active Contract Top Bar */}
          <div className="px-4 py-3 border-b border-[#E8EEEA] bg-[#FAFBF9] flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setScreen('contracts')}
              title={t('সব কন্ট্রাক্ট দেখুন', 'Back to contracts')}
              className="w-7 h-7 rounded-md hover:bg-[#E8F4EF] text-[#006A4E] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold text-[#0A0C0B] truncate">
                {activeContract.title}
              </p>
              <p className="text-[11px] text-[#4A524D] truncate">{activeContract.client}</p>
            </div>
            <span className="text-[11px] font-semibold text-[#006A4E] shrink-0">
              {isRunning ? t('অনলাইন', 'Online') : t('প্রস্তুত', 'Ready')}
            </span>
          </div>

          <div className="p-5 space-y-4">
            {/* Hero Timer + Sleek ON/OFF Toggle (Images 1 & 4) */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-display leading-none tabular-nums flex items-baseline gap-1">
                  <span
                    className={`text-3xl font-bold tracking-tight ${
                      isRunning ? 'text-[#006A4E]' : 'text-[#0A0C0B]'
                    }`}
                  >
                    {hours}
                  </span>
                  <span className="text-lg font-medium text-[#4A524D] mr-1">hrs</span>
                  <span
                    className={`text-3xl font-bold tracking-tight ${
                      isRunning ? 'text-[#006A4E]' : 'text-[#0A0C0B]'
                    }`}
                  >
                    {String(minutes).padStart(2, '0')}
                  </span>
                  <span className="text-lg font-medium text-[#4A524D]">m</span>
                  {isRunning && (
                    <span className="ml-1 font-mono text-xs font-bold text-[#D92338]">
                      :{String(seconds).padStart(2, '0')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#4A524D] mt-1.5">
                  {t('বর্তমান সেশন', 'Current Session')}
                </p>
              </div>

              {/* Latest Fluent Tactile ON / OFF Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={isRunning}
                onClick={handleToggleSwitch}
                className={`relative inline-flex items-center w-[72px] h-9 rounded-full px-1.5 transition-colors cursor-pointer shrink-0 ${
                  isRunning ? 'bg-[#006A4E]' : 'bg-[#5B6560]'
                }`}
              >
                <span
                  className={`text-[11px] font-bold tracking-wider text-white uppercase ${
                    isRunning ? 'ml-1.5' : 'ml-auto mr-1.5'
                  }`}
                >
                  {isRunning ? 'ON' : 'OFF'}
                </span>
                <span
                  className={`absolute top-1.5 w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                    isRunning ? 'translate-x-[38px]' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Today & This Week Stats with Interactive Tooltip (Images 1 & 4) */}
            <div className="relative pt-1 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-sm font-bold text-[#0A0C0B] tabular-nums">
                    {formatHrsMins(totalTodaySeconds)} hrs
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowTodayTip((p) => !p)}
                    className="text-xs text-[#4A524D] hover:text-[#006A4E] hover:underline cursor-pointer"
                  >
                    {t('আজ', 'Today')} ({todayWeekday} {timezoneMode})
                  </button>
                </div>

                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-[#0A0C0B] tabular-nums">
                    {formatHrsMins(totalWeekSeconds)} {t('এর মধ্যে', 'of')} {weeklyLimitHrs} hrs
                  </p>
                  <p className="text-xs font-semibold text-[#006A4E]">
                    {t('এই সপ্তাহ', 'This week')} ({timezoneMode})
                  </p>
                </div>
              </div>

              {/* Subtle Weekly Limit Progress Bar */}
              <div className="h-1.5 bg-[#E5EAE7] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#006A4E] rounded-full transition-all"
                  style={{ width: `${Math.max(2, weekProgressPct)}%` }}
                />
              </div>

              {/* Today UTC/Local Explanation Popover (Image 4) */}
              {showTodayTip && (
                <div className="absolute left-0 top-14 z-20 w-72 bg-white border border-[#C6D1CA] rounded-lg shadow-xl p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-[#0A0C0B]">
                      {t('আজ (UTC বা স্থানীয় সময়)', 'Today (UTC or Local)')}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowTodayTip(false)}
                      className="text-[#006A4E] hover:text-[#0A0C0B] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[#262B28] leading-relaxed">
                    {t(
                      'প্রতি ১০ মিনিটের ব্যবধানে আপনার বিলযোগ্য সময় রেকর্ড হয়। নিচে সেটিংস থেকে UTC বা বাংলাদেশ সময় (BST) বেছে নিতে পারবেন।',
                      'Hours billed today are captured in 10-minute increments. Switch between UTC and local Bangladesh time (BST) in Settings.'
                    )}
                  </p>
                </div>
              )}
            </div>

            {/* Inline Memo Box (Image 1) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[#0A0C0B]">
                  {t('মেমো', 'Memo')}
                </label>
                <span className="font-mono text-[10px] text-[#5B6560] tabular-nums">
                  {remainingChars}
                </span>
              </div>
              <textarea
                rows={2}
                maxLength={140}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder={t('আপনি এখন কী কাজ করছেন?', 'What are you working on?')}
                className="w-full px-3 py-2 text-xs text-[#0A0C0B] placeholder:text-[#6B756F] bg-[#FAFBF9] focus:bg-white border border-[#C6D1CA] rounded-lg focus:outline-none focus:border-[#006A4E] resize-none"
              />
            </div>

            {/* Latest Screen Capture Card (Images 1, 4, 6, 11) */}
            <div className="relative space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#0A0C0B]">
                  {t('সর্বশেষ স্ক্রিন ক্যাপচার', 'Latest Screen Capture')}
                </p>
                <div className="flex items-center gap-2">
                  {latestCaptureTime && (
                    <span className="text-[11px] text-[#5B6560]">{latestCaptureTime}</span>
                  )}
                  <button
                    type="button"
                    disabled={capturingNow}
                    onClick={() => void handleCaptureScreen()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#006A4E] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {capturingNow ? t('ক্যাপচার হচ্ছে...', 'Capturing...') : t('ক্যাপচার', 'Capture')}
                  </button>
                </div>
              </div>

              <div className="border border-[#D8DFDA] rounded-lg bg-[#F6F7F5] overflow-hidden min-h-[128px] flex flex-col justify-center">
                {latestCaptureUrl ? (
                  <div className="p-2 space-y-2 bg-white">
                    <img
                      src={latestCaptureUrl}
                      alt={t('সর্বশেষ স্ক্রিন ক্যাপচার', 'Latest work diary screen capture')}
                      className="w-full h-28 object-cover rounded border border-[#E8EEEA]"
                    />
                    <div className="flex items-center justify-between text-[11px] px-0.5">
                      <span className="text-[#4A524D] font-medium">
                        {t('অ্যাক্টিভিটি লেভেল', 'Activity')} ({latestActivityScore}/10)
                      </span>
                      <div className="flex items-center gap-0.5" aria-hidden="true">
                        {Array.from({ length: 10 }, (_, idx) => (
                          <span
                            key={idx}
                            className={`w-2 h-2 rounded-[2px] ${
                              idx < latestActivityScore ? 'bg-[#006A4E]' : 'bg-[#DCE3DE]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 px-4 text-center space-y-2">
                    <div className="w-12 h-12 rounded-full bg-[#E8F4EF] text-[#006A4E] mx-auto flex items-center justify-center">
                      <Monitor className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-medium text-[#4A524D]">
                      {t('এখনো কোনো স্ক্রিন ক্যাপচার হয়নি', 'No captures yet')}
                    </p>
                  </div>
                )}
              </div>

              {/* Keyboard Shortcuts Tip Card (Image 1) */}
              {showShortcutTip && (
                <div className="bg-white border border-[#C6D1CA] rounded-lg shadow-lg p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-[#0A0C0B] inline-flex items-center gap-1.5">
                      <Keyboard className="w-3.5 h-3.5 text-[#006A4E]" />
                      {t('কিবোর্ড শর্টকাট ব্যবহার করুন', 'Check out Windows shortcuts')}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowShortcutTip(false)}
                      className="text-[#5B6560] hover:text-[#0A0C0B] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#262B28] leading-relaxed">
                    {t(
                      'শুধুমাত্র কিবোর্ড (Ctrl + Alt + S) ব্যবহার করে দ্রুত টাইম ট্র্যাকার চালু বা বন্ধ করুন।',
                      'Use Ctrl + Alt + S on Windows to toggle tracking instantly from any window.'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowShortcutTip(false)}
                    className="px-4 py-1.5 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-full cursor-pointer"
                  >
                    {t('বুঝেছি', 'Got it')}
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Links Row: View Work Diary | Add Manual Time (Images 4 & 6) */}
            <div className="pt-1 flex items-center justify-between text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  if (onOpenWorkDiary) onOpenWorkDiary();
                  else onNavigate('freelancer-dashboard', 'work-diary');
                }}
                className="text-[#006A4E] hover:underline cursor-pointer"
              >
                {t('ওয়ার্ক ডায়েরি দেখুন', 'View Work Diary')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onOpenManualTime) onOpenManualTime();
                  else onNavigate('freelancer-dashboard', 'work-diary');
                }}
                className="inline-flex items-center gap-1 text-[#006A4E] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('ম্যানুয়াল সময়', 'Add Manual Time')}
              </button>
            </div>
          </div>

          {/* Windows Settings Drawer (Triggered by Gear Icon) */}
          {showSettings && (
            <div className="mx-4 mb-3 p-3.5 bg-[#F6F7F5] border border-[#D8DFDA] rounded-lg space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <p className="font-bold text-[#0A0C0B] inline-flex items-center gap-1.5">
                  <Windows11Logo className="w-3.5 h-3.5 text-[#006A4E]" />
                  {t('উইন্ডোজ অ্যাপ সেটিংস', 'Windows App Settings')}
                </p>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="text-[#5B6560] hover:text-[#0A0C0B] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#262B28] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#006A4E]" />
                  {t('টাইম জোন', 'Time zone')}
                </span>
                <div className="inline-flex rounded-md border border-[#C6D1CA] overflow-hidden bg-white">
                  {(['BST', 'UTC'] as const).map((tz) => (
                    <button
                      key={tz}
                      type="button"
                      onClick={() => setTimezoneMode(tz)}
                      className={`px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        timezoneMode === tz
                          ? 'bg-[#006A4E] text-white'
                          : 'text-[#262B28] hover:bg-[#F3F8F5]'
                      }`}
                    >
                      {tz}
                    </button>
                  ))}
                </div>
              </div>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[#262B28]">
                  {t('কিবোর্ড শর্টকাট (Ctrl+Alt+S)', 'Keyboard shortcut (Ctrl+Alt+S)')}
                </span>
                <input
                  type="checkbox"
                  checked={shortcutsEnabled}
                  onChange={(e) => setShortcutsEnabled(e.target.checked)}
                  className="accent-[#006A4E]"
                />
              </label>
              <button
                type="button"
                onClick={handleDownloadWindowsSetup}
                className="w-full py-2 px-3 bg-[#004432] hover:bg-[#00503A] text-white font-semibold rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {t('Windows 10/11 প্যাকেজ ডাউনলোড', 'Download for Windows 10/11')}
              </button>
            </div>
          )}
        </div>
      )}

      {/* WINDOWS APP FOOTER BAR (Images 1, 2, 4, 6, 11) */}
      <div className="px-4 py-2.5 bg-[#FAFBF9] border-t border-[#E8EEEA] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              setScreen('session');
              setShowSettings((p) => !p);
            }}
            aria-label={t('সেটিংস', 'Settings')}
            title={t('উইন্ডোজ অ্যাপ সেটিংস', 'Windows App Settings')}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              showSettings
                ? 'bg-[#E8F4EF] text-[#006A4E]'
                : 'text-[#262B28] hover:bg-[#E8F4EF] hover:text-[#006A4E]'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-[#0A0C0B] truncate">{freelancerName}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose?.();
            onNavigate('messages');
          }}
          aria-label={t('মেসেজ খুলুন', 'Open Messages')}
          title={t('মেসেজ খুলুন', 'Open Messages')}
          className="p-1.5 rounded-md text-[#006A4E] hover:bg-[#E8F4EF] transition-colors cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
