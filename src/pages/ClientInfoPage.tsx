import { useEffect, useState } from 'react';
import { Lock, Save } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';

export function ClientInfoPage() {
  const { user, privateInfo, signInWithGoogle, savePrivateAccountInfo } = useMarketplace();
  const { t } = useLanguage();

  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Software & Technology');
  const [companySize, setCompanySize] = useState('11–50 employees');
  const [website, setWebsite] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [country, setCountry] = useState('Bangladesh');
  const [timezone, setTimezone] = useState('UTC+06:00 Bangladesh Standard Time (Dhaka)');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (privateInfo) {
      setCompanyName(privateInfo.companyName || '');
      setIndustry(privateInfo.industry || 'Software & Technology');
      setCompanySize(privateInfo.companySize || '11–50 employees');
      setWebsite(privateInfo.website || '');
      setContactEmail(privateInfo.contactEmail || user?.email || '');
      setContactPhone(privateInfo.contactPhone || '');
      setStreetAddress(privateInfo.streetAddress || '');
      setCity(privateInfo.city || 'Dhaka');
      setCountry(privateInfo.country || 'Bangladesh');
      setTimezone(privateInfo.timezone || 'UTC+06:00 Bangladesh Standard Time (Dhaka)');
    } else if (user?.email) {
      setContactEmail(user.email);
    }
  }, [privateInfo, user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await savePrivateAccountInfo({
        companyName,
        industry,
        companySize,
        website,
        contactEmail,
        contactPhone,
        streetAddress,
        city,
        country,
        timezone,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#F6F7F5] min-h-[calc(100vh-4rem)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs text-[#4A524D]">
            {t('অ্যাকাউন্ট সেটিংস / ক্লায়েন্ট তথ্য', 'Account Settings / Client Info')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight mt-0.5">
            {t('ক্লায়েন্ট ও অ্যাকাউন্ট তথ্য', 'Client & Account Info')}
          </h1>
          <p className="text-sm text-[#262B28] mt-1">
            {t(
              'আপনার প্রতিষ্ঠানের বিবরণ, বিলিং যোগাযোগ এবং ঠিকানা আপডেট করুন।',
              'Update your organization profile, billing contact, and location.'
            )}
          </p>
        </div>

        <div className="flex items-start gap-2.5 text-xs text-[#262B28] bg-white border border-[#D8DFDA] rounded-lg px-4 py-3">
          <Lock className="w-4 h-4 text-[#006A4E] shrink-0 mt-0.5" />
          <p>
            {t(
              'এই তথ্যগুলো শুধুমাত্র আপনার ব্যক্তিগত অ্যাকাউন্টে সুরক্ষিত থাকে। ইমেইল, ফোন নম্বর ও ঠিকানা কখনো পাবলিক প্রোফাইলে প্রকাশ করা হয় না।',
              'Stored in your owner-isolated private account document. Contact emails, phone numbers, and street addresses are never exposed on public marketplace listings.'
            )}
          </p>
        </div>

        {!user ? (
          <div className="bg-white border border-[#D8DFDA] rounded-lg p-10 text-center">
            <p className="text-sm text-[#262B28] mb-4">
              {t(
                'আপনার ব্যক্তিগত প্রতিষ্ঠানের তথ্য পরিচালনা করতে Google দিয়ে সাইন ইন করুন।',
                'Sign in with Google to manage your private organization and billing contact info.'
              )}
            </p>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#006A4E] rounded-lg cursor-pointer"
            >
              {t('Google দিয়ে সাইন ইন', 'Sign In with Google')}
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => void handleSave(e)}
            className="bg-white border border-[#D8DFDA] rounded-lg divide-y divide-[#D8DFDA]"
          >
            {/* Company Details */}
            <div className="p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#0A0C0B]">
                {t('প্রতিষ্ঠানের বিবরণ', 'Company details')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('কোম্পানি বা প্রতিষ্ঠানের নাম', 'Company or organization name')}
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder={t('যেমন: পদ্মা টেক সিস্টেমস', 'e.g., Padma Financial Systems')}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('ওয়েবসাইট', 'Website')}
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://company.com.bd"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('ইন্ডাস্ট্রি', 'Industry')}
                  </label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                  >
                    <option>Software & Technology</option>
                    <option>Financial Services</option>
                    <option>Healthcare & Life Sciences</option>
                    <option>Commerce & Logistics</option>
                    <option>Media & Design Studio</option>
                    <option>Manufacturing & Industrial</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('প্রতিষ্ঠানের আকার', 'Company size')}
                  </label>
                  <select
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                  >
                    <option>Just me</option>
                    <option>2–10 employees</option>
                    <option>11–50 employees</option>
                    <option>51–250 employees</option>
                    <option>250+ employees</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Contact & Address */}
            <div className="p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#0A0C0B]">
                {t('যোগাযোগ ও বিলিং ঠিকানা', 'Contact & billing location')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('বিলিং ইমেইল', 'Billing contact email')}
                  </label>
                  <input
                    type="email"
                    maxLength={160}
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('ফোন নম্বর', 'Phone number')}
                  </label>
                  <input
                    type="tel"
                    maxLength={40}
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+880 17XX-XXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('ঠিকানা', 'Street address')}
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder={t('বাড়ি ১২, রোড ১১, বনানী', 'House 12, Road 11, Banani')}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('শহর', 'City')}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder={t('ঢাকা', 'Dhaka')}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('দেশ', 'Country')}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('টাইমজোন', 'Primary timezone')}
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                  >
                    <option>UTC+06:00 Bangladesh Standard Time (Dhaka)</option>
                    <option>UTC+05:30 India Standard Time</option>
                    <option>UTC+00:00 London / GMT</option>
                    <option>UTC+01:00 Central European Time</option>
                    <option>UTC-05:00 Eastern Time</option>
                    <option>UTC-08:00 Pacific Time</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 flex items-center justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-50 rounded-lg cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving
                  ? t('সংরক্ষণ হচ্ছে...', 'Saving...')
                  : t('তথ্য সংরক্ষণ করুন', 'Save Client Info')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
