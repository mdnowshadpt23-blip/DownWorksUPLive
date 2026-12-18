import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import type { AppRoute, WorkspaceRole } from '../types/marketplace';

interface AuthPageProps {
  mode: 'login' | 'signup';
  onNavigate: (route: AppRoute, id?: string) => void;
}

export function AuthPage({ mode, onNavigate }: AuthPageProps) {
  const {
    platformSettings,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    sendPasswordReset,
  } = useMarketplace();
  const { t, formatNumber } = useLanguage();

  const [role, setRole] = useState<WorkspaceRole>('client');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setResetSent(false);

    if (mode === 'signup') {
      if (password.length < 8) {
        setErrorMsg(
          t('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।', 'Password must be at least 8 characters long.')
        );
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg(t('পাসওয়ার্ড দুটি মিলছে না।', 'Passwords do not match.'));
        return;
      }
      setSubmitting(true);
      try {
        const res = await signUpWithEmail({ displayName, email, password, role });
        if (res.ok) {
          onNavigate(role === 'freelancer' ? 'onboarding' : 'client-dashboard');
        } else if (res.error) {
          setErrorMsg(res.error);
        }
      } finally {
        setSubmitting(false);
      }
    } else {
      setSubmitting(true);
      try {
        const res = await signInWithEmail(email, password);
        if (res.ok) {
          onNavigate('client-dashboard');
        } else if (res.error) {
          setErrorMsg(res.error);
        }
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    const ok = await signInWithGoogle();
    if (ok) {
      onNavigate(mode === 'signup' && role === 'freelancer' ? 'onboarding' : 'client-dashboard');
    }
  };

  const handleResetPassword = async () => {
    setErrorMsg('');
    const res = await sendPasswordReset(email);
    if (res.ok) {
      setResetSent(true);
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-3.5rem)] sm:min-h-[calc(100vh-4rem)] flex flex-col bg-[#FFFDF9] dark:bg-[#0B1B15]">
      {/* Signature Royal Emerald · Antique Gold · Crimson Full-Width Top Ribbon */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#004432] via-[#C69C4B] to-[#D92338] shrink-0" />

      {/* Full-Wide Edge-to-Edge Split Architectural Layout */}
      <div className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT ROYAL EMERALD SANCTUARY */}
        <aside className="lg:col-span-5 xl:col-span-5 relative bg-gradient-to-b from-[#002D21] via-[#003E2E] to-[#001F17] text-white px-6 py-10 sm:px-10 sm:py-12 lg:px-12 xl:px-16 lg:py-14 flex flex-col justify-between overflow-hidden">
          {/* Subtle Architectural Gold Glow & Fine Frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#C69C4B]/14 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-[#D92338]/14 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 sm:inset-6 rounded-xl border border-[#E5C784]/20"
          />

          <div className="relative z-10 max-w-xl mx-auto lg:mx-0 w-full space-y-7 my-auto py-2">
            {/* Official Brand Logo Header */}
            <div className="flex flex-wrap items-center gap-3.5">
              <div className="inline-flex items-center bg-[#FFFDF9] px-3.5 py-2 rounded-xl border border-[#E5C784]/55 shadow-md">
                <img
                  src="./assets/aistudio/DownWorksUp_transparent_logo_fd6f751e.png"
                  alt="DownWorksUp — Work · Talent · Growth"
                  className="h-9 sm:h-10 w-auto object-contain"
                />
              </div>
              <div className="leading-tight">
                <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-[#E5C784]">
                  {t('রয়েল প্রিমিয়াম অ্যাকাউন্ট', 'Royal Member Access')}
                </p>
                <p className="text-xs text-[#C7DFD4]">
                  {t('ডাউনওয়ার্কসআপ বাংলাদেশ', 'DownWorksUp Bangladesh')}
                </p>
              </div>
            </div>

            {/* Editorial Headline */}
            <div className="space-y-3.5">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-snug text-white">
                {mode === 'signup'
                  ? t('আপনার প্রিমিয়াম ওয়ার্কস্পেস শুরু করুন', 'Begin Your Royal Workspace')
                  : t('ডাউনওয়ার্কসআপ-এ স্বাগতম', 'Welcome Back to DownWorksUp')}
              </h1>
              <div className="w-16 h-[2px] bg-gradient-to-r from-[#E5C784] to-[#D92338]" />
              <p className="text-sm sm:text-base text-[#DCEBE4] leading-relaxed">
                {t(
                  'বাংলাদেশের অভিজাত ও বিশ্বস্ত ফ্রিল্যান্সিং প্ল্যাটফর্মে যুক্ত হোন — নিরাপদ টাকা (৳) এসক্রো, যাচাইকৃত দক্ষ ট্যালেন্ট এবং তাৎক্ষণিক বিকাশ, নগদ, রকেট, উপায় ও ব্যাংক পেমেন্ট।',
                  'Step into Bangladesh’s premier freelance marketplace — protected BDT (৳) escrow, vetted senior specialists, and direct bKash, Nagad, Rocket, Upay, and bank settlements.'
                )}
              </p>
            </div>

            {/* Royal Executive Guarantees */}
            <ul className="space-y-4 text-sm text-[#F0F7F4] pt-5 border-t border-[#E5C784]/20">
              <li className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#E5C784] mt-1 shrink-0" />
                <span>
                  {t(
                    'ব্যাংক-গ্রেড ব্যক্তিগত তথ্য, বিলিং ও কোম্পানির সুরক্ষা',
                    'Bank-grade protection for private billing and company profiles'
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-[#E5C784] mt-1 shrink-0" />
                <span>
                  {t(
                    'রিয়েল-টাইম প্রপোজাল, সরাসরি নিয়োগ ও Windows 11 টাইম ট্র্যাকার',
                    'Real-time proposals, direct hiring, and Windows 11 Time Tracker'
                  )}
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Award className="w-4 h-4 text-[#E5C784] mt-1 shrink-0" />
                <span>
                  {t(
                    `স্বচ্ছ ${formatNumber(platformSettings.platformFeePercent)}% প্ল্যাটফর্ম ফি · ফিক্সড ৳৫০০+ · ঘণ্টাভিত্তিক ৳১০০+/ঘণ্টা`,
                    `Transparent ${platformSettings.platformFeePercent}% platform fee · Fixed ৳500+ · Hourly ৳100+/hr`
                  )}
                </span>
              </li>
            </ul>

            {/* Bottom Royal Metrics Bar */}
            <div className="pt-6 border-t border-[#E5C784]/20 grid grid-cols-3 gap-3 text-center">
              <div className="bg-white/[0.05] border border-[#E5C784]/20 rounded-xl py-3 px-2">
                <p className="text-lg font-bold text-[#E5C784] tabular-nums">
                  {t('৯৯%', '99%')}
                </p>
                <p className="text-[11px] text-[#C7DFD4] mt-0.5">
                  {t('সফলতার হার', 'Success')}
                </p>
              </div>
              <div className="bg-white/[0.05] border border-[#E5C784]/20 rounded-xl py-3 px-2">
                <p className="text-base font-bold text-[#E5C784] tabular-nums">
                  {t('৳১০০ / ৳৫০০', '৳100 / ৳500')}
                </p>
                <p className="text-[11px] text-[#C7DFD4] mt-0.5">
                  {t('ঘণ্টা / ফিক্সড', 'Hourly / Fixed')}
                </p>
              </div>
              <div className="bg-white/[0.05] border border-[#E5C784]/20 rounded-xl py-3 px-2">
                <p className="text-lg font-bold text-[#E5C784] tabular-nums">
                  {t('০%', '0%')}
                </p>
                <p className="text-[11px] text-[#C7DFD4] mt-0.5">
                  {t('বিওয়াইও ফি', 'BYO Fee')}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT FULL-WIDE BESPOKE FORM SANCTUARY */}
        <main className="lg:col-span-7 xl:col-span-7 bg-[#FFFDF9] dark:bg-[#0B1B15] px-6 py-10 sm:px-10 sm:py-12 lg:px-14 xl:px-20 flex flex-col justify-center">
          <div className="w-full max-w-3xl mx-auto">
            {/* Top Mode Switcher + Royal Tag */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
              <div className="inline-flex items-center p-1 bg-[#F2EFE4] dark:bg-[#122920] border border-[#DFD8C4] dark:border-[#C69C4B]/30 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setResetSent(false);
                    onNavigate('login');
                  }}
                  className={`px-5 py-2 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#004432] text-white shadow-sm ring-1 ring-[#C69C4B]/50'
                      : 'text-[#2D3631] dark:text-[#C5DAD0] hover:text-[#0A0C0B] dark:hover:text-white'
                  }`}
                >
                  {t('লগ ইন', 'Log In')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg('');
                    setResetSent(false);
                    onNavigate('signup');
                  }}
                  className={`px-5 py-2 text-xs font-bold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[#D92338] text-white shadow-sm ring-1 ring-[#C69C4B]/50'
                      : 'text-[#2D3631] dark:text-[#C5DAD0] hover:text-[#0A0C0B] dark:hover:text-white'
                  }`}
                >
                  {t('সাইন আপ', 'Sign Up')}
                </button>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A602B] dark:text-[#E5C784]">
                <Lock className="w-3.5 h-3.5 text-[#C69C4B] dark:text-[#E5C784]" />
                {t('সুরক্ষিত প্রবেশ', 'Encrypted Access')}
              </span>
            </div>

            {/* High-Contrast Main Heading & Subtitle */}
            <div className="mb-6">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] dark:text-white tracking-tight">
                {mode === 'signup'
                  ? t('নতুন অ্যাকাউন্ট রেজিস্ট্রেশন করুন', 'Create Your Royal Account')
                  : t('আপনার অ্যাকাউন্টে লগ ইন করুন', 'Sign In to Your Account')}
              </h2>
              <p className="text-sm sm:text-base text-[#3F4843] dark:text-[#BFD5C9] mt-1.5 leading-relaxed">
                {mode === 'signup'
                  ? t(
                      'আপনার অ্যাকাউন্টের ধরন বেছে নিন এবং নিচের তথ্য দিয়ে রেজিস্ট্রেশন সম্পন্ন করুন।',
                      'Select your workspace role and complete your credentials below.'
                    )
                  : t(
                      'আপনার ইমেইল ও পাসওয়ার্ড দিন অথবা গুগল অ্যাকাউন্ট দিয়ে সরাসরি প্রবেশ করুন।',
                      'Enter your email and password or continue seamlessly with Google.'
                    )}
              </p>
            </div>

            {/* Luxury Google Sign-In Button */}
            <button
              type="button"
              onClick={() => void handleGoogle()}
              className="w-full py-3.5 px-4 text-sm font-semibold text-[#0A0C0B] dark:text-white bg-[#FFFFFF] dark:bg-[#122920] hover:bg-[#FAF7EE] dark:hover:bg-[#17362A] border border-[#D8D1BD] dark:border-[#C69C4B]/35 hover:border-[#C69C4B] dark:hover:border-[#E5C784] rounded-xl shadow-[0_2px_10px_rgba(0,42,30,0.06)] transition-all flex items-center justify-center gap-3 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              {t('গুগল অ্যাকাউন্ট দিয়ে চালিয়ে যান', 'Continue with Google')}
            </button>

            {/* Ornamental Royal Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E3DCC9] dark:border-[#C69C4B]/25" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-[#FFFDF9] dark:bg-[#0B1B15] px-4 text-[#5A5445] dark:text-[#B5CEC2] font-medium">
                  {t('অথবা ইমেইল দিয়ে চালিয়ে যান', 'or continue with email')}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#FDF0F1] dark:bg-[#3A1218] border border-[#D92338]/35 dark:border-[#F26D7D]/45 flex items-start gap-2.5 text-sm text-[#9B1626] dark:text-[#FFD6DC]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D92338] dark:text-[#FF7A8A]" />
                <span>{errorMsg}</span>
              </div>
            )}

            {resetSent && (
              <div className="mb-5 p-3.5 rounded-xl bg-[#E8F4EF] dark:bg-[#0D3225] border border-[#006A4E]/35 dark:border-[#6BE7B0]/35 flex items-start gap-2.5 text-sm text-[#004432] dark:text-[#C9F5E1]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {t(
                    'পাসওয়ার্ড রিসেট ইমেইল পাঠানো হয়েছে। অনুগ্রহ করে আপনার ইনবক্স চেক করুন।',
                    'Password reset email sent. Check your inbox for further instructions.'
                  )}
                </span>
              </div>
            )}

            {mode === 'signup' && !platformSettings.allowNewSignups && (
              <div className="mb-5 p-4 rounded-xl bg-[#FDF0F1] dark:bg-[#3A1218] border border-[#D92338]/35 dark:border-[#F26D7D]/45 flex items-start gap-2.5 text-sm text-[#9B1626] dark:text-[#FFD6DC]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D92338] dark:text-[#FF7A8A]" />
                <span>
                  {t(
                    'অ্যাডমিন সাময়িকভাবে নতুন অ্যাকাউন্ট রেজিস্ট্রেশন বন্ধ রেখেছেন। পুরোনো ব্যবহারকারীরা লগ ইন করতে পারবেন।',
                    'New account registrations are currently paused by the platform administrator. Existing members can still log in.'
                  )}
                </span>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              {mode === 'signup' && (
                <>
                  {/* Royal Role Selection Cards — High Contrast in Both Selected & Unselected States */}
                  <div>
                    <label className="block text-sm font-bold text-[#0A0C0B] dark:text-white mb-2.5">
                      {t('আপনি কীভাবে যোগ দিতে চান?', 'Choose your account type')}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <button
                        type="button"
                        onClick={() => setRole('client')}
                        className={`relative text-left p-4 sm:p-5 rounded-xl border-2 transition-all cursor-pointer ${
                          role === 'client'
                            ? 'border-[#004432] bg-[#E8F5EF] dark:border-[#E5C784] dark:bg-[#004432] shadow-[0_8px_24px_-10px_rgba(0,68,50,0.32)]'
                            : 'border-[#DDD6C3] bg-[#FFFFFF] hover:border-[#C69C4B] hover:bg-[#FCFBF7] dark:border-[#C69C4B]/30 dark:bg-[#11261E] dark:hover:bg-[#17352A] dark:hover:border-[#E5C784]/65'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                              role === 'client'
                                ? 'bg-[#004432] text-[#E5C784] dark:bg-[#E5C784] dark:text-[#002D21]'
                                : 'bg-[#F3EFE3] text-[#003D2D] dark:bg-[#19382C] dark:text-[#E5C784]'
                            }`}
                          >
                            <Briefcase className="w-4 h-4" />
                          </span>
                          {role === 'client' && (
                            <CheckCircle2 className="w-5 h-5 text-[#006A4E] dark:text-[#E5C784]" />
                          )}
                        </div>
                        <p
                          className={`font-display text-sm sm:text-base font-bold ${
                            role === 'client'
                              ? 'text-[#0A0C0B] dark:text-white'
                              : 'text-[#0A0C0B] dark:text-white'
                          }`}
                        >
                          {t('ক্লায়েন্ট অ্যাকাউন্ট', 'Hiring Client')}
                        </p>
                        <p
                          className={`text-xs mt-1 leading-relaxed ${
                            role === 'client'
                              ? 'text-[#283630] dark:text-[#E3F1EA]'
                              : 'text-[#3F4843] dark:text-[#BED4C8]'
                          }`}
                        >
                          {t(
                            'কাজ পোস্ট করুন, দক্ষ ট্যালেন্ট নিয়োগ ও প্রজেক্ট পরিচালনা করুন',
                            'Post briefs, hire specialists, and manage contracts'
                          )}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRole('freelancer')}
                        className={`relative text-left p-4 sm:p-5 rounded-xl border-2 transition-all cursor-pointer ${
                          role === 'freelancer'
                            ? 'border-[#004432] bg-[#E8F5EF] dark:border-[#E5C784] dark:bg-[#004432] shadow-[0_8px_24px_-10px_rgba(0,68,50,0.32)]'
                            : 'border-[#DDD6C3] bg-[#FFFFFF] hover:border-[#C69C4B] hover:bg-[#FCFBF7] dark:border-[#C69C4B]/30 dark:bg-[#11261E] dark:hover:bg-[#17352A] dark:hover:border-[#E5C784]/65'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                              role === 'freelancer'
                                ? 'bg-[#004432] text-[#E5C784] dark:bg-[#E5C784] dark:text-[#002D21]'
                                : 'bg-[#F3EFE3] text-[#003D2D] dark:bg-[#19382C] dark:text-[#E5C784]'
                            }`}
                          >
                            <Award className="w-4 h-4" />
                          </span>
                          {role === 'freelancer' && (
                            <CheckCircle2 className="w-5 h-5 text-[#006A4E] dark:text-[#E5C784]" />
                          )}
                        </div>
                        <p
                          className={`font-display text-sm sm:text-base font-bold ${
                            role === 'freelancer'
                              ? 'text-[#0A0C0B] dark:text-white'
                              : 'text-[#0A0C0B] dark:text-white'
                          }`}
                        >
                          {t('ফ্রিল্যান্সার অ্যাকাউন্ট', 'Independent Talent')}
                        </p>
                        <p
                          className={`text-xs mt-1 leading-relaxed ${
                            role === 'freelancer'
                              ? 'text-[#283630] dark:text-[#E3F1EA]'
                              : 'text-[#3F4843] dark:text-[#BED4C8]'
                          }`}
                        >
                          {t(
                            'প্রোফাইল তৈরি করুন, কাজে প্রপোজাল দিন এবং আয় করুন',
                            'Create your profile, submit proposals, and earn in BDT'
                          )}
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Wide 2-Column Identity Row on Desktop */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#0A0C0B] dark:text-white mb-1.5">
                        {t('সম্পূর্ণ নাম', 'Full name')}
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#6B6454] dark:text-[#9BB8AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          placeholder={t('যেমন: নাদিয়া রহমান', 'e.g., Nadia Rahman')}
                          className="w-full pl-10 pr-4 py-3 text-sm text-[#0A0C0B] dark:text-white bg-[#FFFFFF] dark:bg-[#0F241C] border border-[#D8D1BD] dark:border-[#C69C4B]/35 rounded-xl placeholder:text-[#7C7567] dark:placeholder:text-[#7EA192] focus:outline-none focus:border-[#004432] dark:focus:border-[#E5C784] focus:ring-2 focus:ring-[#C69C4B]/25 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-[#0A0C0B] dark:text-white mb-1.5">
                        {t('ইমেইল ঠিকানা', 'Email address')}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-[#6B6454] dark:text-[#9BB8AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={t('আপনার ইমেইল লিখুন (যেমন: name@email.com)', 'you@company.com')}
                          className="w-full pl-10 pr-4 py-3 text-sm text-[#0A0C0B] dark:text-white bg-[#FFFFFF] dark:bg-[#0F241C] border border-[#D8D1BD] dark:border-[#C69C4B]/35 rounded-xl placeholder:text-[#7C7567] dark:placeholder:text-[#7EA192] focus:outline-none focus:border-[#004432] dark:focus:border-[#E5C784] focus:ring-2 focus:ring-[#C69C4B]/25 transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {mode === 'login' && (
                <div>
                  <label className="block text-sm font-bold text-[#0A0C0B] dark:text-white mb-1.5">
                    {t('ইমেইল ঠিকানা', 'Email address')}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B6454] dark:text-[#9BB8AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t('আপনার ইমেইল লিখুন (যেমন: name@email.com)', 'you@company.com')}
                      className="w-full pl-10 pr-4 py-3 text-sm text-[#0A0C0B] dark:text-white bg-[#FFFFFF] dark:bg-[#0F241C] border border-[#D8D1BD] dark:border-[#C69C4B]/35 rounded-xl placeholder:text-[#7C7567] dark:placeholder:text-[#7EA192] focus:outline-none focus:border-[#004432] dark:focus:border-[#E5C784] focus:ring-2 focus:ring-[#C69C4B]/25 transition-all"
                    />
                  </div>
                </div>
              )}

              <div className={mode === 'signup' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : ''}>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-bold text-[#0A0C0B] dark:text-white">
                      {t('পাসওয়ার্ড', 'Password')}
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => void handleResetPassword()}
                        className="text-xs font-semibold text-[#D92338] dark:text-[#FF7A8A] hover:underline cursor-pointer"
                      >
                        {t('পাসওয়ার্ড ভুলে গেছেন?', 'Forgot password?')}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#6B6454] dark:text-[#9BB8AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'signup' ? 8 : 1}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        mode === 'signup'
                          ? t('কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন', 'At least 8 characters')
                          : t('আপনার পাসওয়ার্ড দিন', 'Enter your password')
                      }
                      className="w-full pl-10 pr-11 py-3 text-sm text-[#0A0C0B] dark:text-white bg-[#FFFFFF] dark:bg-[#0F241C] border border-[#D8D1BD] dark:border-[#C69C4B]/35 rounded-xl placeholder:text-[#7C7567] dark:placeholder:text-[#7EA192] focus:outline-none focus:border-[#004432] dark:focus:border-[#E5C784] focus:ring-2 focus:ring-[#C69C4B]/25 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B6454] dark:text-[#9BB8AA] hover:text-[#0A0C0B] dark:hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'signup' && (
                  <div>
                    <label className="block text-sm font-bold text-[#0A0C0B] dark:text-white mb-1.5">
                      {t('পাসওয়ার্ড নিশ্চিত করুন', 'Confirm password')}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#6B6454] dark:text-[#9BB8AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={t('পুনরায় পাসওয়ার্ড দিন', 'Re-enter your password')}
                        className="w-full pl-10 pr-4 py-3 text-sm text-[#0A0C0B] dark:text-white bg-[#FFFFFF] dark:bg-[#0F241C] border border-[#D8D1BD] dark:border-[#C69C4B]/35 rounded-xl placeholder:text-[#7C7567] dark:placeholder:text-[#7EA192] focus:outline-none focus:border-[#004432] dark:focus:border-[#E5C784] focus:ring-2 focus:ring-[#C69C4B]/25 transition-all"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Signature Royal Submit Button */}
              <button
                type="submit"
                disabled={submitting || (mode === 'signup' && !platformSettings.allowNewSignups)}
                className={`w-full mt-2 inline-flex items-center justify-center gap-2 py-3.5 px-6 text-sm font-bold text-white disabled:opacity-50 rounded-xl border border-[#E5C784]/40 shadow-[0_12px_28px_-10px_rgba(0,68,50,0.45)] transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-gradient-to-r from-[#B81B2E] via-[#D92338] to-[#B81B2E] hover:brightness-105'
                    : 'bg-gradient-to-r from-[#003B2B] via-[#005940] to-[#003B2B] hover:brightness-105'
                }`}
              >
                {submitting
                  ? mode === 'signup'
                    ? t('অ্যাকাউন্ট তৈরি হচ্ছে...', 'Creating account...')
                    : t('লগ ইন হচ্ছে...', 'Logging in...')
                  : mode === 'signup'
                    ? t('অ্যাকাউন্ট তৈরি করুন', 'Create Account')
                    : t('লগ ইন করুন', 'Log In')}
                <ArrowRight className="w-4 h-4 text-[#E5C784]" />
              </button>
            </form>

            <div className="mt-7 pt-5 border-t border-[#EAE4D4] dark:border-[#C69C4B]/20 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#3F4843] dark:text-[#B5CEC2]">
              <p>
                {mode === 'signup' ? (
                  <>
                    {t('আগে থেকেই অ্যাকাউন্ট আছে?', 'Already have an account?')}{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className="font-bold text-[#004432] dark:text-[#6BE7B0] hover:underline cursor-pointer"
                    >
                      {t('লগ ইন করুন', 'Log In')}
                    </button>
                  </>
                ) : (
                  <>
                    {t('ডাউনওয়ার্কসআপ-এ নতুন?', 'New to DownWorksUp?')}{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('signup')}
                      className="font-bold text-[#D92338] dark:text-[#FF7A8A] hover:underline cursor-pointer"
                    >
                      {t('ফ্রি সাইন আপ করুন', 'Sign Up Free')}
                    </button>
                  </>
                )}
              </p>
              <span className="text-[11px] text-[#6B6454] dark:text-[#9AB5A8]">
                {t('১০০% নিরাপদ ও যাচাইকৃত সিস্টেম', '100% Secure Authentication')}
              </span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
