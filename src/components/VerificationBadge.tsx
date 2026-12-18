import React from 'react';
import { Clock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import type { PublicVerificationBadge, VerificationStatus } from '../types/marketplace';

interface VerifiedBlueTickProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  title?: string;
  className?: string;
}

/**
 * Crisp 2026–2027 Verified Blue Tick SVG badge (scannable, high-contrast sky/cobalt emblem).
 */
export function VerifiedBlueTick({ size = 'md', title, className = '' }: VerifiedBlueTickProps) {
  const dims =
    size === 'xs'
      ? 'w-3.5 h-3.5'
      : size === 'sm'
        ? 'w-4 h-4'
        : size === 'lg'
          ? 'w-6 h-6'
          : 'w-5 h-5';

  return (
    <span
      title={title}
      aria-label={title}
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${dims} drop-shadow-[0_1px_2px_rgba(29,155,240,0.35)]`}
      >
        <path
          d="M12 2L14.65 4.02L17.95 3.8L18.88 6.96L21.65 8.75L20.72 11.91L22 14.95L19.45 17.07L18.92 20.32L15.65 20.78L13.5 23.25L10.5 21.88L7.5 23.25L5.35 20.78L2.08 20.32L1.55 17.07L-1 14.95L0.28 11.91L-0.65 8.75L2.12 6.96L3.05 3.8L6.35 4.02L9 2L10.5 2.7L12 2Z"
          transform="translate(1.5 0.5) scale(0.88)"
          fill="#1D9BF0"
        />
        <circle cx="12" cy="12" r="9.5" fill="#1D9BF0" />
        <path
          d="M8.4 12.3L10.85 14.75L15.9 9.5"
          stroke="#FFFFFF"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

interface VerificationBadgeProps {
  badge?: PublicVerificationBadge | null;
  status?: VerificationStatus;
  progress?: number;
  variant?: 'icon' | 'compact' | 'pill' | 'detailed';
  showProgress?: boolean;
  className?: string;
}

export function VerificationBadge({
  badge,
  status: statusProp,
  progress: progressProp,
  variant = 'compact',
  showProgress = false,
  className = '',
}: VerificationBadgeProps) {
  const { t, formatNumber } = useLanguage();
  const status: VerificationStatus = statusProp ?? badge?.status ?? 'unverified';
  const progress = Math.max(0, Math.min(100, progressProp ?? badge?.progress ?? 0));

  if (variant === 'icon') {
    if (status === 'verified') {
      return (
        <VerifiedBlueTick
          size="md"
          title={t('ভেরিফাইড অ্যাকাউন্ট (Face + ID + ঠিকানা)', 'Verified Account (Face + ID + Address)')}
          className={className}
        />
      );
    }
    if (status === 'in_review') {
      return (
        <span
          title={t('ভেরিফিকেশন রিভিউতে আছে', 'Verification in review')}
          className={`inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 shrink-0 ${className}`}
        >
          <Clock className="w-3 h-3" />
        </span>
      );
    }
    return null;
  }

  if (status === 'verified') {
    return (
      <span
        title={t('পরিচয়, ফেস ও ঠিকানা যাচাইকৃত', 'Biometric Face, Government ID & Address Verified')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#E8F5FE] dark:bg-[#0D2A42] text-[#0369A1] dark:text-[#7DD3FC] ${className}`}
      >
        <VerifiedBlueTick size="xs" />
        <span>{t('ভেরিফাইড', 'Verified')}</span>
        {showProgress && (
          <span className="text-[11px] font-bold opacity-85 tabular-nums">
            {formatNumber(100)}%
          </span>
        )}
      </span>
    );
  }

  if (status === 'in_review') {
    return (
      <span
        title={t('ভেরিফিকেশন টিম পর্যালোচনা করছে', 'Under compliance team review')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 ${className}`}
      >
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{t('রিভিউতে আছে', 'In Review')}</span>
        {showProgress && (
          <span className="text-[11px] font-bold opacity-85 tabular-nums">
            {formatNumber(progress)}%
          </span>
        )}
      </span>
    );
  }

  if (status === 'rejected') {
    return (
      <span
        title={t('পুনরায় ডকুমেন্ট জমা দিন', 'Action required — please resubmit documents')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 ${className}`}
      >
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
        <span>{t('পুনঃযাচাই প্রয়োজন', 'Needs Resubmission')}</span>
      </span>
    );
  }

  // Unverified
  return (
    <span
      title={t('এখনো ভেরিফাইড নয়', 'Not yet verified')}
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-[#132920] text-slate-600 dark:text-[#98B4A7] ${className}`}
    >
      <ShieldCheck className="w-3.5 h-3.5 shrink-0 opacity-70" />
      <span>{t('আনভেরিফাইড', 'Unverified')}</span>
      {showProgress && progress > 0 && (
        <span className="text-[11px] font-semibold text-[#006A4E] dark:text-[#5CE6A0] tabular-nums">
          {formatNumber(progress)}%
        </span>
      )}
    </span>
  );
}
