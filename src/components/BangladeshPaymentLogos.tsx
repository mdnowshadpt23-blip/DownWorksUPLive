import { Banknote, Landmark } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export interface PaymentLogoItem {
  id: 'bkash' | 'nagad' | 'rocket' | 'upay';
  providerId: string;
  nameBn: string;
  nameEn: string;
  src: string;
  cardSrc: string;
}

export const BD_PAYMENT_LOGOS: PaymentLogoItem[] = [
  {
    id: 'bkash',
    providerId: 'bKash',
    nameBn: 'বিকাশ',
    nameEn: 'bKash',
    src: '/assets/payments/bkash.png',
    cardSrc: '/assets/payments/bkash-card.png',
  },
  {
    id: 'nagad',
    providerId: 'Nagad',
    nameBn: 'নগদ',
    nameEn: 'Nagad',
    src: '/assets/payments/nagad.png',
    cardSrc: '/assets/payments/nagad-card.png',
  },
  {
    id: 'rocket',
    providerId: 'Rocket',
    nameBn: 'রকেট',
    nameEn: 'Rocket',
    src: '/assets/payments/rocket.png',
    cardSrc: '/assets/payments/rocket-card.png',
  },
  {
    id: 'upay',
    providerId: 'Upay',
    nameBn: 'উপায়',
    nameEn: 'Upay',
    src: '/assets/payments/upay.png',
    cardSrc: '/assets/payments/upay.png',
  },
];

export function getPaymentLogoForBrand(brand: string): string | null {
  const b = (brand || '').toLowerCase();
  if (b.includes('bkash') || b.includes('বিকাশ')) return '/assets/payments/bkash-card.png';
  if (b.includes('nagad') || b.includes('নগদ')) return '/assets/payments/nagad-card.png';
  if (b.includes('rocket') || b.includes('রকেট')) return '/assets/payments/rocket-card.png';
  if (b.includes('upay') || b.includes('উপায়')) return '/assets/payments/upay.png';
  return null;
}

export type QuickPaymentSelection =
  | { kind: 'mfs'; providerId: string }
  | { kind: 'bank' }
  | { kind: 'cash_pickup' };

interface BangladeshPaymentLogosStripProps {
  variant?: 'home' | 'billing';
  onSelectPayment?: (selection: QuickPaymentSelection) => void;
  onViewAllClick?: () => void;
}

export function BangladeshPaymentLogosStrip({
  variant = 'home',
  onSelectPayment,
  onViewAllClick,
}: BangladeshPaymentLogosStripProps) {
  const { t } = useLanguage();

  if (variant === 'billing') {
    return (
      <div className="pt-3 border-t border-[#E6DFCE]">
        <p className="text-xs text-[#4A524D] mb-2.5 text-center lg:text-left">
          {t(
            'সরাসরি সেট আপ করতে নিচের যেকোনো পেমেন্ট মাধ্যমে ক্লিক করুন:',
            'Click any payment method below for instant setup:'
          )}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {BD_PAYMENT_LOGOS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPayment?.({ kind: 'mfs', providerId: item.providerId })}
              title={t(item.nameBn, item.nameEn)}
              className="group bg-white border border-[#E3DCC9] hover:border-[#006A4E] rounded-md p-2 h-16 flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-md transition-all cursor-pointer"
            >
              <img
                src={item.src}
                alt={t(item.nameBn, item.nameEn)}
                className="max-h-11 max-w-full object-contain group-hover:scale-105 transition-transform"
              />
            </button>
          ))}

          <button
            type="button"
            onClick={() => onSelectPayment?.({ kind: 'bank' })}
            className="group bg-white border border-[#E3DCC9] hover:border-[#006A4E] rounded-md px-2.5 py-2 h-16 flex flex-col items-center justify-center gap-1 text-[#004432] shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-md transition-all cursor-pointer"
          >
            <Landmark className="w-5 h-5 text-[#006A4E] group-hover:scale-105 transition-transform" />
            <span className="text-xs text-[#0A0C0B] whitespace-nowrap">
              {t('ব্যাংক একাউন্ট', 'Bank Account')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectPayment?.({ kind: 'cash_pickup' })}
            className="group bg-white border border-[#E3DCC9] hover:border-[#006A4E] rounded-md px-2.5 py-2 h-16 flex flex-col items-center justify-center gap-1 text-[#004432] shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-md transition-all cursor-pointer"
          >
            <Banknote className="w-5 h-5 text-[#C69C4B] group-hover:scale-105 transition-transform" />
            <span className="text-xs text-[#0A0C0B] whitespace-nowrap">
              {t('ক্যাশ পিকআপ', 'Cash Pickup')}
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <section className="bg-white border-t border-[#E3DCC9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col lg:flex-row items-center lg:items-end justify-between text-center lg:text-left gap-4 mb-6">
          <div>
            <p className="text-xs text-[#8A6A28] uppercase tracking-wide mb-1">
              {t('নিরাপদ ও দ্রুত পেমেন্ট মাধ্যম', 'Trusted Payment Options')}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#0A0C0B]">
              {t(
                'বিকাশ, নগদ, রকেট, উপায়, ব্যাংক একাউন্ট ও ক্যাশ পিকআপ',
                'bKash, Nagad, Rocket, Upay, Bank Account & Cash Pickup'
              )}
            </h2>
          </div>
          {onViewAllClick && (
            <button
              type="button"
              onClick={onViewAllClick}
              className="text-sm text-[#004432] hover:text-[#D92338] whitespace-nowrap cursor-pointer"
            >
              {t('পেমেন্ট মাধ্যম সেট আপ করুন →', 'Set up payment methods →')}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {BD_PAYMENT_LOGOS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={onViewAllClick}
              title={t(item.nameBn, item.nameEn)}
              className="group bg-white border border-[#E5DEC9] hover:border-[#C69C4B] rounded-lg px-3 py-2.5 h-20 flex items-center justify-center shadow-[0_2px_8px_-4px_rgba(12,28,22,0.08)] hover:shadow-[0_10px_22px_-12px_rgba(0,45,33,0.22)] transition-all cursor-pointer"
            >
              <img
                src={item.src}
                alt={t(item.nameBn, item.nameEn)}
                className="max-h-12 max-w-full object-contain group-hover:scale-105 transition-transform"
              />
            </button>
          ))}

          <button
            type="button"
            onClick={onViewAllClick}
            className="group bg-white border border-[#E5DEC9] hover:border-[#C69C4B] rounded-lg px-3 py-2.5 h-20 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_8px_-4px_rgba(12,28,22,0.08)] hover:shadow-[0_10px_22px_-12px_rgba(0,45,33,0.22)] transition-all cursor-pointer"
          >
            <Landmark className="w-6 h-6 text-[#006A4E] group-hover:scale-105 transition-transform" />
            <span className="text-sm text-[#0A0C0B] whitespace-nowrap">
              {t('ব্যাংক একাউন্ট', 'Bank Account')}
            </span>
          </button>

          <button
            type="button"
            onClick={onViewAllClick}
            className="group bg-white border border-[#E5DEC9] hover:border-[#C69C4B] rounded-lg px-3 py-2.5 h-20 flex flex-col items-center justify-center gap-1.5 shadow-[0_2px_8px_-4px_rgba(12,28,22,0.08)] hover:shadow-[0_10px_22px_-12px_rgba(0,45,33,0.22)] transition-all cursor-pointer"
          >
            <Banknote className="w-6 h-6 text-[#C69C4B] group-hover:scale-105 transition-transform" />
            <span className="text-sm text-[#0A0C0B] whitespace-nowrap">
              {t('ক্যাশ পিকআপ', 'Cash Pickup')}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
