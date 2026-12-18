import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Check,
  Landmark,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { BILLING_HISTORY_LEDGER } from '../data/catalog';
import { SCHEMA_LIMITS, type AppRoute } from '../types/marketplace';
import {
  BD_PAYMENT_LOGOS,
  BangladeshPaymentLogosStrip,
  getPaymentLogoForBrand,
  type QuickPaymentSelection,
} from '../components/BangladeshPaymentLogos';

interface BillingPageProps {
  onNavigate?: (route: AppRoute, id?: string) => void;
}

const MOBILE_BANKING_PROVIDERS = [
  { id: 'bKash', bn: 'বিকাশ', en: 'bKash' },
  { id: 'Nagad', bn: 'নগদ', en: 'Nagad' },
  { id: 'Rocket', bn: 'রকেট', en: 'Rocket' },
  { id: 'Upay', bn: 'উপায়', en: 'Upay' },
] as const;

const LOCAL_BANKS = [
  'সোনালী ব্যাংক পিএলসি (Sonali Bank)',
  'জনতা ব্যাংক পিএলসি (Janata Bank)',
  'অগ্রণী ব্যাংক পিএলসি (Agrani Bank)',
  'রূপালী ব্যাংক পিএলসি (Rupali Bank)',
  'ডাচ-বাংলা ব্যাংক পিএলসি (DBBL)',
  'ব্র্যাক ব্যাংক পিএলসি (BRAC Bank)',
  'সিটি ব্যাংক পিএলসি (City Bank)',
  'ইসলামী ব্যাংক পিএলসি (Islami Bank)',
  'ইস্টার্ন ব্যাংক পিএলসি (EBL)',
  'পূবালী ব্যাংক পিএলসি (Pubali Bank)',
  'প্রাইম ব্যাংক পিএলসি (Prime Bank)',
  'ইউনাইটেড কমার্শিয়াল ব্যাংক (UCB)',
  'মিউচুয়াল ট্রাস্ট ব্যাংক (MTB)',
  'ব্যাংক এশিয়া পিএলসি (Bank Asia)',
  'সাউথইস্ট ব্যাংক পিএলসি (Southeast Bank)',
  'ঢাকা ব্যাংক পিএলসি (Dhaka Bank)',
  'ট্রাস্ট ব্যাংক পিএলসি (Trust Bank)',
  'যমুনা ব্যাংক পিএলসি (Jamuna Bank)',
  'ন্যাশনাল ব্যাংক পিএলসি (National Bank)',
  'মার্কেন্টাইল ব্যাংক পিএলসি (Mercantile Bank)',
  'স্ট্যান্ডার্ড চার্টার্ড ব্যাংক',
  'এইচএসবিসি ব্যাংক (HSBC)',
  'এবি ব্যাংক পিএলসি (AB Bank)',
  'আইএফআইসি ব্যাংক পিএলসি (IFIC Bank)',
  'আল-আরাফাহ ইসলামী ব্যাংক',
  'সোশ্যাল ইসলামী ব্যাংক (SIBL)',
  'এক্সিম ব্যাংক পিএলসি (EXIM Bank)',
  'ফার্স্ট সিকিউরিটি ইসলামী ব্যাংক',
  'ওয়ান ব্যাংক পিএলসি (ONE Bank)',
  'প্রিমিয়ার ব্যাংক পিএলসি (Premier Bank)',
  'শাহজালাল ইসলামী ব্যাংক',
  'মিডল্যান্ড ব্যাংক পিএলসি',
  'মধুমতি ব্যাংক পিএলসি',
  'এনআরবি ব্যাংক পিএলসি',
  'এনআরবিসি ব্যাংক পিএলসি',
  'মেঘনা ব্যাংক পিএলসি',
  'উত্তরা ব্যাংক পিএলসি',
  'এনসিসি ব্যাংক পিএলসি',
  'স্ট্যান্ডার্ড ব্যাংক পিএলসি',
  'কৃষি ব্যাংক',
  'কমিউনিটি ব্যাংক পিএলসি',
  'অন্যান্য ব্যাংক',
] as const;

const CASH_PICKUP_POINTS = [
  { id: 'Bank Counter Pickup', bn: 'ব্যাংক কাউন্টার ক্যাশ পিকআপ', en: 'Bank Counter Cash Pickup' },
  { id: 'Agent Outlet Pickup', bn: 'এজেন্ট আউটলেট ক্যাশ পিকআপ', en: 'Agent Outlet Cash Pickup' },
  { id: 'Office Desk Pickup', bn: 'নির্ধারিত অফিস ডেস্ক ক্যাশ পিকআপ', en: 'Designated Office Cash Pickup' },
] as const;

type ModalStep = 'picker' | 'form';
type BillingMethodChoice = 'mfs' | 'bank' | 'cash_pickup';

export function BillingPage({ onNavigate }: BillingPageProps) {
  const {
    user,
    account,
    activeRole,
    myFreelancerProfile,
    paymentMethods,
    signInWithGoogle,
    addPaymentMethod,
    setDefaultPaymentMethod,
    deletePaymentMethod,
  } = useMarketplace();
  const { t, formatTaka, translateStatus } = useLanguage();

  const defaultSection = user
    ? activeRole === 'freelancer'
      ? 'payout'
      : 'billing'
    : 'payout';

  const [section, setSection] = useState<'billing' | 'payout' | 'ledger' | 'contact'>(
    defaultSection
  );
  const [showAddModal, setShowAddModal] = useState(false);
  const [modalStep, setModalStep] = useState<ModalStep>('picker');

  // Role isolation guard for tabs
  useEffect(() => {
    if (!user) return;
    if (activeRole === 'freelancer' && section === 'billing') {
      setSection('payout');
    } else if (activeRole === 'client' && section === 'payout') {
      setSection('billing');
    }
  }, [user, activeRole, section]);

  const [methodType, setMethodType] = useState<BillingMethodChoice>('mfs');
  const [mfsProvider, setMfsProvider] = useState<string>('bKash');
  const [mfsAccountKind, setMfsAccountKind] = useState<'Personal' | 'Agent' | 'Merchant'>('Personal');

  const [selectedBank, setSelectedBank] = useState<string>(LOCAL_BANKS[4]);
  const [customBankName, setCustomBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');

  const [pickupChannel, setPickupChannel] = useState<string>(CASH_PICKUP_POINTS[0].id);
  const [pickupDistrict, setPickupDistrict] = useState('');

  const [accountHolderName, setAccountHolderName] = useState('');
  const [accountOrWalletNumber, setAccountOrWalletNumber] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [saving, setSaving] = useState(false);

  const billingMethods = paymentMethods.filter((m) => m.purpose === 'billing');
  const payoutMethods = paymentMethods.filter((m) => m.purpose === 'payout');
  const activeList = section === 'payout' ? payoutMethods : billingMethods;

  const isClientLoggedIn = Boolean(user && activeRole === 'client');
  const isFreelancerLoggedIn = Boolean(user && activeRole === 'freelancer');

  const resetForm = () => {
    setAccountHolderName('');
    setAccountOrWalletNumber('');
    setCustomBankName('');
    setBranchName('');
    setRoutingNumber('');
    setPickupDistrict('');
  };

  const openPickerModal = () => {
    if (!user) {
      void signInWithGoogle();
      return;
    }
    setModalStep('picker');
    setShowAddModal(true);
  };

  const startSetupMethod = (type: BillingMethodChoice, presetMfs?: string) => {
    setMethodType(type);
    if (presetMfs) setMfsProvider(presetMfs);
    setModalStep('form');
  };

  const handleQuickPaymentSelect = (selection: QuickPaymentSelection) => {
    if (!user) {
      void signInWithGoogle();
      return;
    }
    if (selection.kind === 'mfs') {
      startSetupMethod('mfs', selection.providerId);
    } else if (selection.kind === 'bank') {
      startSetupMethod('bank');
    } else {
      startSetupMethod('cash_pickup');
    }
    setShowAddModal(true);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const digitsOnly = accountOrWalletNumber.replace(/\D/g, '');
    const last4 = digitsOnly.slice(-4);
    if (last4.length !== 4) return;

    let resolvedBrand = '';
    let resolvedLabel = '';
    let resolvedMeta = 'BDT';
    let storedMethodType: 'mfs' | 'bank' | 'wire' = 'mfs';

    if (methodType === 'mfs') {
      storedMethodType = 'mfs';
      resolvedBrand = mfsProvider;
      resolvedLabel = accountHolderName.trim()
        ? `${accountHolderName.trim()} (${resolvedBrand} ${mfsAccountKind})`
        : `${resolvedBrand} ${mfsAccountKind}`;
      resolvedMeta = `${mfsAccountKind} · ৳`;
    } else if (methodType === 'bank') {
      storedMethodType = 'bank';
      resolvedBrand =
        selectedBank === 'অন্যান্য ব্যাংক'
          ? customBankName.trim() || 'Bank Account'
          : selectedBank;
      const branchPart = branchName.trim() ? ` · ${branchName.trim()}` : '';
      resolvedLabel = accountHolderName.trim()
        ? `${accountHolderName.trim()}${branchPart}`
        : `${resolvedBrand}${branchPart}`;
      resolvedMeta = routingNumber.trim()
        ? `Routing ${routingNumber.trim().slice(0, 15)}`
        : 'BEFTN / NPSB · ৳';
    } else {
      storedMethodType = 'wire';
      resolvedBrand = 'Cash Pickup';
      const districtPart = pickupDistrict.trim() ? ` · ${pickupDistrict.trim()}` : '';
      resolvedLabel = accountHolderName.trim()
        ? `${accountHolderName.trim()}${districtPart}`
        : `Cash Pickup${districtPart}`;
      resolvedMeta = `${pickupChannel.slice(0, 26)} · ৳`;
    }

    setSaving(true);
    try {
      const ok = await addPaymentMethod({
        methodType: storedMethodType,
        purpose: section === 'billing' ? 'billing' : 'payout',
        label: resolvedLabel,
        brand: resolvedBrand,
        last4,
        expiry: resolvedMeta,
        isDefault,
      });
      if (ok) {
        resetForm();
        setShowAddModal(false);
        setModalStep('picker');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#F8F6EF] min-h-[calc(100vh-4rem)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT SETTINGS SIDEBAR (Matching Reference Image 17 & 18) */}
          <aside className="lg:col-span-3 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-sm font-bold text-[#0A0C0B] px-3">
                {t('বিলিং ও পেমেন্ট', 'Billing & Payments')}
              </h2>
              {!isFreelancerLoggedIn && (
                <button
                  type="button"
                  onClick={() => setSection('billing')}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    section === 'billing'
                      ? 'bg-[#E8F4EF] text-[#006A4E] font-bold'
                      : 'text-[#262B28] hover:bg-white'
                  }`}
                >
                  {t('বিলিং মাধ্যম (বাংলাদেশ)', 'Billing Methods (BD)')}
                </button>
              )}
              {!isClientLoggedIn && (
                <button
                  type="button"
                  onClick={() => setSection('payout')}
                  className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    section === 'payout'
                      ? 'bg-[#E8F4EF] text-[#006A4E] font-bold'
                      : 'text-[#262B28] hover:bg-white'
                  }`}
                >
                  {t('টাকা উত্তোলন (Get Paid)', 'Get Paid (BD Only)')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSection('ledger')}
                className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  section === 'ledger'
                    ? 'bg-[#E8F4EF] text-[#006A4E] font-bold'
                    : 'text-[#262B28] hover:bg-white'
                }`}
              >
                {t('লেনদেনের ইতিহাস (৳)', 'Transaction History (৳)')}
              </button>
            </div>

            <div className="pt-4 border-t border-[#D8DFDA] space-y-1.5">
              <h2 className="font-display text-sm font-bold text-[#0A0C0B] px-3">
                {t('ইউজার সেটিংস', 'User Settings')}
              </h2>
              <button
                type="button"
                onClick={() => setSection('contact')}
                className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  section === 'contact'
                    ? 'bg-[#E8F4EF] text-[#006A4E] font-bold'
                    : 'text-[#262B28] hover:bg-white'
                }`}
              >
                {t('যোগাযোগের তথ্য (Contact Info)', 'Contact Info')}
              </button>
              {isFreelancerLoggedIn && onNavigate && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      myFreelancerProfile
                        ? onNavigate('freelancer-profile', myFreelancerProfile.id)
                        : onNavigate('onboarding')
                    }
                    className="w-full text-left px-3 py-2 rounded-md text-xs font-medium text-[#262B28] hover:bg-white cursor-pointer"
                  >
                    {t('আমার প্রোফাইল', 'My Profile')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('onboarding')}
                    className="w-full text-left px-3 py-2 rounded-md text-xs font-medium text-[#262B28] hover:bg-white cursor-pointer"
                  >
                    {t('প্রোফাইল সেটিংস', 'Profile Settings')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('freelancer-dashboard', 'stats')}
                    className="w-full text-left px-3 py-2 rounded-md text-xs font-medium text-[#262B28] hover:bg-white cursor-pointer"
                  >
                    {t('আমার স্ট্যাটাস', 'My Stats')}
                  </button>
                </>
              )}
              {isClientLoggedIn && onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('client-info')}
                  className="w-full text-left px-3 py-2 rounded-md text-xs font-medium text-[#262B28] hover:bg-white cursor-pointer"
                >
                  {t('কোম্পানি ও ক্লায়েন্ট তথ্য', 'Company & Client Info')}
                </button>
              )}
            </div>
          </aside>

          {/* MAIN RIGHT COLUMN */}
          <main className="lg:col-span-9 space-y-6">
            {section === 'contact' ? (
              /* Contact Info Card (Reference Image 17) */
              <div className="space-y-5">
                <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
                  {t('যোগাযোগের তথ্য (Contact info)', 'Contact info')}
                </h1>
                <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                  <div className="px-6 py-4 border-b border-[#E8EEEA]">
                    <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                      {t('অ্যাকাউন্ট', 'Account')}
                    </h2>
                  </div>
                  <div className="p-6 space-y-4 text-sm">
                    <div>
                      <p className="text-xs font-bold text-[#0A0C0B]">
                        {t('ইউজার আইডি', 'User ID')}
                      </p>
                      <p className="font-mono text-xs text-[#262B28] mt-1">
                        {user?.uid ? user.uid.slice(0, 14) : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0A0C0B]">{t('নাম', 'Name')}</p>
                      <p className="text-sm text-[#0A0C0B] mt-0.5">
                        {account?.displayName || user?.displayName || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0A0C0B]">{t('ইমেইল', 'Email')}</p>
                      <p className="text-sm text-[#262B28] mt-0.5">{user?.email || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#0A0C0B]">
                        {t('মুদ্রা', 'Currency')}
                      </p>
                      <p className="text-sm text-[#006A4E] font-semibold mt-0.5">
                        {t('টাকা (৳ BDT)', 'Taka (৳ BDT)')}
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            ) : section === 'ledger' ? (
              <div className="space-y-5">
                <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
                  {t('লেনদেনের ইতিহাস (টাকা ৳)', 'Transaction History (BDT ৳)')}
                </h1>
                <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#D8DFDA] bg-[#F6F7F5] text-xs font-medium text-[#4A524D]">
                          <th className="py-3 px-6">{t('রেফারেন্স', 'Reference')}</th>
                          <th className="py-3 px-4">{t('তারিখ', 'Date')}</th>
                          <th className="py-3 px-4">{t('বিবরণ', 'Description')}</th>
                          <th className="py-3 px-4">{t('মাধ্যম', 'Method')}</th>
                          <th className="py-3 px-4">{t('অবস্থা', 'Status')}</th>
                          <th className="py-3 px-6 text-right">{t('পরিমাণ (৳)', 'Amount (৳)')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D8DFDA] text-sm">
                        {BILLING_HISTORY_LEDGER.map((row) => (
                          <tr key={row.id} className="hover:bg-[#F3F8F5]/60">
                            <td className="py-3.5 px-6 font-mono text-xs text-[#141816] tabular-nums whitespace-nowrap">
                              {row.id}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#262B28] tabular-nums whitespace-nowrap">
                              {row.date}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-medium text-[#0A0C0B]">{row.description}</p>
                              <p className="text-xs text-[#4A524D]">{row.counterparty}</p>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs text-[#262B28] tabular-nums whitespace-nowrap">
                              {row.method}
                            </td>
                            <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                              <span
                                className={
                                  row.status === 'Paid' ? 'text-[#00503A]' : 'text-amber-700'
                                }
                              >
                                {translateStatus(row.status)}
                              </span>
                            </td>
                            <td className="py-3.5 px-6 text-right font-mono font-semibold text-[#0A0C0B] tabular-nums whitespace-nowrap">
                              {row.amount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            ) : (
              /* GET PAID / BILLING METHODS */
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-[#0A0C0B]">
                      {section === 'payout'
                        ? t('টাকা উত্তোলন (পেআউট মাধ্যম)', 'Get Paid (Payout Methods)')
                        : t('বিলিং ও পেমেন্ট মাধ্যম', 'Billing & Payment Methods')}
                    </h1>
                    <p className="text-xs text-[#4A524D] mt-1">
                      {t(
                        'বিকাশ, নগদ, রকেট, উপায়, ব্যাংক একাউন্ট এবং ক্যাশ পিকআপের মাধ্যমে নিরাপদ লেনদেন (টাকা ৳)।',
                        'Fast, secure BDT (৳) transactions via bKash, Nagad, Rocket, Upay, Bank Account, and Cash Pickup.'
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openPickerModal}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {t('পেমেন্ট মাধ্যম যোগ করুন', 'Add Method')}
                  </button>
                </div>

                {/* Fixed Minimum 500 BDT + Supported Payment Rails */}
                <section className="bg-white border border-[#D8DFDA] rounded-md p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                  <div className="md:col-span-4 md:border-r md:border-[#E4EAE6] md:pr-5">
                    <p className="text-xs font-semibold text-[#D92338]">
                      {t('ন্যূনতম ফিক্সড পরিমাণ', 'Fixed Minimum Amount')}
                    </p>
                    <p className="font-mono text-2xl font-bold text-[#0A0C0B] tabular-nums mt-1">
                      {formatTaka(SCHEMA_LIMITS.FIXED_BUDGET_MIN)}
                    </p>
                    <p className="text-xs text-[#262B28] mt-1 leading-relaxed">
                      {t(
                        'সকল ফিক্সড কাজ ও পেআউটের জন্য ন্যূনতম ৫০০ টাকা (৳৫০০) প্রযোজ্য।',
                        'Minimum ৳500 applies to all fixed jobs and withdrawals.'
                      )}
                    </p>
                  </div>
                  <div className="md:col-span-8 space-y-2">
                    <p className="text-xs font-bold text-[#004432] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#006A4E] shrink-0" />
                      {t(
                        'অনুমোদিত ৬টি পেমেন্ট মাধ্যম (টাকা ৳)',
                        '6 Verified Payment Methods (BDT ৳)'
                      )}
                    </p>
                    <p className="text-xs text-[#4A524D] leading-relaxed">
                      {t(
                        'বিকাশ · নগদ · রকেট · উপায় · ব্যাংক একাউন্ট · ক্যাশ পিকআপ',
                        'bKash · Nagad · Rocket · Upay · Bank Account · Cash Pickup'
                      )}
                    </p>
                  </div>
                  <div className="md:col-span-12">
                    <BangladeshPaymentLogosStrip
                      variant="billing"
                      onSelectPayment={handleQuickPaymentSelect}
                    />
                  </div>
                </section>

                {/* Saved Methods List Card */}
                <section className="bg-white border border-[#D8DFDA] rounded-md overflow-hidden">
                  <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center justify-between gap-3">
                    <h2 className="font-display text-base font-bold text-[#0A0C0B]">
                      {section === 'payout'
                        ? t('আপনার সংযুক্ত পেআউট মাধ্যমসমূহ', 'Your Connected Payout Methods')
                        : t('আপনার সংযুক্ত বিলিং মাধ্যমসমূহ', 'Your Connected Billing Methods')}
                    </h2>
                    <button
                      type="button"
                      onClick={openPickerModal}
                      className="text-xs font-semibold text-[#006A4E] hover:underline cursor-pointer"
                    >
                      + {t('নতুন মাধ্যম', 'Add Method')}
                    </button>
                  </div>

                  {!user ? (
                    <div className="p-10 text-center space-y-3">
                      <p className="text-sm text-[#262B28]">
                        {t(
                          'আপনার বিকাশ, নগদ, রকেট, উপায়, ব্যাংক একাউন্ট বা ক্যাশ পিকআপ যুক্ত করতে সাইন ইন করুন।',
                          'Sign in to configure bKash, Nagad, Rocket, Upay, Bank Account, or Cash Pickup.'
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => void signInWithGoogle()}
                        className="px-4 py-2 text-sm font-semibold text-white bg-[#006A4E] rounded-md cursor-pointer"
                      >
                        {t('Google দিয়ে সাইন ইন', 'Sign In with Google')}
                      </button>
                    </div>
                  ) : activeList.length === 0 ? (
                    <div className="p-10 text-center space-y-3">
                      <p className="font-display text-base font-bold text-[#0A0C0B]">
                        {t('এখনো কোনো পেমেন্ট মাধ্যম যুক্ত নেই', 'No payment method added yet')}
                      </p>
                      <p className="text-xs text-[#4A524D] max-w-md mx-auto">
                        {t(
                          'ন্যূনতম ৳৫০০ টাকা থেকে সরাসরি লেনদেন করতে বিকাশ, নগদ, রকেট, উপায়, ব্যাংক একাউন্ট অথবা ক্যাশ পিকআপ সেটআপ করুন।',
                          'Set up bKash, Nagad, Rocket, Upay, Bank Account, or Cash Pickup to transact starting from ৳500.'
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={openPickerModal}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md cursor-pointer"
                      >
                        {t('প্রথম পেমেন্ট মাধ্যম সেটআপ করুন', 'Set Up Payment Method')}
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-[#E8EEEA]">
                      {activeList.map((method) => (
                        <div
                          key={method.id}
                          className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3.5">
                            {(() => {
                              const logoSrc = getPaymentLogoForBrand(method.brand);
                              if (logoSrc) {
                                return (
                                  <div className="w-14 h-11 rounded-md bg-white border border-[#E3DCC9] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                                    <img
                                      src={logoSrc}
                                      alt={method.brand}
                                      className="max-h-9 max-w-full object-contain"
                                    />
                                  </div>
                                );
                              }
                              return (
                                <div className="w-14 h-11 rounded-md bg-[#F7F5EE] border border-[#E3DCC9] text-[#004432] flex items-center justify-center shrink-0">
                                  {method.methodType === 'wire' || method.brand.toLowerCase().includes('cash') ? (
                                    <Banknote className="w-5 h-5 text-[#C69C4B]" />
                                  ) : method.methodType === 'mfs' || method.methodType === 'ach' ? (
                                    <Smartphone className="w-5 h-5 text-[#D92338]" />
                                  ) : (
                                    <Landmark className="w-5 h-5 text-[#006A4E]" />
                                  )}
                                </div>
                              );
                            })()}
                            <div>
                              <p className="font-display text-sm font-bold text-[#0A0C0B]">
                                {method.label}
                              </p>
                              <p className="text-xs text-[#4A524D] mt-0.5 font-mono tabular-nums">
                                {method.brand} · •••• {method.last4}
                                {method.expiry && method.expiry !== 'N/A'
                                  ? ` · ${method.expiry}`
                                  : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {!method.isDefault ? (
                              <button
                                type="button"
                                onClick={() => void setDefaultPaymentMethod(method.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#141816] border border-[#D8DFDA] hover:bg-[#F3F8F5] rounded-md cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                {t('প্রাথমিক করুন', 'Set Primary')}
                              </button>
                            ) : (
                              <span className="text-xs font-bold text-[#006A4E] px-2">
                                {t('প্রাথমিক', 'Primary')}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => void deletePaymentMethod(method.id)}
                              aria-label={`Remove ${method.label}`}
                              className="p-2 text-[#4A524D] hover:text-[#D92338] hover:bg-[#FDF0F1] rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* UPWORK-STYLE "Add a payment method" MODAL (Image 18 — BANGLADESH ONLY) */}
      {/* ===================================================================== */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#D8DFDA] rounded-md max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 border-b border-[#E8EEEA] flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-2.5">
                {modalStep === 'form' && (
                  <button
                    type="button"
                    onClick={() => setModalStep('picker')}
                    aria-label={t('পিছনে যান', 'Back to Bangladesh methods')}
                    className="p-1 text-[#006A4E] hover:bg-[#E8F4EF] rounded cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <h2 className="font-display text-lg font-bold text-[#0A0C0B]">
                  {t('পেমেন্ট মাধ্যম যোগ করুন', 'Add a payment method')}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setModalStep('picker');
                }}
                aria-label="Close modal"
                className="p-1.5 text-[#4A524D] hover:text-[#0A0C0B] rounded-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalStep === 'picker' ? (
              /* STEP 1: Strictly 6 Approved Payment Methods — bKash, Nagad, Rocket, Upay, Bank Account, Cash Pickup */
              <div className="p-6 space-y-6">
                {/* Popular Payment Methods */}
                <div className="space-y-3">
                  <h3 className="font-display text-sm font-bold text-[#0A0C0B]">
                    {t('জনপ্রিয় পেমেন্ট মাধ্যম', 'Recommended Payment Methods')}
                  </h3>

                  <div className="divide-y divide-[#E8EEEA] border border-[#E8EEEA] rounded-md">
                    {/* 1. bKash */}
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-14 rounded-md bg-white border border-[#E3DCC9] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src="/assets/payments/bkash-card.png"
                            alt="bKash"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="space-y-1 text-xs">
                          <p className="text-sm font-bold text-[#0A0C0B]">
                            {t('বিকাশ', 'bKash')}
                          </p>
                          <p className="text-[#262B28] flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                            {t('তাৎক্ষণিক টাকা (৳) লেনদেন · ন্যূনতম ৳৫০০', 'Instant BDT transfer · Minimum ৳500')}
                          </p>
                          <p className="text-[#4A524D] flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                            {t('পার্সোনাল বা মার্চেন্ট বিকাশ একাউন্ট সমর্থিত', 'Personal or Merchant bKash wallets supported')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => startSetupMethod('mfs', 'bKash')}
                        className="px-5 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t('সেট আপ', 'Set Up')}
                      </button>
                    </div>

                    {/* 2. Nagad */}
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-14 rounded-md bg-white border border-[#E3DCC9] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src="/assets/payments/nagad-card.png"
                            alt="Nagad"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="space-y-1 text-xs">
                          <p className="text-sm font-bold text-[#0A0C0B]">
                            {t('নগদ', 'Nagad')}
                          </p>
                          <p className="text-[#262B28] flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                            {t('দ্রুত ও নিরাপদ মোবাইল লেনদেন · ন্যূনতম ৳৫০০', 'Fast, secure mobile transfer · Minimum ৳500')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => startSetupMethod('mfs', 'Nagad')}
                        className="px-5 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t('সেট আপ', 'Set Up')}
                      </button>
                    </div>

                    {/* 3. Bank Account */}
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-14 rounded-md bg-[#E8F4EF] border border-[#006A4E]/25 text-[#006A4E] flex items-center justify-center shrink-0">
                          <Landmark className="w-6 h-6" />
                        </div>
                        <div className="space-y-1 text-xs">
                          <p className="text-sm font-bold text-[#0A0C0B]">
                            {t('ব্যাংক একাউন্ট', 'Bank Account')}
                          </p>
                          <p className="text-[#262B28] flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                            {t('BEFTN / NPSB সরাসরি টাকা জমা · ন্যূনতম ৳৫০০', 'Direct bank deposit via BEFTN / NPSB · Min ৳500')}
                          </p>
                          <p className="text-[#4A524D] flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                            {t('সোনালী, ডাচ-বাংলা, ব্র্যাক, সিটি, ইসলামী, ইবিএলসহ সকল ব্যাংক', 'Sonali, DBBL, BRAC, City, Islami, EBL & all banks')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => startSetupMethod('bank')}
                        className="px-5 py-2 text-xs font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t('সেট আপ', 'Set Up')}
                      </button>
                    </div>
                  </div>
                </div>

                {/* More Approved Payment Methods */}
                <div className="space-y-3">
                  <h3 className="font-display text-sm font-bold text-[#0A0C0B]">
                    {t('আরও উপলব্ধ মাধ্যম', 'More Available Methods')}
                  </h3>

                  <div className="divide-y divide-[#E8EEEA] border border-[#E8EEEA] rounded-md">
                    {/* 4. Rocket */}
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-14 rounded-md bg-white border border-[#E3DCC9] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src="/assets/payments/rocket-card.png"
                            alt="Rocket"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="space-y-1 text-xs">
                          <p className="text-sm font-bold text-[#0A0C0B]">
                            {t('রকেট', 'Rocket')}
                          </p>
                          <p className="text-[#4A524D]">
                            {t(
                              'ডাচ-বাংলা ব্যাংক রকেট মোবাইল ব্যাংকিং · ন্যূনতম ৳৫০০',
                              'Dutch-Bangla Bank Rocket Mobile Banking · Min ৳500'
                            )}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => startSetupMethod('mfs', 'Rocket')}
                        className="px-5 py-2 text-xs font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t('সেট আপ', 'Set Up')}
                      </button>
                    </div>

                    {/* 5. Upay */}
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-14 rounded-md bg-white border border-[#E3DCC9] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src="/assets/payments/upay.png"
                            alt="Upay"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="space-y-1 text-xs">
                          <p className="text-sm font-bold text-[#0A0C0B]">
                            {t('উপায়', 'Upay')}
                          </p>
                          <p className="text-[#4A524D]">
                            {t(
                              'উপায় মোবাইল ব্যাংকিং ওয়ালেট · ন্যূনতম ৳৫০০',
                              'Upay Mobile Banking Wallet · Min ৳500'
                            )}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => startSetupMethod('mfs', 'Upay')}
                        className="px-5 py-2 text-xs font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t('সেট আপ', 'Set Up')}
                      </button>
                    </div>

                    {/* 6. Cash Pickup */}
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-14 rounded-md bg-[#FAF5E8] border border-[#C69C4B]/40 text-[#8A6A28] flex items-center justify-center shrink-0">
                          <Banknote className="w-6 h-6" />
                        </div>
                        <div className="space-y-1 text-xs">
                          <p className="text-sm font-bold text-[#0A0C0B]">
                            {t('ক্যাশ পিকআপ', 'Cash Pickup')}
                          </p>
                          <p className="text-[#4A524D]">
                            {t(
                              'সরাসরি ব্যাংক কাউন্টার, এজেন্ট পয়েন্ট বা অফিস থেকে নগদ টাকা গ্রহণ · ন্যূনতম ৳৫০০',
                              'Collect cash directly from a bank counter, agent outlet, or pickup desk · Min ৳500'
                            )}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => startSetupMethod('cash_pickup')}
                        className="px-5 py-2 text-xs font-semibold text-[#006A4E] bg-white border border-[#C6D1CA] hover:bg-[#E8F4EF] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t('সেট আপ', 'Set Up')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* STEP 2: Payment Method Setup Form */
              <form onSubmit={(e) => void handleAdd(e)} className="p-6 space-y-4">
                {methodType === 'mfs' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-[#0A0C0B] mb-2">
                        {t('মোবাইল ব্যাংকিং মাধ্যম নির্বাচন করুন', 'Select Mobile Banking Wallet')}
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3">
                        {BD_PAYMENT_LOGOS.map((item) => {
                          const selected = mfsProvider === item.providerId;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setMfsProvider(item.providerId)}
                              title={t(item.nameBn, item.nameEn)}
                              className={`bg-white rounded-md p-2 h-14 flex items-center justify-center border transition-all cursor-pointer ${
                                selected
                                  ? 'border-[#006A4E] ring-2 ring-[#006A4E]/25 shadow-sm'
                                  : 'border-[#E3DCC9] hover:border-[#006A4E]/60'
                              }`}
                            >
                              <img
                                src={item.src}
                                alt={t(item.nameBn, item.nameEn)}
                                className="max-h-10 max-w-full object-contain"
                              />
                            </button>
                          );
                        })}
                      </div>
                      <select
                        value={mfsProvider}
                        onChange={(e) => setMfsProvider(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                      >
                        {MOBILE_BANKING_PROVIDERS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {t(p.bn, p.en)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                          {t('একাউন্টের ধরন', 'Account Type')}
                        </label>
                        <select
                          value={mfsAccountKind}
                          onChange={(e) =>
                            setMfsAccountKind(e.target.value as 'Personal' | 'Agent' | 'Merchant')
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                        >
                          <option value="Personal">{t('পার্সোনাল', 'Personal')}</option>
                          <option value="Merchant">{t('মার্চেন্ট', 'Merchant')}</option>
                          <option value="Agent">{t('এজেন্ট', 'Agent')}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                          {t('মোবাইল নম্বর', 'Mobile Number')}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={4}
                          maxLength={15}
                          value={accountOrWalletNumber}
                          onChange={(e) =>
                            setAccountOrWalletNumber(e.target.value.replace(/[^0-9+\-\s]/g, ''))
                          }
                          placeholder="017XXXXXXXX"
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                        />
                      </div>
                    </div>
                  </>
                )}

                {methodType === 'bank' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                        {t('ব্যাংক নির্বাচন করুন', 'Select Bank')}
                      </label>
                      <select
                        value={selectedBank}
                        onChange={(e) => setSelectedBank(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                      >
                        {LOCAL_BANKS.map((bank) => (
                          <option key={bank} value={bank}>
                            {bank}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedBank === 'অন্যান্য ব্যাংক' && (
                      <div>
                        <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                          {t('ব্যাংকের পূর্ণ নাম', 'Full Bank Name')}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={75}
                          value={customBankName}
                          onChange={(e) => setCustomBankName(e.target.value)}
                          placeholder={t('ব্যাংকের নাম লিখুন...', 'Enter bank name...')}
                          className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                          {t('শাখার নাম', 'Branch Name')}
                        </label>
                        <input
                          type="text"
                          maxLength={50}
                          value={branchName}
                          onChange={(e) => setBranchName(e.target.value)}
                          placeholder={t('যেমন: গুলশান / মতিঝিল শাখা', 'e.g., Gulshan / Motijheel')}
                          className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                          {t('রাউটিং নম্বর (ঐচ্ছিক)', 'Routing Number (Optional)')}
                        </label>
                        <input
                          type="text"
                          maxLength={15}
                          value={routingNumber}
                          onChange={(e) => setRoutingNumber(e.target.value.replace(/\D/g, ''))}
                          placeholder="060261726"
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                        {t('ব্যাংক একাউন্ট নম্বর (শেষ ৪ সংখ্যা সংরক্ষিত)', 'Bank Account Number (last 4 digits stored)')}
                      </label>
                      <input
                        type="text"
                        required
                        minLength={4}
                        maxLength={24}
                        value={accountOrWalletNumber}
                        onChange={(e) =>
                          setAccountOrWalletNumber(e.target.value.replace(/[^0-9\-\s]/g, ''))
                        }
                        placeholder="1501204567890001"
                        className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                      />
                    </div>
                  </>
                )}

                {methodType === 'cash_pickup' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                        {t('ক্যাশ পিকআপ মাধ্যম', 'Cash Pickup Point')}
                      </label>
                      <select
                        value={pickupChannel}
                        onChange={(e) => setPickupChannel(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                      >
                        {CASH_PICKUP_POINTS.map((pt) => (
                          <option key={pt.id} value={pt.id}>
                            {t(pt.bn, pt.en)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                          {t('জেলা / পিকআপ এলাকা', 'District / Pickup Area')}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={50}
                          value={pickupDistrict}
                          onChange={(e) => setPickupDistrict(e.target.value)}
                          placeholder={t('যেমন: ঢাকা, চট্টগ্রাম, সিলেট', 'e.g., Dhaka, Chattogram')}
                          className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                          {t('গ্রহীতার মোবাইল বা এনআইডি নম্বর', 'Recipient Mobile or NID Number')}
                        </label>
                        <input
                          type="text"
                          required
                          minLength={4}
                          maxLength={20}
                          value={accountOrWalletNumber}
                          onChange={(e) =>
                            setAccountOrWalletNumber(e.target.value.replace(/[^0-9+\-\s]/g, ''))
                          }
                          placeholder="017XXXXXXXX"
                          className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {methodType === 'cash_pickup'
                      ? t('গ্রহীতার পূর্ণ নাম (এনআইডি অনুযায়ী)', 'Recipient Full Name (per NID)')
                      : t('একাউন্ট হোল্ডারের নাম', 'Account holder name')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={90}
                    value={accountHolderName}
                    onChange={(e) => setAccountHolderName(e.target.value)}
                    placeholder={t('যেমন: মোঃ নওশাদ সিকান্দার', 'e.g., Md Nowshad Sikandar')}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-md focus:outline-none focus:border-[#006A4E]"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-[#141816] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="rounded accent-[#006A4E]"
                  />
                  {t('প্রাথমিক মাধ্যম হিসেবে সেট করুন', 'Set as primary payment method')}
                </label>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E8EEEA]">
                  <button
                    type="button"
                    onClick={() => setModalStep('picker')}
                    className="px-4 py-2 text-sm font-medium text-[#141816] hover:bg-[#EDF1EE] rounded-md cursor-pointer"
                  >
                    {t('অন্য মাধ্যম দেখুন', 'Back')}
                  </button>
                  <button
                    type="submit"
                    disabled={saving || accountOrWalletNumber.replace(/\D/g, '').length < 4}
                    className="px-5 py-2 text-sm font-semibold text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-md cursor-pointer"
                  >
                    {saving ? t('সংরক্ষণ হচ্ছে...', 'Saving...') : t('সেভ করুন', 'Save Method')}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
