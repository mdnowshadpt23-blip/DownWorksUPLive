import { useState } from 'react';
import { Send, CheckCircle2, XCircle, Mail } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';

export function InvitationsPage() {
  const {
    user,
    platformSettings,
    myClientJobs,
    sentInvitations,
    receivedInvitations,
    signInWithGoogle,
    sendInvitation,
    updateInvitationStatus,
  } = useMarketplace();
  const { t, translateStatus } = useLanguage();

  const [tab, setTab] = useState<'byo' | 'sent' | 'received'>('byo');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [jobTitle, setJobTitle] = useState(myClientJobs[0]?.title || '');
  const [message, setMessage] = useState(
    'We would like to bring you onto DownWorksUp for streamlined BDT contract billing, milestone tracking, and direct deposit payouts.'
  );
  const [submitting, setSubmitting] = useState(false);

  const handleByoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      void signInWithGoogle();
      return;
    }
    setSubmitting(true);
    try {
      const ok = await sendInvitation({
        inviteType: 'byo',
        recipientName,
        recipientEmail,
        jobTitle,
        message,
      });
      if (ok) {
        setRecipientName('');
        setRecipientEmail('');
        setTab('sent');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F6F7F5] min-h-[calc(100vh-4rem)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-[#4A524D]">
              {t('ক্লায়েন্ট হাব / নিজস্ব ট্যালেন্ট (BYO)', 'Client Hub / Bring Your Own Talent')}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight mt-0.5">
              {t('ইনভাইটেশন ও BYO ট্যালেন্ট', 'Invitations & BYO Talent')}
            </h1>
            <p className="text-sm text-[#262B28] mt-1">
              {t(
                'আপনার পরিচিত ফ্রিল্যান্সারদের DownWorksUp-এ যুক্ত করুন অথবা প্ল্যাটফর্মের ইনভাইটেশন ট্র্যাক করুন।',
                'Invite existing contractors to DownWorksUp for unified BDT contracts and billing, or track platform talent invitations.'
              )}
            </p>
          </div>
        </div>

        {/* Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-[#E4ECE7] rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setTab('byo')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'byo' ? 'bg-white text-[#0A0C0B] shadow-xs' : 'text-[#262B28] hover:text-[#0A0C0B]'
            }`}
          >
            {t('নিজস্ব ট্যালেন্ট (BYO)', 'Bring Your Own Talent')}
          </button>
          <button
            type="button"
            onClick={() => setTab('sent')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              tab === 'sent' ? 'bg-white text-[#0A0C0B] shadow-xs' : 'text-[#262B28] hover:text-[#0A0C0B]'
            }`}
          >
            {t('পাঠানো', 'Sent')} ({sentInvitations.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('received')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
              tab === 'received'
                ? 'bg-white text-[#0A0C0B] shadow-xs'
                : 'text-[#262B28] hover:text-[#0A0C0B]'
            }`}
          >
            {t('প্রাপ্ত', 'Received')} ({receivedInvitations.length})
          </button>
        </div>

        {tab === 'byo' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-[#D8DFDA] rounded-lg p-6">
              <h2 className="font-display text-lg font-semibold text-[#0A0C0B] mb-1">
                {t('পরিচিত ফ্রিল্যান্সার বা এজেন্সিকে ইনভাইট করুন', 'Invite an external freelancer or agency')}
              </h2>
              <p className="text-sm text-[#262B28] mb-6">
                {t(
                  'আপনার পূর্বপরিচিত কন্ট্রাক্টরদের নিরাপদ টাকা (৳) মাইলস্টোন এসক্রো এবং একক ইনভয়েসিংয়ের আওতায় আনুন।',
                  'Onboard contractors you already know with milestone escrow and consolidated monthly BDT invoicing.'
                )}
              </p>

              <form onSubmit={(e) => void handleByoSubmit(e)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                      {t('ফ্রিল্যান্সারের সম্পূর্ণ নাম', 'Freelancer full name')}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder={t('যেমন: তানভীর আহমেদ', 'e.g., Tanvir Ahmed')}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                      {t('ইমেইল ঠিকানা', 'Email address')}
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="tanvir@studio.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('কন্ট্রাক্ট বা প্রজেক্টের শিরোনাম', 'Contract or project title')}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={160}
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder={t(
                      'যেমন: ব্র্যান্ড ডিজাইন ও ওয়েব ডেভেলপমেন্ট রিটেনার',
                      'e.g., Q1 Brand System & Web Engineering Retainer'
                    )}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('ইনভাইটেশন বার্তা', 'Invitation message')}
                  </label>
                  <textarea
                    required
                    minLength={10}
                    maxLength={1500}
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-between gap-4">
                  {!user && (
                    <p className="text-xs text-[#4A524D]">
                      {t(
                        'ইনভাইট পাঠাতে Google দিয়ে সাইন ইন করতে হবে।',
                        'You will be prompted to sign in with Google to send this invitation.'
                      )}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="ml-auto inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    {submitting
                      ? t('পাঠানো হচ্ছে...', 'Sending...')
                      : t('BYO ইনভাইট পাঠান', 'Send BYO Invitation')}
                  </button>
                </div>
              </form>
            </div>

            <aside className="lg:col-span-4 bg-white border border-[#D8DFDA] rounded-lg p-6 space-y-4 self-start">
              <h3 className="font-display text-sm font-semibold text-[#0A0C0B]">
                {t('কেন BYO কন্ট্রাক্ট ব্যবহার করবেন', 'Why teams use BYO contracts')}
              </h3>
              <ul className="space-y-3 text-sm text-[#262B28]">
                <li>
                  <strong className="font-medium text-[#0A0C0B] block">
                    {t(
                      `${platformSettings.byoFeePercent}% ট্যালেন্ট সোর্সিং ফি`,
                      `${platformSettings.byoFeePercent}% talent sourcing fee`
                    )}
                  </strong>
                  {t(
                    'অতিরিক্ত ম্যাচিং ফি ছাড়াই আপনার পরিচিত দক্ষ ফ্রিল্যান্সারদের যুক্ত করুন।',
                    'Bring existing independent specialists without marketplace matching fees.'
                  )}
                </li>
                <li>
                  <strong className="font-medium text-[#0A0C0B] block">
                    {t('একক বিলিং ও কমপ্লায়েন্স', 'Unified compliance')}
                  </strong>
                  {t(
                    'সকল মাইলস্টোন, ইনভয়েস এবং টাকা (৳) পেমেন্ট রেকর্ড এক জায়গায় রাখুন।',
                    'Keep tax records, milestones, and BDT invoices in one billing ledger.'
                  )}
                </li>
                <li>
                  <strong className="font-medium text-[#0A0C0B] block">
                    {t('তাৎক্ষণিক স্ট্যাটাস ট্র্যাকিং', 'Instant status tracking')}
                  </strong>
                  {t(
                    'গৃহীত হওয়ার আগে যেকোনো সময় অপেক্ষমাণ ইনভাইট বাতিল বা আপডেট করুন।',
                    'Revoke or update pending invitations anytime before acceptance.'
                  )}
                </li>
              </ul>
            </aside>
          </div>
        )}

        {tab === 'sent' && (
          <div className="bg-white border border-[#D8DFDA] rounded-lg">
            <div className="px-6 py-4 border-b border-[#D8DFDA]">
              <h2 className="font-display text-base font-semibold text-[#0A0C0B]">
                {t('পাঠানো ইনভাইটেশনসমূহ', 'Sent invitations')}
              </h2>
            </div>
            {!user ? (
              <div className="p-8 text-center">
                <p className="text-sm text-[#262B28] mb-4">
                  {t('পাঠানো ইনভাইটেশন দেখতে সাইন ইন করুন।', 'Sign in to view your sent invitations.')}
                </p>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#006A4E] rounded-lg cursor-pointer"
                >
                  {t('Google দিয়ে সাইন ইন', 'Sign In with Google')}
                </button>
              </div>
            ) : sentInvitations.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#4A524D]">
                {t(
                  'এখনো কোনো ইনভাইট পাঠানো হয়নি। ট্যালেন্ট ডিরেক্টরি বা BYO থেকে ইনভাইট পাঠান।',
                  'No invitations sent yet. Invite a specialist from Search Talent or send a BYO invite.'
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#D8DFDA]">
                {sentInvitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="px-6 py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#4A524D]">
                        <span className="font-medium text-[#0A0C0B]">
                          {inv.inviteType === 'byo'
                            ? t('নিজস্ব ট্যালেন্ট (BYO)', 'Bring Your Own Talent')
                            : t('প্ল্যাটফর্ম স্পেশালিস্ট', 'Platform Specialist')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-medium ${
                            inv.status === 'accepted'
                              ? 'text-[#00503A]'
                              : inv.status === 'pending'
                                ? 'text-amber-700'
                                : 'text-[#4A524D]'
                          }`}
                        >
                          {translateStatus(inv.status)}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#0A0C0B]">
                        {inv.recipientName}
                        {inv.recipientEmail ? (
                          <span className="font-normal text-sm text-[#4A524D] ml-2">
                            ({inv.recipientEmail})
                          </span>
                        ) : null}
                      </h3>
                      <p className="text-sm font-medium text-[#141816]">
                        {t('প্রজেক্ট:', 'Project:')} {inv.jobTitle}
                      </p>
                      <p className="text-sm text-[#262B28]">{inv.message}</p>
                    </div>
                    {inv.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => void updateInvitationStatus(inv.id, 'revoked')}
                        className="px-3.5 py-2 text-xs font-medium text-[#D92338] border border-red-200 hover:bg-[#FDF0F1] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t('ইনভাইট বাতিল করুন', 'Revoke Invite')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'received' && (
          <div className="bg-white border border-[#D8DFDA] rounded-lg">
            <div className="px-6 py-4 border-b border-[#D8DFDA]">
              <h2 className="font-display text-base font-semibold text-[#0A0C0B]">
                {t('ফ্রিল্যান্সার হিসেবে প্রাপ্ত ইনভাইটেশন', 'Invitations received as a freelancer')}
              </h2>
            </div>
            {!user ? (
              <div className="p-8 text-center">
                <p className="text-sm text-[#262B28] mb-4">
                  {t('ক্লায়েন্ট ইনভাইটেশন দেখতে সাইন ইন করুন।', 'Sign in to check client invitations.')}
                </p>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#006A4E] rounded-lg cursor-pointer"
                >
                  {t('Google দিয়ে সাইন ইন', 'Sign In with Google')}
                </button>
              </div>
            ) : receivedInvitations.length === 0 ? (
              <div className="p-10 text-center">
                <Mail className="w-6 h-6 text-[#4A524D] mx-auto mb-2" />
                <p className="text-sm text-[#262B28]">
                  {t(
                    'এখনো কোনো সরাসরি ক্লায়েন্ট ইনভাইট আসেনি। আপনার ফ্রিল্যান্সার প্রোফাইল পাবলিশ করুন।',
                    'No direct client invitations yet. Publish your freelancer profile to appear in Search Talent.'
                  )}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#D8DFDA]">
                {receivedInvitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="px-6 py-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <p className="text-xs text-[#4A524D]">
                        {t('প্রেরক:', 'From')} {inv.clientName} · {t('অবস্থা:', 'Status:')}{' '}
                        <span className="font-medium text-[#0A0C0B]">
                          {translateStatus(inv.status)}
                        </span>
                      </p>
                      <h3 className="font-display text-base font-semibold text-[#0A0C0B]">
                        {inv.jobTitle}
                      </h3>
                      <p className="text-sm text-[#262B28]">{inv.message}</p>
                    </div>
                    {inv.status === 'pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void updateInvitationStatus(inv.id, 'accepted')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#006A4E] hover:bg-[#00503A] rounded-lg cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t('গ্রহণ করুন', 'Accept')}
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateInvitationStatus(inv.id, 'declined')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#141816] border border-[#D8DFDA] hover:bg-[#F3F8F5] rounded-lg cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          {t('প্রত্যাখ্যান', 'Decline')}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
