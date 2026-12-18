import React, { useState } from 'react';
import {
  Bot,
  Headphones,
  Mail,
  MessageCircle,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSupport } from '../context/SupportContext';
import type { AppRoute } from '../types/marketplace';

interface FloatingSupportWidgetProps {
  onNavigate: (route: AppRoute, id?: string) => void;
}

export const FloatingSupportWidget: React.FC<FloatingSupportWidgetProps> = ({ onNavigate }) => {
  const { t } = useLanguage();
  const { openSupportModal, waitingCount } = useSupport();
  const [open, setOpen] = useState(false);

  const actions = [
    {
      id: 'live_chat',
      label: t('লাইভ সাপোর্ট চ্যাট', 'Live Support Chat'),
      bg: 'bg-gradient-to-r from-[#059669] to-[#10B981] hover:brightness-105 shadow-emerald-500/35',
      icon: MessageCircle,
      onClick: () => {
        setOpen(false);
        openSupportModal({ mode: 'live_chat', category: 'visitor' });
      },
    },
    {
      id: 'ai_help',
      label: t('এখনই সাহায্য নিন', 'Instant AI Help'),
      bg: 'bg-gradient-to-r from-[#E11D74] to-[#F43F5E] hover:brightness-105 shadow-pink-500/35',
      icon: Bot,
      onClick: () => {
        setOpen(false);
        openSupportModal({ mode: 'ai_bot', category: 'visitor' });
      },
    },
    {
      id: 'care_call',
      label: t('কাস্টমার কেয়ার কল', 'Customer Care Call'),
      bg: 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:brightness-105 shadow-blue-500/35',
      icon: Headphones,
      onClick: () => {
        setOpen(false);
        openSupportModal({ mode: 'live_chat', category: 'billing_escrow', topic: 'billing_urgent' });
      },
    },
    {
      id: 'email_form',
      label: t('সাপোর্ট ইমেইল ফরম', 'Support Email Form'),
      bg: 'bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:brightness-105 shadow-orange-500/35',
      icon: Mail,
      onClick: () => {
        setOpen(false);
        openSupportModal({ mode: 'contact_form', category: 'visitor' });
      },
    },
    {
      id: 'kyc_billing',
      label: t('ভেরিফিকেশন ও পেমেন্ট', 'Verification & Escrow'),
      bg: 'bg-gradient-to-r from-[#7C3AED] to-[#9333EA] hover:brightness-105 shadow-purple-500/35',
      icon: ShieldCheck,
      onClick: () => {
        setOpen(false);
        openSupportModal({ mode: 'live_chat', category: 'member_kyc', topic: 'member_kyc_bluetick' });
      },
    },
  ];

  // Keep reference to onNavigate for future deep-link extensibility
  void onNavigate;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-2.5">
      {open && (
        <div className="flex flex-col items-end gap-2.5 mb-1">
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`group inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full text-white text-sm font-bold shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer ${item.bg}`}
              >
                <span className="whitespace-nowrap">{item.label}</span>
                <span className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-white" />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Trigger Pill matching Image 3 */}
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-label={t('সাপোর্ট মেনু খুলুন', 'Toggle Support Menu')}
        className="relative inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-[#DB2777] to-[#E11D48] hover:brightness-105 text-white text-sm font-extrabold shadow-[0_12px_28px_-6px_rgba(225,29,72,0.55)] transition-transform active:scale-95 cursor-pointer"
      >
        {open ? (
          <X className="w-4 h-4 shrink-0" />
        ) : (
          <Headphones className="w-4 h-4 shrink-0" />
        )}
        <span>{t('সাপোর্ট', 'Support')}</span>
        {!open && waitingCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[#84CC16] text-[#0A0C0B] text-[10px] font-black flex items-center justify-center border-2 border-white shadow">
            {waitingCount}
          </span>
        )}
      </button>
    </div>
  );
};
