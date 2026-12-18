import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Upload } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { useLanguage } from '../context/LanguageContext';
import { CATEGORIES, SPECIALTIES_BY_CATEGORY, SUGGESTED_SKILLS } from '../data/catalog';
import {
  SCHEMA_LIMITS,
  type AppRoute,
  type AvailabilityOption,
  type ExperienceLevel,
} from '../types/marketplace';

interface OnboardingGlidepathPageProps {
  onNavigate: (route: AppRoute, id?: string) => void;
}

const GOAL_OPTIONS = [
  {
    value: 'Earn primary income independently',
    bn: 'স্বাধীনভাবে মূল আয় তৈরি করা',
  },
  {
    value: 'Build long-term client partnerships',
    bn: 'দীর্ঘমেয়াদী ক্লায়েন্ট সম্পর্ক গড়া',
  },
  {
    value: 'Supplement income with flexible projects',
    bn: 'সুবিধামতো সময়ে বাড়তি আয় করা',
  },
  {
    value: 'Advise growth-stage teams',
    bn: 'উদীয়মান স্টার্টআপ ও টিমকে পরামর্শ দেওয়া',
  },
];

export function OnboardingGlidepathPage({ onNavigate }: OnboardingGlidepathPageProps) {
  const {
    user,
    account,
    myFreelancerProfile,
    platformSettings,
    signInWithGoogle,
    saveFreelancerProfile,
  } = useMarketplace();
  const { t, formatTaka, translateCategory, translateSpecialty, translateAvailability } =
    useLanguage();

  const stepLabels = [
    t('১. সিভি ইমপোর্ট', '1. Resume Import'),
    t('২. লক্ষ্য ও অভিজ্ঞতা', '2. Goals & Experience'),
    t('৩. ক্যাটাগরি ও দক্ষতা', '3. Categories & Skills'),
    t('৪. প্রোফাইল ও রেট (৳)', '4. Profile & Rate (৳)'),
    t('৫. তথ্য ও পাবলিশ', '5. Personal Info & Publish'),
  ];

  const [step, setStep] = useState(0);
  const [importMethod, setImportMethod] = useState<'resume' | 'manual'>('manual');
  const [resumeFileName, setResumeFileName] = useState('');

  // Step 2: Glidepath Questions
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('expert');
  const [goal, setGoal] = useState(GOAL_OPTIONS[0].value);

  // Step 3: Categories & Skills
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [specialty, setSpecialty] = useState<string>(SPECIALTIES_BY_CATEGORY[CATEGORIES[0]][0]);
  const [skills, setSkills] = useState<string[]>(['React', 'TypeScript', 'Node.js']);
  const [customSkill, setCustomSkill] = useState('');

  // Step 4: Profile Info
  const [title, setTitle] = useState('');
  const [overview, setOverview] = useState('');
  const [hourlyRate, setHourlyRate] = useState('1500');

  // Step 5: Personal Info
  const [displayName, setDisplayName] = useState('');
  const [location, setLocation] = useState('Dhaka, Bangladesh');
  const [availability, setAvailability] = useState<AvailabilityOption>('More than 30 hrs/week');
  const [isPublic, setIsPublic] = useState(true);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (myFreelancerProfile) {
      setExperienceLevel(myFreelancerProfile.experienceLevel);
      setGoal(myFreelancerProfile.goal || GOAL_OPTIONS[0].value);
      setCategory(myFreelancerProfile.category);
      setSpecialty(myFreelancerProfile.specialty);
      setSkills(myFreelancerProfile.skills);
      setTitle(myFreelancerProfile.title);
      setOverview(myFreelancerProfile.overview);
      setHourlyRate(String(myFreelancerProfile.hourlyRate));
      setDisplayName(myFreelancerProfile.displayName);
      setLocation(myFreelancerProfile.location);
      setAvailability(myFreelancerProfile.availability);
      setIsPublic(myFreelancerProfile.isPublic);
    } else if (user || account) {
      setDisplayName(account?.displayName || user?.displayName || '');
    }
  }, [myFreelancerProfile, user, account]);

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    const list = SPECIALTIES_BY_CATEGORY[nextCategory] || [];
    if (list.length > 0) setSpecialty(list[0]);
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeFileName(file.name);
    setImportMethod('resume');

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const lines = content
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length > 0 && !title) {
        setTitle(lines[0].slice(0, 120));
      }
      if (content.length >= 20 && !overview) {
        setOverview(content.slice(0, 1200));
      }
      const matchedSkills = SUGGESTED_SKILLS.filter((skill) =>
        content.toLowerCase().includes(skill.toLowerCase())
      ).slice(0, 10);
      if (matchedSkills.length > 0) {
        setSkills(matchedSkills);
      }
    };
    reader.readAsText(file);
  };

  const toggleSkill = (skill: string) => {
    setSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : prev.length < 10 ? [...prev, skill] : prev
    );
  };

  const addCustomSkill = () => {
    const clean = customSkill.trim().slice(0, 40);
    if (!clean) return;
    if (!skills.includes(clean) && skills.length < 10) {
      setSkills((prev) => [...prev, clean]);
    }
    setCustomSkill('');
  };

  const numericRate = Math.max(
    SCHEMA_LIMITS.RATE_MIN,
    Math.min(SCHEMA_LIMITS.RATE_MAX, Number(hourlyRate) || 0)
  );
  const feePercent = platformSettings.platformFeePercent;
  const serviceFee = Math.round(numericRate * (feePercent / 100) * 100) / 100;
  const netRate = Math.max(0, Math.round((numericRate - serviceFee) * 100) / 100);

  const canProceed = () => {
    if (step === 2) return skills.length >= 1;
    if (step === 3) return title.trim().length >= 3 && overview.trim().length >= 20 && numericRate >= 5;
    if (step === 4) return displayName.trim().length >= 1 && location.trim().length >= 2;
    return true;
  };

  const handlePublish = async () => {
    if (!user) {
      void signInWithGoogle();
      return;
    }
    setPublishing(true);
    try {
      const ok = await saveFreelancerProfile({
        displayName,
        title,
        overview,
        category,
        specialty,
        experienceLevel,
        hourlyRate: numericRate,
        skills,
        location,
        availability,
        goal,
        avatarUrl: myFreelancerProfile?.avatarUrl || '',
        isPublic,
      });
      if (ok) {
        onNavigate('freelancer-profile', user.uid);
      }
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="bg-[#F6F7F5] min-h-[calc(100vh-4rem)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div>
          <p className="text-xs text-[#4A524D]">
            {t(
              `ফ্রিল্যান্সার প্রোফাইল সেটআপ / ধাপ ${step + 1} এর ${stepLabels.length}`,
              `Freelancer Profile Setup / Step ${step + 1} of ${stepLabels.length}`
            )}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0A0C0B] tracking-tight mt-0.5">
            {myFreelancerProfile
              ? t('আপনার ফ্রিল্যান্সার প্রোফাইল আপডেট করুন', 'Update your freelancer profile')
              : t('আপনার ফ্রিল্যান্সার প্রোফাইল তৈরি করুন', 'Create your freelancer profile')}
          </h1>
        </div>

        {/* Step Progress Strip */}
        <div className="grid grid-cols-5 gap-2">
          {stepLabels.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => idx <= step && setStep(idx)}
              className={`text-left pt-2.5 border-t-2 transition-colors ${
                idx < step
                  ? 'border-[#006A4E] text-[#0A0C0B] cursor-pointer'
                  : idx === step
                    ? 'border-[#D92338] text-[#0A0C0B] font-medium cursor-default'
                    : 'border-[#D8DFDA] text-[#5B6560] cursor-default'
              }`}
            >
              <span className="text-xs block truncate">{label}</span>
            </button>
          ))}
        </div>

        {/* Step Card */}
        <div className="bg-white border border-[#D8DFDA] rounded-lg p-6 sm:p-8">
          {/* Step 1: Resume Import */}
          {step === 0 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0A0C0B]">
                  {t(
                    'আপনি কীভাবে নিজের তথ্য যুক্ত করতে চান?',
                    'How would you like to tell us about yourself?'
                  )}
                </h2>
                <p className="text-sm text-[#262B28] mt-1">
                  {t(
                    'প্লেইন-টেক্সট বা মার্কডাউন সিভি আপলোড করে হেডলাইন ও স্কিল অটো-ফিল করুন, অথবা সরাসরি ধাপে ধাপে পূরণ করুন।',
                    'Upload a plain-text or Markdown resume to pre-fill your headline, skills, and bio, or fill out each step directly.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label
                  className={`block p-6 rounded-lg border cursor-pointer transition-colors ${
                    importMethod === 'resume'
                      ? 'border-[#006A4E] bg-[#E8F4EF]/50'
                      : 'border-[#D8DFDA] hover:border-[#006A4E]/50'
                  }`}
                >
                  <input
                    type="file"
                    accept=".txt,.md,.json"
                    onChange={handleResumeUpload}
                    className="sr-only"
                  />
                  <Upload className="w-5 h-5 text-[#006A4E] mb-3" />
                  <p className="font-display text-base font-semibold text-[#0A0C0B]">
                    {t('সিভি আপলোড করুন', 'Upload your resume')}
                  </p>
                  <p className="text-xs text-[#262B28] mt-1 leading-relaxed">
                    {t(
                      '`.txt`, `.md`, বা `.json` ফাইল সাপোর্ট করে। আপনার ব্রাউজার থেকেই দক্ষতা ও বিবরণ নেওয়া হয়।',
                      'Supports `.txt`, `.md`, or `.json` files. Skills and summary are extracted locally in your browser.'
                    )}
                  </p>
                  {resumeFileName && (
                    <p className="mt-3 text-xs font-medium text-[#00503A]">
                      {t('ইমপোর্ট হয়েছে:', 'Imported:')} {resumeFileName}
                    </p>
                  )}
                </label>

                <button
                  type="button"
                  onClick={() => setImportMethod('manual')}
                  className={`text-left p-6 rounded-lg border transition-colors cursor-pointer ${
                    importMethod === 'manual'
                      ? 'border-[#006A4E] bg-[#E8F4EF]/50'
                      : 'border-[#D8DFDA] hover:border-[#006A4E]/50'
                  }`}
                >
                  <FileText className="w-5 h-5 text-[#0A0C0B] mb-3" />
                  <p className="font-display text-base font-semibold text-[#0A0C0B]">
                    {t('নিজে হাতে পূরণ করুন', 'Fill out manually')}
                  </p>
                  <p className="text-xs text-[#262B28] mt-1 leading-relaxed">
                    {t(
                      'মাত্র ৩ মিনিটে ৫ ধাপের সহজ ফর্মটি পূরণ করুন। পরে যেকোনো সময় পরিবর্তন করতে পারবেন।',
                      'Complete our guided 5-step profile wizard in about 3 minutes. You can edit any field later.'
                    )}
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Glidepath Questions */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0A0C0B]">
                  {t('আপনার কাজের অভিজ্ঞতা ও লক্ষ্য', 'A few quick questions about your work')}
                </h2>
                <p className="text-sm text-[#262B28] mt-1">
                  {t(
                    'এটি আপনার জন্য সেরা ম্যাচিং প্রজেক্ট খুঁজে পেতে সাহায্য করবে।',
                    'This helps calibrate your Best Matches feed and client discovery filters.'
                  )}
                </p>
              </div>

              <div>
                <p className="text-sm font-medium text-[#0A0C0B] mb-3">
                  {t('আপনার ফ্রিল্যান্সিং অভিজ্ঞতার স্তর কোনটি?', 'What is your freelancing experience level?')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(
                    [
                      {
                        value: 'entry',
                        label: t('নতুন (Entry)', 'Entry Level'),
                        desc: t('আমি স্বাধীন ক্লায়েন্ট কাজে নতুন', 'I am new to independent client work'),
                      },
                      {
                        value: 'intermediate',
                        label: t('মধ্যম (Intermediate)', 'Intermediate'),
                        desc: t('একাধিক ক্লায়েন্ট প্রজেক্ট সম্পন্ন করেছি', 'I have shipped multiple client projects'),
                      },
                      {
                        value: 'expert',
                        label: t('বিশেষজ্ঞ (Expert)', 'Expert'),
                        desc: t('গভীর অভিজ্ঞতাসম্পন্ন সিনিয়র স্পেশালিস্ট', 'Senior specialist with deep domain track record'),
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setExperienceLevel(opt.value)}
                      className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                        experienceLevel === opt.value
                          ? 'border-[#006A4E] bg-[#E8F4EF]/50'
                          : 'border-[#D8DFDA] hover:border-[#006A4E]/50'
                      }`}
                    >
                      <p className="font-display text-sm font-semibold text-[#0A0C0B]">
                        {opt.label}
                      </p>
                      <p className="text-xs text-[#262B28] mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-[#0A0C0B] mb-3">
                  {t('DownWorksUp-এ আপনার মূল লক্ষ্য কী?', 'What is your primary goal on DownWorksUp?')}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {GOAL_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setGoal(option.value)}
                      className={`text-left p-4 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                        goal === option.value
                          ? 'border-[#006A4E] bg-[#E8F4EF]/50 text-[#00503A]'
                          : 'border-[#D8DFDA] text-[#141816] hover:border-[#006A4E]/50'
                      }`}
                    >
                      {t(option.bn, option.value)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Categories & Skills */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0A0C0B]">
                  {t('আপনার ক্যাটাগরি ও মূল দক্ষতা নির্বাচন করুন', 'Select your discipline and core skills')}
                </h2>
                <p className="text-sm text-[#262B28] mt-1">
                  {t(
                    'একটি প্রধান ক্যাটাগরি, স্পেশালটি এবং সর্বোচ্চ ১০টি দক্ষতা বাছাই করুন।',
                    'Choose one primary category, a focused specialty, and up to 10 verified skills.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('প্রধান ক্যাটাগরি', 'Primary category')}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {translateCategory(c)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('বিশেষায়িত ক্ষেত্র (Specialty)', 'Specialty')}
                  </label>
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                  >
                    {(SPECIALTIES_BY_CATEGORY[category] || ['General Specialist']).map((spec) => (
                      <option key={spec} value={spec}>
                        {translateSpecialty(spec)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0A0C0B] mb-2">
                  {t(`দক্ষতা (${skills.length}/১০ নির্বাচিত)`, `Skills (${skills.length}/10 selected)`)}
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {SUGGESTED_SKILLS.map((skill) => {
                    const active = skills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#E8F4EF] border-[#006A4E] text-[#00503A]'
                            : 'bg-white border-[#D8DFDA] text-[#262B28] hover:border-[#006A4E]/50'
                        }`}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customSkill}
                    onChange={(e) => setCustomSkill(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomSkill();
                      }
                    }}
                    placeholder={t(
                      'অন্য দক্ষতা যোগ করুন (যেমন: Illustrator, WordPress, Video Editing)...',
                      'Add another skill (e.g., Illustrator, WordPress, Video Editing)...'
                    )}
                    className="flex-1 px-3.5 py-2 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                  <button
                    type="button"
                    onClick={addCustomSkill}
                    className="px-4 py-2 text-xs font-medium text-[#0A0C0B] border border-[#D8DFDA] hover:bg-[#F3F8F5] rounded-lg cursor-pointer"
                  >
                    {t('দক্ষতা যোগ করুন', 'Add Skill')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Profile Info & Hourly Rate */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0A0C0B]">
                  {t(
                    'আপনার পেশাগত শিরোনাম, বিবরণ ও ঘণ্টাভিত্তিক রেট (৳)',
                    'Write your headline, bio, and hourly rate (৳ BDT)'
                  )}
                </h2>
                <p className="text-sm text-[#262B28] mt-1">
                  {t(
                    'ক্লায়েন্টদের জন্য আপনি কী ধরনের ফলাফল দিতে পারেন তা স্পষ্টভাবে লিখুন।',
                    'Highlight concrete outcomes you deliver for clients—avoid vague buzzwords.'
                  )}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                  {t('পেশাগত শিরোনাম', 'Professional title')}
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={140}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t(
                    'যেমন: সিনিয়র গ্রাফিক ডিজাইনার · ব্র্যান্ডিং ও ইউআই ডিজাইন',
                    'e.g., Senior Full-Stack Engineer · React, TypeScript & Node.js'
                  )}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                  {t('প্রোফাইল বিবরণ (কমপক্ষে ২০ অক্ষর)', 'Profile overview (minimum 20 characters)')}
                </label>
                <textarea
                  required
                  minLength={20}
                  maxLength={2500}
                  rows={5}
                  value={overview}
                  onChange={(e) => setOverview(e.target.value)}
                  placeholder={t(
                    'আপনার প্রধান দক্ষতা, সাম্প্রতিক সফল প্রজেক্ট এবং ক্লায়েন্ট টিমের সাথে কাজের ধরন বর্ণনা করুন...',
                    'Describe your strongest technical or creative capabilities, recent shipped engagements, and how you partner with teams...'
                  )}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                />
                <p className="text-xs text-[#4A524D] mt-1 tabular-nums">
                  {overview.trim().length} / 2500 {t('অক্ষর', 'characters')}
                </p>
              </div>

              <div className="pt-2 border-t border-[#E8EEEA] space-y-4">
                <div className="max-w-xs">
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('ঘণ্টাভিত্তিক রেট (ন্যূনতম ৳১০০ / ঘণ্টা)', 'Hourly rate (Min ৳100 / hr)')}
                  </label>
                  <input
                    type="number"
                    required
                    min={SCHEMA_LIMITS.RATE_MIN}
                    max={SCHEMA_LIMITS.RATE_MAX}
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                  <p className="text-[11px] text-[#4A524D] mt-1">
                    {t('ন্যূনতম ঘণ্টাভিত্তিক রেট ৳১০০ টাকা প্রযোজ্য।', 'Minimum hourly rate of ৳100/hr applies.')}
                  </p>
                </div>

                <div className="bg-[#F6F7F5] border border-[#D8DFDA] rounded-lg p-4 grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <p className="text-[#4A524D]">{t('ক্লায়েন্ট রেট', 'Client Rate')}</p>
                    <p className="font-mono text-sm font-semibold text-[#0A0C0B] tabular-nums mt-0.5">
                      {formatTaka(numericRate, { perHour: true })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#4A524D]">
                      {t(`${feePercent}% মার্কেটপ্লেস ফি`, `${feePercent}% Marketplace Fee`)}
                    </p>
                    <p className="font-mono text-sm text-[#D92338] tabular-nums mt-0.5">
                      -{formatTaka(serviceFee, { perHour: true })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#4A524D]">{t('আপনি পাবেন', 'You Receive')}</p>
                    <p className="font-mono text-sm font-semibold text-[#00503A] tabular-nums mt-0.5">
                      {formatTaka(netRate, { perHour: true })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Personal Info & Publish */}
          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0A0C0B]">
                  {t('অবস্থান, সময় ও পাবলিশ করুন', 'Location, availability, and publish')}
                </h2>
                <p className="text-sm text-[#262B28] mt-1">
                  {t(
                    'ট্যালেন্ট ডিরেক্টরিতে আপনার পাবলিক প্রোফাইল কীভাবে দেখাবে তা নিশ্চিত করুন।',
                    'Confirm how your public talent listing appears in Search Talent.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('পাবলিক ডিসপ্লে নাম', 'Public display name')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={t('যেমন: নওশাদ', 'e.g., Nowshad')}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                    {t('শহর ও দেশ', 'City & country')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={t('যেমন: ঢাকা, বাংলাদেশ', 'e.g., Dhaka, Bangladesh')}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg focus:outline-none focus:border-[#006A4E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#0A0C0B] mb-1.5">
                  {t('সাপ্তাহিক কাজের সময়', 'Weekly availability')}
                </label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as AvailabilityOption)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#D8DFDA] rounded-lg bg-white focus:outline-none focus:border-[#006A4E]"
                >
                  <option value="More than 30 hrs/week">
                    {translateAvailability('More than 30 hrs/week')}
                  </option>
                  <option value="Less than 30 hrs/week">
                    {translateAvailability('Less than 30 hrs/week')}
                  </option>
                  <option value="As needed">{translateAvailability('As needed')}</option>
                </select>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[#141816] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="rounded accent-[#006A4E]"
                />
                {t(
                  'ট্যালেন্ট ডিরেক্টরিতে আমার প্রোফাইল পাবলিক রাখুন যেন ক্লায়েন্টরা সরাসরি ইনভাইট করতে পারেন',
                  'List my profile publicly in Search Talent so clients can invite me directly'
                )}
              </label>

              {/* Profile Preview Summary */}
              <div className="bg-[#F6F7F5] border border-[#D8DFDA] rounded-lg p-5 space-y-2">
                <p className="text-xs font-medium text-[#00503A]">
                  {t('পাবলিশের জন্য প্রস্তুত', 'Ready to publish')}
                </p>
                <div className="flex items-baseline justify-between gap-4">
                  <p className="font-display text-base font-bold text-[#0A0C0B]">
                    {displayName || t('আপনার নাম', 'Your Name')}
                  </p>
                  <p className="font-mono text-sm font-semibold text-[#0A0C0B] tabular-nums">
                    {formatTaka(numericRate, { perHour: true })}
                  </p>
                </div>
                <p className="text-sm text-[#141816]">{title}</p>
                <p className="text-xs text-[#4A524D]">
                  {translateCategory(category)} · {translateSpecialty(specialty)} · {location} ·{' '}
                  {translateAvailability(availability)}
                </p>
                <p className="text-xs text-[#4A524D]">{skills.join(' · ')}</p>
              </div>
            </div>
          )}

          {/* Navigation Footer */}
          <div className="mt-8 pt-6 border-t border-[#D8DFDA] flex items-center justify-between gap-4">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0A0C0B] border border-[#D8DFDA] hover:bg-[#F3F8F5] rounded-lg cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                {t('পেছনে', 'Back')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('find-work')}
                className="text-sm font-medium text-[#4A524D] hover:text-[#0A0C0B] cursor-pointer"
              >
                {t('এখনকার মতো এড়িয়ে যান', 'Skip for now')}
              </button>
            )}

            {step < stepLabels.length - 1 ? (
              <button
                type="button"
                disabled={!canProceed()}
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-40 rounded-lg cursor-pointer"
              >
                {t('পরবর্তী ধাপ', 'Continue')}
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!canProceed() || publishing}
                onClick={() => void handlePublish()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#006A4E] hover:bg-[#00503A] disabled:opacity-40 rounded-lg cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                {publishing
                  ? t('পাবলিশ হচ্ছে...', 'Publishing...')
                  : user
                    ? t('ফ্রিল্যান্সার প্রোফাইল পাবলিশ করুন', 'Publish Freelancer Profile')
                    : t('সাইন ইন করে প্রোফাইল পাবলিশ করুন', 'Sign In & Publish Profile')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
