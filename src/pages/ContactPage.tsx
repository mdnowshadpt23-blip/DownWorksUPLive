import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMarketplace } from '../context/MarketplaceContext';
import { useSupport } from '../context/SupportContext';
import type { AppRoute } from '../types/marketplace';

interface ContactPageProps {
  onNavigate: (route: AppRoute, param?: string) => void;
}

const CONTACT_DETAILS = {
  supportEmail: 'support@downworksup.bd',
  billingEmail: 'escrow-billing@downworksup.bd',
  enterpriseEmail: 'partnerships@downworksup.bd',
  mobilePrimary: '+880 1711-004829',
  mobileWhatsApp: '+880 1844-920517',
  landline: '+880 2-9842156',
  addressEn: 'Level 9, Emerald Corporate Tower, House 42, Road 11, Gulshan-2, Dhaka 1212, Bangladesh',
  addressBn: 'লেভেল ৯, এমারেল্ড কর্পোরেট টাওয়ার, বাড়ি ৪২, রোড ১১, গুলশান-২, ঢাকা ১২১২, বাংলাদেশ',
};

export function ContactPage({ onNavigate }: ContactPageProps) {
  const { t, formatNumber } = useLanguage();
  const { user, account, activeRole, pushToast } = useMarketplace();
  const { submitSupportTicket, openSupportModal } = useSupport();

  const [fullName, setFullName] = useState(account?.displayName || user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('general');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || message.trim().length < 10) {
      pushToast(
        'error',
        t(
          'অনুগ্রহ করে আপনার নাম, ইমেইল এবং অন্তত ১০ অক্ষরের বার্তা লিখুন।',
          'Please enter your name, email, and a message of at least 10 characters.'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitSupportTicket({
        category: topic === 'kyc' ? 'member_kyc' : topic === 'billing' ? 'billing_escrow' : 'visitor',
        topic:
          topic === 'kyc'
            ? 'member_kyc_bluetick'
            : topic === 'billing'
              ? 'billing_escrow_deposit'
              : 'visitor_general',
        name: fullName,
        contact: phone ? `${email} · ${phone}` : email,
        message,
      });
      setTicketId(created.ticketCode);
      setMessage('');
      pushToast(
        'success',
        t(
          `আপনার বার্তা গ্রহণ করা হয়েছে (টিকিট #${created.ticketCode})। অ্যাডমিন সাপোর্ট টিম শীঘ্রই উত্তর দেবে।`,
          `Your inquiry was received (Ticket #${created.ticketCode}). Our support desk will respond shortly.`
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white dark:bg-[#070E09]">
      {/* Full-Width Dark Forest Green Executive Hero */}
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#09140E] via-[#14532D] to-[#0B2214] text-white border-b border-[#1D4D2F]">
        <div className="absolute inset-0 opacity-25 pointer-events-none bg-[radial-gradient(circle_at_20%_20%,#84CC16_0%,transparent_45%),radial-gradient(circle_at_85%_75%,#EF0000_0%,transparent_40%)]" />
        <div className="relative w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 sm:py-16">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#D2EAD7] hover:text-white mb-6 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('হোমপেজে ফিরে যান', 'Back to Home')}
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#84CC16]/35 text-xs font-semibold text-[#97EA3B]">
                <Headphones className="w-3.5 h-3.5" />
                {t('DownWorksUp ডেডিকেটেড সাপোর্ট ডেস্ক', 'DownWorksUp Dedicated Support Desk')}
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
                {t('DownWorksUp-এর সাথে যোগাযোগ করুন', 'Contact DownWorksUp')}
              </h1>
              <p className="text-sm sm:text-lg text-[#D5E8E0] max-w-2xl leading-relaxed">
                {t(
                  'প্রজেক্ট এসক্রো, বিকাশ/নগদ/ব্যাংক পেমেন্ট, Blue Tick অ্যাকাউন্ট ভেরিফিকেশন অথবা কর্পোরেট হায়ারিং সহায়তার জন্য আমাদের ঢাকা সাপোর্ট টিম সরাসরি পাশে আছে।',
                  'Whether you need help with BDT escrow, bKash/Nagad/Bank payouts, Blue Tick KYC verification, or enterprise hiring, our Dhaka support desk is ready to assist.'
                )}
              </p>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl bg-white/8 backdrop-blur-md border border-white/15 p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#C6E0D5]">
                  <span>{t('গড় উত্তর প্রদানের সময়', 'Average response time')}</span>
                  <span className="font-bold text-[#5CE6A0]">{t('১৫ মিনিটের কম', 'Under 15 mins')}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#C6E0D5]">
                  <span>{t('সাপোর্ট সময়সূচি', 'Support hours')}</span>
                  <span className="font-semibold text-white">
                    {t('শনি–বৃহঃ সকাল ৯টা – রাত ১০টা', 'Sat–Thu · 9 AM – 10 PM BST')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#C6E0D5]">
                  <span>{t('এসক্রো ও KYC হেল্পলাইন', 'Escrow & KYC Desk')}</span>
                  <span className="font-semibold text-[#97EA3B]">{t('৭ দিন চালু', 'Open 7 Days')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => openSupportModal({ mode: 'live_chat', category: 'visitor' })}
                  className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#84CC16] hover:bg-[#97EA3B] text-[#0A0C0B] text-xs sm:text-sm font-extrabold transition-colors cursor-pointer"
                >
                  {t('লাইভ সাপোর্ট চ্যাট ও টোকেন কিউ খুলুন', 'Open Live Support Chat & Token Queue')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Direct Contact Channels Grid */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 -mt-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Mobile & Hotline */}
          <div className="bg-white dark:bg-[#0D211A] border border-[#E2DFD5] dark:border-[#1B3E31] rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-[#E8F4EF] dark:bg-[#133328] text-[#00503A] dark:text-[#5CE6A0] flex items-center justify-center mb-4">
              <Phone className="w-5 h-5" />
            </div>
            <h2 className="font-display text-base font-bold text-[#0A0C0B] dark:text-white">
              {t('মোবাইল ও হটলাইন', 'Mobile & Hotline')}
            </h2>
            <p className="text-xs text-[#55605A] dark:text-[#98B4A7] mt-1">
              {t('সরাসরি কল করুন (বাংলা ও ইংরেজি)', 'Direct phone support (Bangla & English)')}
            </p>
            <div className="mt-4 space-y-1.5">
              <a
                href={`tel:${CONTACT_DETAILS.mobilePrimary.replace(/\s+/g, '')}`}
                className="block text-base font-bold text-[#004432] dark:text-[#5CE6A0] hover:underline tabular-nums"
              >
                {CONTACT_DETAILS.mobilePrimary}
              </a>
              <p className="text-xs text-[#4A524D] dark:text-[#A9C2B6] tabular-nums">
                {t('টেলিফোন:', 'Landline:')} {CONTACT_DETAILS.landline}
              </p>
            </div>
          </div>

          {/* Card 2: Official Email Desk */}
          <div className="bg-white dark:bg-[#0D211A] border border-[#E2DFD5] dark:border-[#1B3E31] rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-[#E8F5FE] dark:bg-[#0D2A42] text-[#0369A1] dark:text-[#7DD3FC] flex items-center justify-center mb-4">
              <Mail className="w-5 h-5" />
            </div>
            <h2 className="font-display text-base font-bold text-[#0A0C0B] dark:text-white">
              {t('ইমেইল সাপোর্ট', 'Email Support')}
            </h2>
            <p className="text-xs text-[#55605A] dark:text-[#98B4A7] mt-1">
              {t('সাপোর্ট, বিলিং ও পার্টনারশিপ', 'Support, billing & enterprise inquiries')}
            </p>
            <div className="mt-4 space-y-1.5">
              <a
                href={`mailto:${CONTACT_DETAILS.supportEmail}`}
                className="block text-sm font-bold text-[#0369A1] dark:text-[#7DD3FC] hover:underline break-all"
              >
                {CONTACT_DETAILS.supportEmail}
              </a>
              <p className="text-xs text-[#4A524D] dark:text-[#A9C2B6] break-all">
                {CONTACT_DETAILS.billingEmail}
              </p>
            </div>
          </div>

          {/* Card 3: WhatsApp & Priority Chat */}
          <div className="bg-white dark:bg-[#0D211A] border border-[#E2DFD5] dark:border-[#1B3E31] rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-4">
              <MessageCircle className="w-5 h-5" />
            </div>
            <h2 className="font-display text-base font-bold text-[#0A0C0B] dark:text-white">
              {t('হোয়াটসঅ্যাপ সাপোর্ট', 'WhatsApp Priority Desk')}
            </h2>
            <p className="text-xs text-[#55605A] dark:text-[#98B4A7] mt-1">
              {t('দ্রুত ভেরিফিকেশন ও পেমেন্ট সহায়তা', 'Fast KYC & payout assistance')}
            </p>
            <div className="mt-4 space-y-1.5">
              <p className="text-base font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {CONTACT_DETAILS.mobileWhatsApp}
              </p>
              <p className="text-xs text-[#4A524D] dark:text-[#A9C2B6]">
                {t('প্রতিদিন সকাল ৯টা – রাত ১১টা', 'Daily · 9:00 AM – 11:00 PM BST')}
              </p>
            </div>
          </div>

          {/* Card 4: Dhaka Headquarters */}
          <div className="bg-white dark:bg-[#0D211A] border border-[#E2DFD5] dark:border-[#1B3E31] rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-11 h-11 rounded-xl bg-[#FAF4E4] dark:bg-[#231E12] text-[#8A671F] dark:text-[#E5C784] flex items-center justify-center mb-4">
              <MapPin className="w-5 h-5" />
            </div>
            <h2 className="font-display text-base font-bold text-[#0A0C0B] dark:text-white">
              {t('ঢাকা প্রধান কার্যালয়', 'Dhaka Headquarters')}
            </h2>
            <p className="text-xs text-[#55605A] dark:text-[#98B4A7] mt-1">
              {t('কর্পোরেট ও কমপ্লায়েন্স অফিস', 'Corporate & Compliance Office')}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#262B28] dark:text-[#D5E6DE]">
              {t(CONTACT_DETAILS.addressBn, CONTACT_DETAILS.addressEn)}
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width Interactive Message Studio + SLA Panel */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Full-Width Inquiry Form */}
          <div className="lg:col-span-8 bg-white dark:bg-[#0D211A] border border-[#E2DFD5] dark:border-[#1B3E31] rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#ECE9DF] dark:border-[#19382C]">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A0C0B] dark:text-white">
                  {t('আমাদের সরাসরি বার্তা পাঠান', 'Send us a direct message')}
                </h2>
                <p className="text-sm text-[#55605A] dark:text-[#98B4A7] mt-1">
                  {t(
                    'নিচের ফর্মটি পূরণ করুন — আপনার ইমেইলে তাৎক্ষণিক সাপোর্ট টিকিট নম্বর পাঠানো হবে।',
                    'Fill out the form below — an instant support ticket number will be issued.'
                  )}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F4EF] dark:bg-[#133328] text-xs font-semibold text-[#00503A] dark:text-[#5CE6A0]">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t('এনক্রিপ্টেড সাপোর্ট', 'Encrypted Support')}
              </span>
            </div>

            {ticketId ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[#E8F4EF] dark:bg-[#133328] text-[#006A4E] dark:text-[#5CE6A0] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="font-display text-2xl font-bold text-[#0A0C0B] dark:text-white">
                  {t('আপনার বার্তা সফলভাবে পাঠানো হয়েছে!', 'Your message has been received!')}
                </h3>
                <p className="text-sm text-[#4A524D] dark:text-[#A9C2B6] max-w-lg mx-auto">
                  {t(
                    `আপনার সাপোর্ট টিকিট নম্বর ${ticketId}। আমাদের প্রতিনিধি ${CONTACT_DETAILS.supportEmail} অথবা ${CONTACT_DETAILS.mobilePrimary} থেকে খুব দ্রুত যোগাযোগ করবেন।`,
                    `Your reference ticket ID is ${ticketId}. A DownWorksUp specialist will reply via ${CONTACT_DETAILS.supportEmail} or ${CONTACT_DETAILS.mobilePrimary}.`
                  )}
                </p>
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setTicketId(null);
                      setMessage('');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-[#004432] hover:bg-[#003326] text-white text-sm font-semibold cursor-pointer transition-colors"
                  >
                    {t('আরেকটি বার্তা পাঠান', 'Send another message')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    className="px-5 py-2.5 rounded-xl border border-[#D4DDD8] dark:border-[#214838] text-[#141816] dark:text-white text-sm font-semibold hover:bg-[#F5F7F6] dark:hover:bg-[#132920] cursor-pointer transition-colors"
                  >
                    {t('হোমপেজে ফিরুন', 'Return Home')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#262B28] dark:text-[#CFE3DA] mb-1.5">
                      {t('আপনার পূর্ণ নাম', 'Full Name')} *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t('যেমন: তানভীর আহমেদ', 'e.g. Tanvir Ahmed')}
                      className="w-full px-4 py-2.5 rounded-xl border border-[#D4DDD8] dark:border-[#214838] bg-[#FCFBF7] dark:bg-[#0A1A14] text-sm text-[#0A0C0B] dark:text-white focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262B28] dark:text-[#CFE3DA] mb-1.5">
                      {t('ইমেইল ঠিকানা', 'Email Address')} *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#D4DDD8] dark:border-[#214838] bg-[#FCFBF7] dark:bg-[#0A1A14] text-sm text-[#0A0C0B] dark:text-white focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-[#262B28] dark:text-[#CFE3DA] mb-1.5">
                      {t('মোবাইল নম্বর (ঐচ্ছিক)', 'Mobile Number (Optional)')}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+880 17XX-XXXXXX"
                      className="w-full px-4 py-2.5 rounded-xl border border-[#D4DDD8] dark:border-[#214838] bg-[#FCFBF7] dark:bg-[#0A1A14] text-sm text-[#0A0C0B] dark:text-white focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#262B28] dark:text-[#CFE3DA] mb-1.5">
                      {t('বিষয় নির্বাচন করুন', 'Inquiry Topic')}
                    </label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-[#D4DDD8] dark:border-[#214838] bg-[#FCFBF7] dark:bg-[#0A1A14] text-sm text-[#0A0C0B] dark:text-white focus:outline-none focus:border-[#006A4E]"
                    >
                      <option value="general">
                        {t('সাধারণ সহায়তা (General Support)', 'General Support')}
                      </option>
                      <option value="kyc">
                        {t('Blue Tick ও KYC ভেরিফিকেশন', 'Blue Tick & KYC Identity Verification')}
                      </option>
                      <option value="billing">
                        {t('বিকাশ/নগদ/ব্যাংক পেমেন্ট ও এসক্রো', 'bKash / Nagad / Bank & Escrow')}
                      </option>
                      <option value="enterprise">
                        {t('কর্পোরেট হায়ারিং ও পার্টনারশিপ', 'Enterprise Hiring & Partnerships')}
                      </option>
                      <option value="dispute">
                        {t('প্রজেক্ট বিরোধ নিষ্পত্তি', 'Project Dispute Resolution')}
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#262B28] dark:text-[#CFE3DA] mb-1.5">
                    {t('বিস্তারিত বার্তা', 'Message Details')} *
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t(
                      'আপনার প্রশ্ন, প্রজেক্ট আইডি বা ভেরিফিকেশন সংক্রান্ত বিস্তারিত এখানে লিখুন...',
                      'Describe your question, contract reference, or verification inquiry in detail...'
                    )}
                    className="w-full px-4 py-3 rounded-xl border border-[#D4DDD8] dark:border-[#214838] bg-[#FCFBF7] dark:bg-[#0A1A14] text-sm text-[#0A0C0B] dark:text-white focus:outline-none focus:border-[#006A4E] resize-y"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <p className="text-xs text-[#55605A] dark:text-[#98B4A7]">
                    {t(
                      'সাপোর্ট টিম সাধারণত ১৫–৩০ মিনিটের মধ্যে ইমেইল বা ফোনে উত্তর দেয়।',
                      'Support typically responds within 15–30 minutes during business hours.'
                    )}
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#004432] hover:bg-[#003225] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    {submitting
                      ? t('পাঠানো হচ্ছে...', 'Sending...')
                      : t('বার্তা পাঠান', 'Submit Inquiry')}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right 4 Columns: Department Directory & Quick Links */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white dark:bg-[#0D211A] border border-[#E2DFD5] dark:border-[#1B3E31] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-[#00503A] dark:text-[#5CE6A0]" />
                <h3 className="font-display text-base font-bold text-[#0A0C0B] dark:text-white">
                  {t('বিভাগীয় ইমেইল ডিরেক্টরি', 'Department Email Directory')}
                </h3>
              </div>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F8F6EF] dark:bg-[#10281F]">
                  <p className="font-semibold text-[#0A0C0B] dark:text-white">
                    {t('কাস্টমার ও অ্যাকাউন্ট সাপোর্ট', 'Customer & Account Support')}
                  </p>
                  <p className="text-[#00503A] dark:text-[#5CE6A0] font-semibold mt-0.5">
                    {CONTACT_DETAILS.supportEmail}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#F8F6EF] dark:bg-[#10281F]">
                  <p className="font-semibold text-[#0A0C0B] dark:text-white">
                    {t('এসক্রো, বিলিং ও পেআউট', 'Escrow, Billing & Payouts')}
                  </p>
                  <p className="text-[#00503A] dark:text-[#5CE6A0] font-semibold mt-0.5">
                    {CONTACT_DETAILS.billingEmail}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#F8F6EF] dark:bg-[#10281F]">
                  <p className="font-semibold text-[#0A0C0B] dark:text-white">
                    {t('এন্টারপ্রাইজ ও পার্টনারশিপ', 'Enterprise & Partnerships')}
                  </p>
                  <p className="text-[#00503A] dark:text-[#5CE6A0] font-semibold mt-0.5">
                    {CONTACT_DETAILS.enterpriseEmail}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-[#003225] to-[#001F17] text-white rounded-2xl p-6 space-y-4 border border-[#0E4A39]">
              <div className="flex items-center gap-2 text-[#E5C784] text-xs font-semibold">
                <Sparkles className="w-4 h-4" />
                {t('Blue Tick ভেরিফিকেশন সহায়তা', 'Blue Tick Verification Help')}
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                {t('আপনার প্রোফাইল ভেরিফাই করতে চান?', 'Need to verify your profile?')}
              </h3>
              <p className="text-xs text-[#CFE7DD] leading-relaxed">
                {t(
                  'ফেস ডিটেকশন, স্মার্ট এনআইডি এবং ঠিকানা যাচাই করে আপনার ড্যাশবোর্ড থেকেই Blue Tick ব্যাজ আবেদন করুন।',
                  'Complete biometric Face Detection, Smart NID verification, and Address proof directly from your dashboard to earn the Blue Tick.'
                )}
              </p>
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    user
                      ? activeRole === 'freelancer'
                        ? 'freelancer-dashboard'
                        : 'client-dashboard'
                      : 'login'
                  )
                }
                className="w-full py-2.5 px-4 rounded-xl bg-[#1D9BF0] hover:bg-[#1684D1] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {t('ভেরিফিকেশন সেন্টারে যান', 'Open Verification Center')}
              </button>
              <div className="flex items-center gap-2 text-[11px] text-[#A8D2C0] pt-1">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {t(
                    `গড় KYC অনুমোদন সময়: ${formatNumber(2)}–${formatNumber(6)} ঘণ্টা`,
                    `Avg. KYC review time: ${formatNumber(2)}–${formatNumber(6)} hours`
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
