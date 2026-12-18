import type { Timestamp } from 'firebase/firestore';

export type WorkspaceRole = 'client' | 'freelancer';
export type ExperienceLevel = 'entry' | 'intermediate' | 'expert';
export type BudgetType = 'fixed' | 'hourly';
export type JobStatus = 'open' | 'in_progress' | 'closed';
export type ProposalStatus = 'submitted' | 'shortlisted' | 'hired' | 'declined' | 'withdrawn';
export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'revoked';
export type AvailabilityOption = 'More than 30 hrs/week' | 'Less than 30 hrs/week' | 'As needed';

export type AppRoute =
  | 'home'
  | 'login'
  | 'signup'
  | 'find-work'
  | 'job-detail'
  | 'search-talent'
  | 'freelancer-profile'
  | 'client-dashboard'
  | 'freelancer-dashboard'
  | 'messages'
  | 'invitations'
  | 'onboarding'
  | 'billing'
  | 'client-info'
  | 'super-admin'
  | 'contact';

export type VerificationStatus = 'unverified' | 'in_review' | 'verified' | 'rejected';
export type KycStepStatus = 'not_started' | 'completed' | 'verified' | 'rejected';
export type KycIdDocumentType =
  | 'smart_nid'
  | 'nid'
  | 'passport'
  | 'driving_license'
  | 'trade_license';
export type KycAddressDocumentType =
  | 'utility_bill'
  | 'bank_statement'
  | 'rental_deed'
  | 'trade_license';

export interface KycVerificationRecord {
  ownerId: string;
  role: WorkspaceRole;
  displayName: string;
  status: VerificationStatus;
  progress: number; // 0 to 100
  // Step 1: 2026–2027 Biometric Face Detection & Liveness
  faceStepStatus: KycStepStatus;
  faceLivenessScore: number; // 0 to 100
  faceMethod: 'webcam_liveness' | 'selfie_upload' | '';
  faceSnapshotUrl: string;
  faceCapturedAt: string;
  // Step 2: Government ID Card Verification
  idStepStatus: KycStepStatus;
  idDocumentType: KycIdDocumentType;
  idLegalName: string;
  idDocumentNumberMasked: string;
  idDateOfBirth: string;
  idFrontImageUrl: string;
  idBackImageUrl: string;
  idOcrConfidence: number; // 0 to 100
  // Step 3: Address Verification
  addressStepStatus: KycStepStatus;
  addressDocumentType: KycAddressDocumentType;
  addressLine: string;
  addressCity: string;
  addressPostalCode: string;
  addressCountry: string;
  addressGpsVerified: boolean;
  addressCoordinates: string;
  addressProofImageUrl: string;
  // Audit / Review
  submissionId: string;
  reviewNote: string;
  submittedAt?: Timestamp;
  verifiedAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PublicVerificationBadge {
  userId: string;
  role: WorkspaceRole;
  status: VerificationStatus;
  progress: number;
  faceVerified: boolean;
  idVerified: boolean;
  addressVerified: boolean;
  updatedAt?: Timestamp;
}

export const SCHEMA_LIMITS = {
  DISPLAY_NAME_MAX: 120,
  JOB_TITLE_MIN: 5,
  JOB_TITLE_MAX: 160,
  JOB_DESC_MIN: 20,
  JOB_DESC_MAX: 4000,
  PROFILE_TITLE_MIN: 3,
  PROFILE_TITLE_MAX: 140,
  PROFILE_OVERVIEW_MIN: 20,
  PROFILE_OVERVIEW_MAX: 2500,
  COVER_LETTER_MIN: 20,
  COVER_LETTER_MAX: 3000,
  INVITE_MSG_MIN: 10,
  INVITE_MSG_MAX: 1500,
  CHAT_MSG_MAX: 2000,
  MAX_SKILLS: 10,
  SKILL_MAX_LEN: 40,
  RATE_MIN: 100,
  RATE_MAX: 250000,
  HOURLY_BUDGET_MIN: 100,
  FIXED_BUDGET_MIN: 500,
  BUDGET_MAX: 50000000,
} as const;

export interface UserAccount {
  ownerId: string;
  displayName: string;
  activeRole: WorkspaceRole;
  onboardingCompleted: boolean;
  savedJobIds: string[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PrivateAccountInfo {
  ownerId: string;
  companyName: string;
  industry: string;
  companySize: string;
  website: string;
  contactEmail: string;
  contactPhone: string;
  streetAddress: string;
  city: string;
  country: string;
  timezone: string;
  updatedAt?: Timestamp;
}

export interface PaymentMethod {
  id: string;
  ownerId: string;
  methodType: 'mfs' | 'bank' | 'card' | 'ach' | 'wire';
  purpose: 'billing' | 'payout';
  label: string;
  brand: string;
  last4: string;
  expiry: string;
  isDefault: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WorkHistoryItem {
  id: string;
  title: string;
  client: string;
  dateRange: string;
  rating: number;
  hoursWorked?: number;
  hourlyRate?: number;
  billingType?: BudgetType;
  earnedAmount?: number;
  earnings: string;
  feedback: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  imageUrl?: string;
}

export interface ChatConversation {
  id: string;
  participantIds: string[];
  participantNames: Record<string, string>;
  participantRoles: Record<string, string>;
  participantAvatars: Record<string, string>;
  jobTitle: string;
  lastMessageText: string;
  lastSenderId: string;
  unreadBy: string[];
  personalNotes?: Record<string, string>;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  attachmentName?: string;
  createdAt?: Timestamp;
}

export type NotificationKind = 'message' | 'proposal' | 'invitation' | 'system';

export interface AppNotification {
  id: string;
  ownerId: string;
  kind: NotificationKind;
  title: string;
  body: string;
  route: AppRoute;
  targetId: string;
  isRead: boolean;
  createdAt?: Timestamp;
}

export interface FreelancerProfile {
  id: string;
  ownerId: string;
  displayName: string;
  title: string;
  overview: string;
  category: string;
  specialty: string;
  experienceLevel: ExperienceLevel;
  hourlyRate: number;
  skills: string[];
  location: string;
  availability: AvailabilityOption;
  goal: string;
  avatarUrl: string;
  isPublic: boolean;
  isCatalog?: boolean;
  jobSuccess?: number;
  totalEarned?: string;
  totalJobs?: number;
  languages?: string[];
  workHistory?: WorkHistoryItem[];
  portfolio?: PortfolioItem[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface JobPosting {
  id: string;
  clientId: string;
  clientName: string;
  clientLocation: string;
  title: string;
  description: string;
  category: string;
  budgetType: BudgetType;
  budgetMin: number;
  budgetMax: number;
  experienceLevel: ExperienceLevel;
  duration: string;
  skills: string[];
  status: JobStatus;
  isPublic: boolean;
  isCatalog?: boolean;
  postedLabel?: string;
  proposalsCount?: number;
  paymentVerified?: boolean;
  clientTotalSpent?: string;
  clientHireRate?: string;
  deliverables?: string[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Proposal {
  id: string;
  jobId: string;
  jobTitle: string;
  clientId: string;
  clientName?: string;
  freelancerId: string;
  freelancerName: string;
  bidAmount: number;
  bidType: BudgetType;
  estimatedDuration: string;
  coverLetter: string;
  status: ProposalStatus;
  isCatalogApplication?: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Invitation {
  id: string;
  clientId: string;
  clientName: string;
  inviteType: 'platform' | 'byo';
  freelancerId: string;
  recipientName: string;
  recipientEmail: string;
  jobTitle: string;
  message: string;
  status: InvitationStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type AnnouncementTone = 'info' | 'warning';

export interface PlatformSettings {
  platformFeePercent: number;
  byoFeePercent: number;
  allowNewSignups: boolean;
  allowJobPostings: boolean;
  maintenanceBanner: string;
  announcementTone: AnnouncementTone;
  supportContactLabel: string;
  supportContactNumber: string;
  supportContactNote: string;
  updatedBy?: string;
  updatedAt?: Timestamp;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  platformFeePercent: 10,
  byoFeePercent: 0,
  allowNewSignups: true,
  allowJobPostings: true,
  maintenanceBanner: '',
  announcementTone: 'info',
  supportContactLabel: 'হোয়াটসঅ্যাপ / সাপোর্ট নম্বর',
  supportContactNumber: '+880 1700-000000',
  supportContactNote: 'যেকোনো সমস্যা বা প্রজেক্ট সহায়তার জন্য আমাদের সাথে সরাসরি যোগাযোগ করুন।',
};

export interface AdminMember {
  uid: string;
  displayName: string;
  addedBy: string;
  createdAt?: Timestamp;
}

export interface AdminUserRecord extends UserAccount {
  id: string;
}

export interface AdminOverviewData {
  users: AdminUserRecord[];
  jobs: JobPosting[];
  freelancers: FreelancerProfile[];
  proposals: Proposal[];
  invitations: Invitation[];
  admins: AdminMember[];
  kycVerifications: KycVerificationRecord[];
}
