import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { CATALOG_FREELANCERS, CATALOG_JOBS, HERO_FREELANCER_MOSAIC } from '../data/catalog';
import {
  DEFAULT_PLATFORM_SETTINGS,
  SCHEMA_LIMITS,
  type AdminMember,
  type AdminOverviewData,
  type AdminUserRecord,
  type AnnouncementTone,
  type AppNotification,
  type AvailabilityOption,
  type BudgetType,
  type ChatConversation,
  type ChatMessage,
  type ExperienceLevel,
  type FreelancerProfile,
  type Invitation,
  type InvitationStatus,
  type JobPosting,
  type JobStatus,
  type KycAddressDocumentType,
  type KycIdDocumentType,
  type KycStepStatus,
  type KycVerificationRecord,
  type PaymentMethod,
  type PlatformSettings,
  type PrivateAccountInfo,
  type Proposal,
  type ProposalStatus,
  type PublicVerificationBadge,
  type UserAccount,
  type VerificationStatus,
  type WorkspaceRole,
} from '../types/marketplace';

export const SUPER_ADMIN_EMAIL = 'mdnowshad.pt23@gmail.com';

const CATALOG_VERIFICATION_BADGES: Record<string, PublicVerificationBadge> = {
  cat_fl_maya: {
    userId: 'cat_fl_maya',
    role: 'freelancer',
    status: 'verified',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_fl_marcus: {
    userId: 'cat_fl_marcus',
    role: 'freelancer',
    status: 'verified',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_fl_priya: {
    userId: 'cat_fl_priya',
    role: 'freelancer',
    status: 'verified',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_fl_david: {
    userId: 'cat_fl_david',
    role: 'freelancer',
    status: 'verified',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_fl_tasnim: {
    userId: 'cat_fl_tasnim',
    role: 'freelancer',
    status: 'verified',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_fl_claire: {
    userId: 'cat_fl_claire',
    role: 'freelancer',
    status: 'in_review',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_fl_soren: {
    userId: 'cat_fl_soren',
    role: 'freelancer',
    status: 'unverified',
    progress: 33,
    faceVerified: true,
    idVerified: false,
    addressVerified: false,
  },
  cat_client_1: {
    userId: 'cat_client_1',
    role: 'client',
    status: 'verified',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_client_2: {
    userId: 'cat_client_2',
    role: 'client',
    status: 'verified',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_client_3: {
    userId: 'cat_client_3',
    role: 'client',
    status: 'verified',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_client_4: {
    userId: 'cat_client_4',
    role: 'client',
    status: 'in_review',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
  cat_client_5: {
    userId: 'cat_client_5',
    role: 'client',
    status: 'verified',
    progress: 100,
    faceVerified: true,
    idVerified: true,
    addressVerified: true,
  },
};

export interface SaveKycVerificationInput {
  role: WorkspaceRole;
  displayName: string;
  faceStepStatus: KycStepStatus;
  faceLivenessScore: number;
  faceMethod: 'webcam_liveness' | 'selfie_upload' | '';
  faceSnapshotUrl: string;
  faceCapturedAt: string;
  idStepStatus: KycStepStatus;
  idDocumentType: KycIdDocumentType;
  idLegalName: string;
  idDocumentNumberMasked: string;
  idDateOfBirth: string;
  idFrontImageUrl: string;
  idBackImageUrl: string;
  idOcrConfidence: number;
  addressStepStatus: KycStepStatus;
  addressDocumentType: KycAddressDocumentType;
  addressLine: string;
  addressCity: string;
  addressPostalCode: string;
  addressCountry: string;
  addressGpsVerified: boolean;
  addressCoordinates: string;
  addressProofImageUrl: string;
}

function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

export interface CreateJobInput {
  title: string;
  description: string;
  category: string;
  budgetType: BudgetType;
  budgetMin: number;
  budgetMax: number;
  experienceLevel: ExperienceLevel;
  duration: string;
  skills: string[];
  clientLocation: string;
}

export interface SubmitProposalInput {
  bidAmount: number;
  estimatedDuration: string;
  coverLetter: string;
}

export interface SendInvitationInput {
  inviteType: 'platform' | 'byo';
  freelancerId?: string;
  recipientName: string;
  recipientEmail: string;
  jobTitle: string;
  message: string;
}

export interface SaveFreelancerInput {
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
  avatarUrl?: string;
  isPublic: boolean;
}

export interface SavePrivateAccountInput {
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
}

export interface AddPaymentMethodInput {
  methodType: 'mfs' | 'bank' | 'card' | 'ach' | 'wire';
  purpose: 'billing' | 'payout';
  label: string;
  brand: string;
  last4: string;
  expiry: string;
  isDefault: boolean;
}

export interface SavePlatformSettingsInput {
  platformFeePercent: number;
  byoFeePercent: number;
  allowNewSignups: boolean;
  allowJobPostings: boolean;
  maintenanceBanner: string;
  announcementTone: AnnouncementTone;
  supportContactLabel: string;
  supportContactNumber: string;
  supportContactNote: string;
}

export interface StartConversationInput {
  otherUserId: string;
  otherUserName: string;
  otherUserRole: string;
  otherUserAvatar?: string;
  jobTitle: string;
  initialMessage?: string;
}

interface MarketplaceContextValue {
  authReady: boolean;
  user: User | null;
  account: UserAccount | null;
  privateInfo: PrivateAccountInfo | null;
  myFreelancerProfile: FreelancerProfile | null;
  myKycVerification: KycVerificationRecord | null;
  verificationBadgesByUserId: Record<string, PublicVerificationBadge>;
  getVerificationBadge: (userId?: string, roleHint?: WorkspaceRole) => PublicVerificationBadge;
  activeRole: WorkspaceRole;
  isAdmin: boolean;
  adminChecked: boolean;
  platformSettings: PlatformSettings;
  allJobs: JobPosting[];
  myClientJobs: JobPosting[];
  allFreelancers: FreelancerProfile[];
  mySubmittedProposals: Proposal[];
  incomingClientProposals: Proposal[];
  sentInvitations: Invitation[];
  receivedInvitations: Invitation[];
  paymentMethods: PaymentMethod[];
  conversations: ChatConversation[];
  unreadMessagesCount: number;
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  savedJobIds: string[];
  loadingPublic: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (tone: ToastMessage['tone'], text: string) => void;
  signInWithGoogle: () => Promise<boolean>;
  signUpWithEmail: (input: {
    displayName: string;
    email: string;
    password: string;
    role: WorkspaceRole;
  }) => Promise<{ ok: boolean; error?: string }>;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<void>;
  refreshEmailVerification: () => Promise<boolean>;
  signOut: () => Promise<void>;
  switchRole: (role: WorkspaceRole) => Promise<void>;
  toggleSaveJob: (jobId: string) => Promise<void>;
  createJob: (input: CreateJobInput) => Promise<string | null>;
  updateJobStatus: (jobId: string, status: JobStatus) => Promise<void>;
  submitProposal: (job: JobPosting, input: SubmitProposalInput) => Promise<boolean>;
  updateProposalStatus: (proposal: Proposal, status: ProposalStatus) => Promise<void>;
  sendInvitation: (input: SendInvitationInput) => Promise<boolean>;
  updateInvitationStatus: (invitationId: string, status: InvitationStatus) => Promise<void>;
  saveFreelancerProfile: (input: SaveFreelancerInput) => Promise<boolean>;
  savePrivateAccountInfo: (input: SavePrivateAccountInput) => Promise<boolean>;
  addPaymentMethod: (input: AddPaymentMethodInput) => Promise<boolean>;
  setDefaultPaymentMethod: (methodId: string) => Promise<void>;
  deletePaymentMethod: (methodId: string) => Promise<void>;
  startOrOpenConversation: (input: StartConversationInput) => Promise<string | null>;
  sendChatMessage: (
    conversationId: string,
    text: string,
    attachmentName?: string
  ) => Promise<boolean>;
  markConversationRead: (conversationId: string) => Promise<void>;
  saveConversationNote: (conversationId: string, note: string) => Promise<void>;
  subscribeConversationMessages: (
    conversationId: string,
    onMessages: (msgs: ChatMessage[]) => void
  ) => () => void;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshPublicMarketplace: () => Promise<void>;
  refreshPlatformSettings: () => Promise<void>;
  fetchAdminDashboardData: () => Promise<AdminOverviewData | null>;
  savePlatformSettings: (input: SavePlatformSettingsInput) => Promise<boolean>;
  adminUpdateJob: (jobId: string, status: JobStatus, isPublic: boolean) => Promise<boolean>;
  adminDeleteJob: (jobId: string) => Promise<boolean>;
  adminUpdateFreelancer: (
    freelancerId: string,
    updates: { isPublic?: boolean; hourlyRate?: number; availability?: AvailabilityOption }
  ) => Promise<boolean>;
  adminDeleteFreelancer: (freelancerId: string) => Promise<boolean>;
  adminUpdateProposalStatus: (proposalId: string, status: ProposalStatus) => Promise<boolean>;
  adminDeleteProposal: (proposalId: string) => Promise<boolean>;
  adminUpdateInvitationStatus: (invitationId: string, status: InvitationStatus) => Promise<boolean>;
  adminDeleteInvitation: (invitationId: string) => Promise<boolean>;
  adminUpdateUserRole: (userId: string, activeRole: WorkspaceRole) => Promise<boolean>;
  adminAddDelegatedAdmin: (targetUid: string, displayName: string) => Promise<boolean>;
  adminRemoveDelegatedAdmin: (targetUid: string) => Promise<boolean>;
  saveKycVerification: (
    input: SaveKycVerificationInput,
    mode: 'draft' | 'submit'
  ) => Promise<boolean>;
  adminReviewKycVerification: (
    targetUserId: string,
    status: VerificationStatus,
    reviewNote: string
  ) => Promise<boolean>;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [privateInfo, setPrivateInfo] = useState<PrivateAccountInfo | null>(null);
  const [myFreelancerProfile, setMyFreelancerProfile] = useState<FreelancerProfile | null>(null);
  const [myKycVerification, setMyKycVerification] = useState<KycVerificationRecord | null>(null);
  const [publicBadges, setPublicBadges] = useState<Record<string, PublicVerificationBadge>>({});
  const [guestRole, setGuestRole] = useState<WorkspaceRole>('client');
  const [guestSavedIds, setGuestSavedIds] = useState<string[]>([]);

  const [publicJobs, setPublicJobs] = useState<JobPosting[]>([]);
  const [publicFreelancers, setPublicFreelancers] = useState<FreelancerProfile[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);

  const [myClientJobs, setMyClientJobs] = useState<JobPosting[]>([]);
  const [liveProposalsSent, setLiveProposalsSent] = useState<Proposal[]>([]);
  const [catalogApplications, setCatalogApplications] = useState<Proposal[]>([]);
  const [incomingClientProposals, setIncomingClientProposals] = useState<Proposal[]>([]);
  const [sentInvitations, setSentInvitations] = useState<Invitation[]>([]);
  const [receivedInvitations, setReceivedInvitations] = useState<Invitation[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [storedNotifications, setStoredNotifications] = useState<AppNotification[]>([]);
  const [dismissedLiveNotifIds, setDismissedLiveNotifIds] = useState<string[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [isDelegatedAdmin, setIsDelegatedAdmin] = useState(false);
  const [adminChecked, setAdminChecked] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    const id = generateSafeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshPublicMarketplace = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const jobsSnap = await getDocs(
        query(collection(db, 'jobs'), where('isPublic', '==', true), limit(50))
      );
      const fetchedJobs: JobPosting[] = jobsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<JobPosting, 'id'>),
      }));
      setPublicJobs(fetchedJobs);
    } catch (error) {
      console.error('Could not fetch public jobs:', error);
    }

    try {
      const freelancersSnap = await getDocs(
        query(collection(db, 'freelancers'), where('isPublic', '==', true), limit(50))
      );
      const fetchedFreelancers: FreelancerProfile[] = freelancersSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FreelancerProfile, 'id'>),
      }));
      setPublicFreelancers(fetchedFreelancers);
    } catch (error) {
      console.error('Could not fetch public freelancers:', error);
    }

    try {
      const badgesSnap = await getDocs(query(collection(db, 'verificationBadges'), limit(120)));
      const map: Record<string, PublicVerificationBadge> = {};
      for (const d of badgesSnap.docs) {
        map[d.id] = d.data() as PublicVerificationBadge;
      }
      setPublicBadges(map);
    } catch (error) {
      console.warn('Could not fetch verification badges:', error);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  const refreshPlatformSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'platformSettings', 'global'));
      if (snap.exists()) {
        const raw = snap.data() as Partial<PlatformSettings>;
        setPlatformSettings({
          platformFeePercent:
            typeof raw.platformFeePercent === 'number'
              ? raw.platformFeePercent
              : DEFAULT_PLATFORM_SETTINGS.platformFeePercent,
          byoFeePercent:
            typeof raw.byoFeePercent === 'number'
              ? raw.byoFeePercent
              : DEFAULT_PLATFORM_SETTINGS.byoFeePercent,
          allowNewSignups:
            typeof raw.allowNewSignups === 'boolean'
              ? raw.allowNewSignups
              : DEFAULT_PLATFORM_SETTINGS.allowNewSignups,
          allowJobPostings:
            typeof raw.allowJobPostings === 'boolean'
              ? raw.allowJobPostings
              : DEFAULT_PLATFORM_SETTINGS.allowJobPostings,
          maintenanceBanner:
            typeof raw.maintenanceBanner === 'string' ? raw.maintenanceBanner : '',
          announcementTone: raw.announcementTone === 'warning' ? 'warning' : 'info',
          supportContactLabel:
            typeof raw.supportContactLabel === 'string' && raw.supportContactLabel.trim()
              ? raw.supportContactLabel
              : DEFAULT_PLATFORM_SETTINGS.supportContactLabel,
          supportContactNumber:
            typeof raw.supportContactNumber === 'string' && raw.supportContactNumber.trim()
              ? raw.supportContactNumber
              : DEFAULT_PLATFORM_SETTINGS.supportContactNumber,
          supportContactNote:
            typeof raw.supportContactNote === 'string' && raw.supportContactNote.trim()
              ? raw.supportContactNote
              : DEFAULT_PLATFORM_SETTINGS.supportContactNote,
          updatedBy: raw.updatedBy,
          updatedAt: raw.updatedAt,
        });
      }
    } catch (error) {
      console.error('Could not load global platform settings:', error);
    }
  }, []);

  useEffect(() => {
    void refreshPublicMarketplace();
    void refreshPlatformSettings();
  }, [refreshPublicMarketplace, refreshPlatformSettings]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setAccount(null);
        setPrivateInfo(null);
        setMyFreelancerProfile(null);
        setMyClientJobs([]);
        setLiveProposalsSent([]);
        setCatalogApplications([]);
        setIncomingClientProposals([]);
        setSentInvitations([]);
        setReceivedInvitations([]);
        setPaymentMethods([]);
        setConversations([]);
        setStoredNotifications([]);
        setDismissedLiveNotifIds([]);
        setIsDelegatedAdmin(false);
        setAdminChecked(true);
      }
    });
    return unsub;
  }, []);

  // Resolve Super Admin / Delegated Admin status cleanly
  const isBootstrappedSuperAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === SUPER_ADMIN_EMAIL
  );
  const isAdmin = isBootstrappedSuperAdmin || (Boolean(user?.emailVerified) && isDelegatedAdmin);

  useEffect(() => {
    if (!authReady) return;
    if (!user || !user.emailVerified) {
      setIsDelegatedAdmin(false);
      setAdminChecked(true);
      return;
    }
    if (isBootstrappedSuperAdmin) {
      setAdminChecked(true);
      return;
    }
    let cancelled = false;
    setAdminChecked(false);
    const checkDelegatedAdmin = async () => {
      try {
        const snap = await getDoc(doc(db, 'admins', user.uid));
        if (!cancelled) {
          setIsDelegatedAdmin(snap.exists());
          setAdminChecked(true);
        }
      } catch {
        if (!cancelled) {
          setIsDelegatedAdmin(false);
          setAdminChecked(true);
        }
      }
    };
    void checkDelegatedAdmin();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, isBootstrappedSuperAdmin]);

  // Ensure user account doc exists once authenticated & hydrate user-scoped data
  const uid = user?.uid;
  const emailVerified = Boolean(user?.emailVerified);
  useEffect(() => {
    if (!authReady || !uid || !user) return;

    let cancelled = false;

    const bootstrapUserDoc = async () => {
      const userPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);
      try {
        const snap = await getDoc(userRef);
        if (cancelled) return;
        if (snap.exists()) {
          setAccount(snap.data() as UserAccount);
        } else if (emailVerified) {
          const initialName = clampStr(
            user.displayName || user.email?.split('@')[0] || 'DownWorksUp Member',
            SCHEMA_LIMITS.DISPLAY_NAME_MAX
          );
          const payload = {
            ownerId: uid,
            displayName: initialName,
            activeRole: guestRole,
            onboardingCompleted: false,
            savedJobIds: guestSavedIds.slice(0, 50),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, payload);
          if (!cancelled) {
            setAccount({
              ownerId: uid,
              displayName: initialName,
              activeRole: guestRole,
              onboardingCompleted: false,
              savedJobIds: guestSavedIds.slice(0, 50),
            });
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }

      // Load private account info (one-time get)
      try {
        const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'account'));
        if (!cancelled && privSnap.exists()) {
          setPrivateInfo(privSnap.data() as PrivateAccountInfo);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${uid}/private/account`);
      }

      // Load user's own freelancer profile if published
      try {
        const flSnap = await getDoc(doc(db, 'freelancers', uid));
        if (!cancelled && flSnap.exists()) {
          setMyFreelancerProfile({
            id: flSnap.id,
            ...(flSnap.data() as Omit<FreelancerProfile, 'id'>),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `freelancers/${uid}`);
      }

      // Idempotently ensure a welcome direct conversation & notification exist for verified users
      if (emailVerified) {
        const welcomeConvId = `welcome_${uid}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
        const welcomeConvRef = doc(db, 'conversations', welcomeConvId);
        try {
          const convSnap = await getDoc(welcomeConvRef);
          if (!cancelled && !convSnap.exists()) {
            const memberName = clampStr(
              user.displayName || user.email?.split('@')[0] || 'DownWorksUp Member',
              SCHEMA_LIMITS.DISPLAY_NAME_MAX
            );
            const welcomeBody =
              'DownWorksUp-এ স্বাগতম! আপনার প্রজেক্ট, প্রস্তাবনা বা পেমেন্ট সংক্রান্ত যেকোনো প্রশ্নে এখানে সরাসরি মেসেজ করুন।';
            await setDoc(welcomeConvRef, {
              participantIds: [uid, 'downworksup_support'],
              participantNames: {
                [uid]: memberName,
                downworksup_support: 'DownWorksUp Support',
              },
              participantRoles: {
                [uid]: guestRole === 'freelancer' ? 'Freelancer' : 'Client',
                downworksup_support: 'Marketplace Onboarding & Escrow Desk',
              },
              participantAvatars: {
                [uid]: '',
                downworksup_support: '/src/assets/images/avatar_freelancer_maya_1797471149305.jpg',
              },
              jobTitle: 'DownWorksUp অ্যাকাউন্ট সহায়তা ও স্বাগতম বার্তা',
              lastMessageText: welcomeBody,
              lastSenderId: 'downworksup_support',
              unreadBy: [uid],
              personalNotes: {},
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'conversations', welcomeConvId, 'messages', 'msg_welcome_1'), {
              senderId: 'downworksup_support',
              senderName: 'DownWorksUp Support',
              text: welcomeBody,
              attachmentName: '',
              createdAt: serverTimestamp(),
            });
          }
        } catch (error) {
          console.warn('Welcome conversation check skipped:', error);
        }

        const welcomeNotifId = `notif_welcome_${uid}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
        const welcomeNotifRef = doc(db, 'users', uid, 'notifications', welcomeNotifId);
        try {
          const notifSnap = await getDoc(welcomeNotifRef);
          if (!cancelled && !notifSnap.exists()) {
            await setDoc(welcomeNotifRef, {
              ownerId: uid,
              kind: 'system',
              title: 'DownWorksUp-এ স্বাগতম!',
              body: 'আপনার অ্যাকাউন্ট সক্রিয় হয়েছে। সরাসরি মেসেজ ও প্রজেক্ট আপডেট এখানে দেখতে পাবেন।',
              route: 'messages',
              targetId: welcomeConvId,
              isRead: false,
              createdAt: serverTimestamp(),
            });
          }
        } catch (error) {
          console.warn('Welcome notification check skipped:', error);
        }
      }
    };

    void bootstrapUserDoc();

    // Live listeners strictly scoped to authenticated uid & bounded with limit(50)
    const unsubClientJobs = onSnapshot(
      query(collection(db, 'jobs'), where('clientId', '==', uid), limit(50)),
      (snap) => {
        setMyClientJobs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobPosting, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'jobs')
    );

    const unsubSentProposals = onSnapshot(
      query(collection(db, 'proposals'), where('freelancerId', '==', uid), limit(50)),
      (snap) => {
        setLiveProposalsSent(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Proposal, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'proposals')
    );

    const unsubCatalogApps = onSnapshot(
      query(
        collection(db, 'users', uid, 'applications'),
        where('ownerId', '==', uid),
        limit(50)
      ),
      (snap) => {
        setCatalogApplications(
          snap.docs.map((d) => {
            const raw = d.data() as {
              ownerId: string;
              jobId: string;
              jobTitle: string;
              clientName: string;
              bidAmount: number;
              bidType: BudgetType;
              estimatedDuration: string;
              coverLetter: string;
              status: 'submitted' | 'withdrawn';
              createdAt?: Proposal['createdAt'];
              updatedAt?: Proposal['updatedAt'];
            };
            return {
              id: d.id,
              jobId: raw.jobId,
              jobTitle: raw.jobTitle,
              clientId: 'catalog',
              clientName: raw.clientName,
              freelancerId: raw.ownerId,
              freelancerName: user.displayName || 'You',
              bidAmount: raw.bidAmount,
              bidType: raw.bidType,
              estimatedDuration: raw.estimatedDuration,
              coverLetter: raw.coverLetter,
              status: raw.status,
              isCatalogApplication: true,
              createdAt: raw.createdAt,
              updatedAt: raw.updatedAt,
            };
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/applications`)
    );

    const unsubClientProposals = onSnapshot(
      query(collection(db, 'proposals'), where('clientId', '==', uid), limit(50)),
      (snap) => {
        setIncomingClientProposals(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Proposal, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'proposals')
    );

    const unsubSentInvites = onSnapshot(
      query(collection(db, 'invitations'), where('clientId', '==', uid), limit(50)),
      (snap) => {
        setSentInvitations(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invitation, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'invitations')
    );

    const unsubReceivedInvites = onSnapshot(
      query(collection(db, 'invitations'), where('freelancerId', '==', uid), limit(50)),
      (snap) => {
        setReceivedInvitations(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Invitation, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'invitations')
    );

    const unsubPayments = onSnapshot(
      query(
        collection(db, 'users', uid, 'paymentMethods'),
        where('ownerId', '==', uid),
        limit(30)
      ),
      (snap) => {
        setPaymentMethods(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentMethod, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/paymentMethods`)
    );

    const unsubConversations = onSnapshot(
      query(
        collection(db, 'conversations'),
        where('participantIds', 'array-contains', uid),
        limit(50)
      ),
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatConversation, 'id'>),
        }));
        items.sort((a, b) => (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0));
        setConversations(items);
      },
      (error) => {
        console.warn('Conversations listener notice:', error);
      }
    );

    const unsubNotifications = onSnapshot(
      query(
        collection(db, 'users', uid, 'notifications'),
        where('ownerId', '==', uid),
        limit(30)
      ),
      (snap) => {
        const items = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AppNotification, 'id'>),
        }));
        items.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setStoredNotifications(items);
      },
      (error) => {
        console.warn('Notifications listener notice:', error);
      }
    );

    const unsubKyc = onSnapshot(
      doc(db, 'kycVerifications', uid),
      (snap) => {
        if (snap.exists()) {
          setMyKycVerification(snap.data() as KycVerificationRecord);
        } else {
          setMyKycVerification(null);
        }
      },
      (error) => {
        console.warn('KYC verification listener notice:', error);
      }
    );

    return () => {
      cancelled = true;
      unsubClientJobs();
      unsubSentProposals();
      unsubCatalogApps();
      unsubClientProposals();
      unsubSentInvites();
      unsubReceivedInvites();
      unsubPayments();
      unsubConversations();
      unsubNotifications();
      unsubKyc();
    };
  }, [authReady, uid, emailVerified]);

  const mapAuthError = (error: unknown): string => {
    const code = (error as { code?: string })?.code || '';
    switch (code) {
      case 'auth/email-already-in-use':
        return 'An account with this email already exists. Try logging in instead.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password should be at least 8 characters long.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password. Please check your credentials and try again.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/operation-not-allowed':
        return 'Email/Password sign-in is not yet enabled in Firebase Authentication. Enable Email/Password in Firebase Console or use Continue with Google.';
      default:
        return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
    }
  };

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('success', 'Signed in with Google.');
      return true;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        pushToast('error', 'Could not complete Google sign-in. Please try again.');
      }
      return false;
    }
  }, [pushToast]);

  const signUpWithEmail = useCallback(
    async (input: {
      displayName: string;
      email: string;
      password: string;
      role: WorkspaceRole;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!platformSettings.allowNewSignups) {
        const msg = 'New account registrations are currently paused by the site administrator.';
        pushToast('error', msg);
        return { ok: false, error: msg };
      }
      const cleanName = clampStr(input.displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
      const cleanEmail = input.email.trim();
      if (!cleanName) return { ok: false, error: 'Please enter your full name.' };
      if (input.password.length < 8) {
        return { ok: false, error: 'Password must be at least 8 characters.' };
      }

      setGuestRole(input.role);
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, input.password);
        await updateProfile(cred.user, { displayName: cleanName });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Verification email delivery may be rate-limited; user can resend from banner
        }
        setUser({ ...cred.user, displayName: cleanName } as User);
        pushToast(
          'success',
          'Account created. Check your inbox to verify your email and unlock publishing.'
        );
        return { ok: true };
      } catch (error) {
        const readable = mapAuthError(error);
        pushToast('error', readable);
        return { ok: false, error: readable };
      }
    },
    [platformSettings.allowNewSignups, pushToast]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        pushToast('success', 'Signed in to DownWorksUp.');
        return { ok: true };
      } catch (error) {
        const readable = mapAuthError(error);
        pushToast('error', readable);
        return { ok: false, error: readable };
      }
    },
    [pushToast]
  );

  const sendPasswordReset = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      const cleanEmail = email.trim();
      if (!cleanEmail) return { ok: false, error: 'Enter your email address first.' };
      try {
        await sendPasswordResetEmail(auth, cleanEmail);
        pushToast('success', `Password reset link sent to ${cleanEmail}.`);
        return { ok: true };
      } catch (error) {
        const readable = mapAuthError(error);
        pushToast('error', readable);
        return { ok: false, error: readable };
      }
    },
    [pushToast]
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      pushToast('success', `Verification email sent to ${auth.currentUser.email}.`);
    } catch (error) {
      pushToast('error', mapAuthError(error));
    }
  }, [pushToast]);

  const refreshEmailVerification = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const verified = Boolean(auth.currentUser.emailVerified);
      setUser(auth.currentUser ? ({ ...auth.currentUser } as User) : null);
      if (verified) {
        pushToast('success', 'Email verified! Your full workspace is now unlocked.');
      } else {
        pushToast('info', 'Email is not verified yet. Please click the link in your inbox.');
      }
      return verified;
    } catch (error) {
      pushToast('error', mapAuthError(error));
      return false;
    }
  }, [pushToast]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    pushToast('info', 'Signed out of DownWorksUp.');
  }, [pushToast]);

  const activeRole: WorkspaceRole = account?.activeRole ?? guestRole;
  const savedJobIds: string[] = account?.savedJobIds ?? guestSavedIds;

  const switchRole = useCallback(
    async (role: WorkspaceRole) => {
      setGuestRole(role);
      if (!user) return;
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          activeRole: role,
          updatedAt: serverTimestamp(),
        });
        setAccount((prev) => (prev ? { ...prev, activeRole: role } : prev));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const toggleSaveJob = useCallback(
    async (jobId: string) => {
      const next = savedJobIds.includes(jobId)
        ? savedJobIds.filter((id) => id !== jobId)
        : [...savedJobIds, jobId].slice(0, 50);

      if (!user || !user.emailVerified) {
        setGuestSavedIds(next);
        pushToast(
          'info',
          next.includes(jobId) ? 'Saved job for this session.' : 'Removed from saved jobs.'
        );
        return;
      }

      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          savedJobIds: next,
          updatedAt: serverTimestamp(),
        });
        setAccount((prev) => (prev ? { ...prev, savedJobIds: next } : prev));
        pushToast(
          'success',
          next.includes(jobId) ? 'Job added to Saved Jobs.' : 'Removed from Saved Jobs.'
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, savedJobIds, pushToast]
  );

  const createJob = useCallback(
    async (input: CreateJobInput): Promise<string | null> => {
      if (!user) {
        pushToast('error', 'Please log in or sign up to post a job.');
        return null;
      }
      if (!user.emailVerified) {
        pushToast('error', 'Please verify your email address first using the banner at the top.');
        return null;
      }
      if (!platformSettings.allowJobPostings && !isAdmin) {
        pushToast('error', 'New job postings are currently paused by the platform administrator.');
        return null;
      }
      const title = clampStr(input.title, SCHEMA_LIMITS.JOB_TITLE_MAX);
      const description = clampStr(input.description, SCHEMA_LIMITS.JOB_DESC_MAX);
      const skills = input.skills
        .map((s) => clampStr(s, SCHEMA_LIMITS.SKILL_MAX_LEN))
        .filter(Boolean)
        .slice(0, SCHEMA_LIMITS.MAX_SKILLS);

      if (title.length < SCHEMA_LIMITS.JOB_TITLE_MIN) {
        pushToast('error', 'Job title must be at least 5 characters.');
        return null;
      }
      if (description.length < SCHEMA_LIMITS.JOB_DESC_MIN) {
        pushToast('error', 'Please add a project description of at least 20 characters.');
        return null;
      }
      if (skills.length === 0) {
        pushToast('error', 'Add at least one required skill.');
        return null;
      }
      const rawBudgetMin = Number(input.budgetMin) || 0;
      if (input.budgetType === 'fixed' && rawBudgetMin < SCHEMA_LIMITS.FIXED_BUDGET_MIN) {
        pushToast(
          'error',
          'ফিক্সড-প্রাইস কাজের ন্যূনতম বাজেট ৫০০ টাকা (৳500) হতে হবে। / Minimum fixed-price amount is ৳500.'
        );
        return null;
      }
      if (input.budgetType === 'hourly' && rawBudgetMin < SCHEMA_LIMITS.HOURLY_BUDGET_MIN) {
        pushToast(
          'error',
          'ঘণ্টাভিত্তিক কাজের ন্যূনতম রেট ১০০ টাকা (৳100/ঘণ্টা) হতে হবে। / Minimum hourly rate is ৳100/hr.'
        );
        return null;
      }
      const minAllowed =
        input.budgetType === 'fixed'
          ? SCHEMA_LIMITS.FIXED_BUDGET_MIN
          : SCHEMA_LIMITS.HOURLY_BUDGET_MIN;
      const budgetMin = Math.max(
        minAllowed,
        Math.min(SCHEMA_LIMITS.BUDGET_MAX, rawBudgetMin || minAllowed)
      );
      const budgetMax = Math.max(
        budgetMin,
        Math.min(SCHEMA_LIMITS.BUDGET_MAX, Number(input.budgetMax) || budgetMin)
      );

      const jobId = generateSafeId('job');
      const path = `jobs/${jobId}`;
      const clientName = clampStr(
        privateInfo?.companyName || account?.displayName || user.displayName || 'Client Organization',
        SCHEMA_LIMITS.DISPLAY_NAME_MAX
      );
      const clientLocation = clampStr(
        input.clientLocation ||
          (privateInfo?.city && privateInfo?.country
            ? `${privateInfo.city}, ${privateInfo.country}`
            : 'United States'),
        100
      );

      try {
        await setDoc(doc(db, 'jobs', jobId), {
          clientId: user.uid,
          clientName,
          clientLocation,
          title,
          description,
          category: clampStr(input.category, 80),
          budgetType: input.budgetType,
          budgetMin,
          budgetMax,
          experienceLevel: input.experienceLevel,
          duration: clampStr(input.duration, 80),
          skills,
          status: 'open',
          isPublic: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast('success', 'Job posted live to the marketplace.');
        void refreshPublicMarketplace();
        return jobId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, privateInfo, account, platformSettings.allowJobPostings, isAdmin, pushToast, refreshPublicMarketplace]
  );

  const updateJobStatus = useCallback(
    async (jobId: string, status: JobStatus) => {
      if (!user) return;
      const path = `jobs/${jobId}`;
      try {
        await updateDoc(doc(db, 'jobs', jobId), {
          status,
          isPublic: status === 'open',
          updatedAt: serverTimestamp(),
        });
        pushToast('success', `Job status updated to ${status.replace('_', ' ')}.`);
        void refreshPublicMarketplace();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, pushToast, refreshPublicMarketplace]
  );

  const submitProposal = useCallback(
    async (job: JobPosting, input: SubmitProposalInput): Promise<boolean> => {
      if (!user) {
        pushToast('error', 'Please log in or sign up to submit a proposal.');
        return false;
      }
      if (!user.emailVerified) {
        pushToast('error', 'Please verify your email address first using the banner at the top.');
        return false;
      }
      const coverLetter = clampStr(input.coverLetter, SCHEMA_LIMITS.COVER_LETTER_MAX);
      if (coverLetter.length < SCHEMA_LIMITS.COVER_LETTER_MIN) {
        pushToast('error', 'Cover letter must be at least 20 characters.');
        return false;
      }
      const rawBid = Number(input.bidAmount) || 0;
      if (job.budgetType === 'fixed' && rawBid < SCHEMA_LIMITS.FIXED_BUDGET_MIN) {
        pushToast(
          'error',
          'ফিক্সড-প্রাইস প্রপোজালের ন্যূনতম পরিমাণ ৫০০ টাকা (৳500) হতে হবে। / Minimum fixed-price bid is ৳500.'
        );
        return false;
      }
      if (job.budgetType === 'hourly' && rawBid < SCHEMA_LIMITS.HOURLY_BUDGET_MIN) {
        pushToast(
          'error',
          'ঘণ্টাভিত্তিক প্রপোজালের ন্যূনতম রেট ১০০ টাকা (৳100/ঘণ্টা) হতে হবে। / Minimum hourly bid is ৳100/hr.'
        );
        return false;
      }
      const minBidAllowed =
        job.budgetType === 'fixed'
          ? SCHEMA_LIMITS.FIXED_BUDGET_MIN
          : SCHEMA_LIMITS.HOURLY_BUDGET_MIN;
      const bidAmount = Math.max(minBidAllowed, Math.min(SCHEMA_LIMITS.BUDGET_MAX, rawBid));
      if (bidAmount <= 0) {
        pushToast('error', 'Enter a valid bid amount.');
        return false;
      }

      if (job.isCatalog) {
        const appId = generateSafeId('app');
        const path = `users/${user.uid}/applications/${appId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'applications', appId), {
            ownerId: user.uid,
            jobId: job.id,
            jobTitle: clampStr(job.title, SCHEMA_LIMITS.JOB_TITLE_MAX),
            clientName: clampStr(job.clientName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
            bidAmount,
            bidType: job.budgetType,
            estimatedDuration: clampStr(input.estimatedDuration, 80),
            coverLetter,
            status: 'submitted',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          pushToast('success', 'Proposal submitted and saved to your account.');
          return true;
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }

      if (job.clientId === user.uid) {
        pushToast('error', 'You cannot submit a freelancer proposal to your own job posting.');
        return false;
      }

      const proposalId = generateSafeId('prop');
      const path = `proposals/${proposalId}`;
      try {
        await setDoc(doc(db, 'proposals', proposalId), {
          jobId: job.id,
          jobTitle: clampStr(job.title, SCHEMA_LIMITS.JOB_TITLE_MAX),
          clientId: job.clientId,
          freelancerId: user.uid,
          freelancerName: clampStr(
            myFreelancerProfile?.displayName || account?.displayName || user.displayName || 'Freelancer',
            SCHEMA_LIMITS.DISPLAY_NAME_MAX
          ),
          bidAmount,
          bidType: job.budgetType,
          estimatedDuration: clampStr(input.estimatedDuration, 80),
          coverLetter,
          status: 'submitted',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast('success', 'Proposal submitted to client.');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, myFreelancerProfile, account, pushToast]
  );

  const updateProposalStatus = useCallback(
    async (proposal: Proposal, status: ProposalStatus) => {
      if (!user) return;
      if (proposal.isCatalogApplication) {
        const path = `users/${user.uid}/applications/${proposal.id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'applications', proposal.id), {
            status: 'withdrawn',
            updatedAt: serverTimestamp(),
          });
          pushToast('info', 'Proposal withdrawn.');
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
        return;
      }

      const path = `proposals/${proposal.id}`;
      try {
        await updateDoc(doc(db, 'proposals', proposal.id), {
          status,
          updatedAt: serverTimestamp(),
        });
        pushToast('success', `Proposal marked as ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, pushToast]
  );

  const sendInvitation = useCallback(
    async (input: SendInvitationInput): Promise<boolean> => {
      if (!user) {
        pushToast('error', 'Please log in or sign up to send invitations.');
        return false;
      }
      if (!user.emailVerified) {
        pushToast('error', 'Please verify your email address first using the banner at the top.');
        return false;
      }
      const message = clampStr(input.message, SCHEMA_LIMITS.INVITE_MSG_MAX);
      if (message.length < SCHEMA_LIMITS.INVITE_MSG_MIN) {
        pushToast('error', 'Invitation message must be at least 10 characters.');
        return false;
      }
      const inviteId = generateSafeId('inv');
      const path = `invitations/${inviteId}`;
      const clientName = clampStr(
        privateInfo?.companyName || account?.displayName || user.displayName || 'Client Team',
        SCHEMA_LIMITS.DISPLAY_NAME_MAX
      );

      try {
        await setDoc(doc(db, 'invitations', inviteId), {
          clientId: user.uid,
          clientName,
          inviteType: input.inviteType,
          freelancerId: input.inviteType === 'platform' ? clampStr(input.freelancerId || '', 128) : '',
          recipientName: clampStr(input.recipientName, 120),
          recipientEmail: clampStr(input.recipientEmail, 160),
          jobTitle: clampStr(input.jobTitle, 160),
          message,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast('success', `Invitation sent to ${input.recipientName}.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, privateInfo, account, pushToast]
  );

  const updateInvitationStatus = useCallback(
    async (invitationId: string, status: InvitationStatus) => {
      if (!user) return;
      const path = `invitations/${invitationId}`;
      try {
        await updateDoc(doc(db, 'invitations', invitationId), {
          status,
          updatedAt: serverTimestamp(),
        });
        pushToast('success', `Invitation ${status}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, pushToast]
  );

  const saveFreelancerProfile = useCallback(
    async (input: SaveFreelancerInput): Promise<boolean> => {
      if (!user) {
        pushToast('error', 'Please log in or sign up to publish your freelancer profile.');
        return false;
      }
      if (!user.emailVerified) {
        pushToast('error', 'Please verify your email address first using the banner at the top.');
        return false;
      }
      const title = clampStr(input.title, SCHEMA_LIMITS.PROFILE_TITLE_MAX);
      const overview = clampStr(input.overview, SCHEMA_LIMITS.PROFILE_OVERVIEW_MAX);
      const skills = input.skills
        .map((s) => clampStr(s, SCHEMA_LIMITS.SKILL_MAX_LEN))
        .filter(Boolean)
        .slice(0, SCHEMA_LIMITS.MAX_SKILLS);
      const rawRate = Number(input.hourlyRate);
      if (!Number.isFinite(rawRate) || rawRate < SCHEMA_LIMITS.RATE_MIN) {
        pushToast(
          'error',
          'ঘণ্টাভিত্তিক রেট ন্যূনতম ১০০ টাকা (৳100/ঘণ্টা) হতে হবে। / Minimum hourly rate is ৳100/hr.'
        );
        return false;
      }
      const hourlyRate = Math.max(
        SCHEMA_LIMITS.RATE_MIN,
        Math.min(SCHEMA_LIMITS.RATE_MAX, rawRate)
      );

      if (title.length < SCHEMA_LIMITS.PROFILE_TITLE_MIN) {
        pushToast('error', 'Professional title must be at least 3 characters.');
        return false;
      }
      if (overview.length < SCHEMA_LIMITS.PROFILE_OVERVIEW_MIN) {
        pushToast('error', 'Profile overview must be at least 20 characters.');
        return false;
      }
      if (skills.length === 0) {
        pushToast('error', 'Select at least one skill.');
        return false;
      }

      const path = `freelancers/${user.uid}`;
      const docRef = doc(db, 'freelancers', user.uid);
      const baseFields = {
        displayName: clampStr(input.displayName || user.displayName || 'Freelancer', 120),
        title,
        overview,
        category: clampStr(input.category, 80),
        specialty: clampStr(input.specialty, 100),
        experienceLevel: input.experienceLevel,
        hourlyRate,
        skills,
        location: clampStr(input.location || 'Remote', 100),
        availability: input.availability,
        goal: clampStr(input.goal || '', 120),
        avatarUrl: clampStr(
          input.avatarUrl ||
            HERO_FREELANCER_MOSAIC[
              user.uid.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
                HERO_FREELANCER_MOSAIC.length
            ].imageUrl,
          300
        ),
        isPublic: input.isPublic,
        updatedAt: serverTimestamp(),
      };

      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          await updateDoc(docRef, baseFields);
        } else {
          await setDoc(docRef, {
            ownerId: user.uid,
            ...baseFields,
            createdAt: serverTimestamp(),
          });
        }

        await updateDoc(doc(db, 'users', user.uid), {
          onboardingCompleted: true,
          activeRole: 'freelancer',
          displayName: baseFields.displayName,
          updatedAt: serverTimestamp(),
        });

        setAccount((prev) =>
          prev
            ? {
                ...prev,
                onboardingCompleted: true,
                activeRole: 'freelancer',
                displayName: baseFields.displayName,
              }
            : prev
        );

        setMyFreelancerProfile({
          id: user.uid,
          ownerId: user.uid,
          displayName: baseFields.displayName,
          title: baseFields.title,
          overview: baseFields.overview,
          category: baseFields.category,
          specialty: baseFields.specialty,
          experienceLevel: baseFields.experienceLevel,
          hourlyRate: baseFields.hourlyRate,
          skills: baseFields.skills,
          location: baseFields.location,
          availability: baseFields.availability,
          goal: baseFields.goal,
          avatarUrl: baseFields.avatarUrl,
          isPublic: baseFields.isPublic,
        });

        pushToast('success', 'Freelancer profile published to DownWorksUp.');
        void refreshPublicMarketplace();
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, pushToast, refreshPublicMarketplace]
  );

  const savePrivateAccountInfo = useCallback(
    async (input: SavePrivateAccountInput): Promise<boolean> => {
      if (!user) {
        pushToast('error', 'Please log in or sign up to save account details.');
        return false;
      }
      if (!user.emailVerified) {
        pushToast('error', 'Please verify your email address first using the banner at the top.');
        return false;
      }
      const path = `users/${user.uid}/private/account`;
      const ref = doc(db, 'users', user.uid, 'private', 'account');
      const payload = {
        ownerId: user.uid,
        companyName: clampStr(input.companyName, 140),
        industry: clampStr(input.industry, 80),
        companySize: clampStr(input.companySize, 60),
        website: clampStr(input.website, 200),
        contactEmail: clampStr(input.contactEmail, 160),
        contactPhone: clampStr(input.contactPhone, 40),
        streetAddress: clampStr(input.streetAddress, 200),
        city: clampStr(input.city, 100),
        country: clampStr(input.country, 100),
        timezone: clampStr(input.timezone, 80),
        updatedAt: serverTimestamp(),
      };
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const { ownerId: _omit, ...updatable } = payload;
          await updateDoc(ref, updatable);
        } else {
          await setDoc(ref, payload);
        }
        setPrivateInfo({
          ...payload,
          updatedAt: undefined,
        });
        pushToast('success', 'Client & account details saved privately.');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, pushToast]
  );

  const addPaymentMethod = useCallback(
    async (input: AddPaymentMethodInput): Promise<boolean> => {
      if (!user) {
        pushToast('error', 'Please log in or sign up to manage billing methods.');
        return false;
      }
      if (!user.emailVerified) {
        pushToast('error', 'Please verify your email address first using the banner at the top.');
        return false;
      }
      const cleanLast4 = input.last4.replace(/\D/g, '').slice(-4);
      if (cleanLast4.length !== 4) {
        pushToast('error', 'Enter the last 4 digits of the card or bank account.');
        return false;
      }
      const methodId = generateSafeId('pm');
      const path = `users/${user.uid}/paymentMethods/${methodId}`;
      try {
        if (input.isDefault) {
          const samePurposeDefaults = paymentMethods.filter(
            (m) => m.purpose === input.purpose && m.isDefault
          );
          for (const existingDefault of samePurposeDefaults) {
            await updateDoc(doc(db, 'users', user.uid, 'paymentMethods', existingDefault.id), {
              isDefault: false,
              updatedAt: serverTimestamp(),
            });
          }
        }
        await setDoc(doc(db, 'users', user.uid, 'paymentMethods', methodId), {
          ownerId: user.uid,
          methodType: input.methodType,
          purpose: input.purpose,
          label: clampStr(input.label, 140),
          brand: clampStr(input.brand, 80),
          last4: cleanLast4,
          expiry: clampStr(input.expiry || 'N/A', 40),
          isDefault: input.isDefault || paymentMethods.filter((m) => m.purpose === input.purpose).length === 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast('success', 'Payment method saved securely.');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, paymentMethods, pushToast]
  );

  const setDefaultPaymentMethod = useCallback(
    async (methodId: string) => {
      if (!user) return;
      const target = paymentMethods.find((m) => m.id === methodId);
      if (!target) return;
      try {
        for (const m of paymentMethods.filter((item) => item.purpose === target.purpose)) {
          const shouldBeDefault = m.id === methodId;
          if (m.isDefault !== shouldBeDefault) {
            await updateDoc(doc(db, 'users', user.uid, 'paymentMethods', m.id), {
              isDefault: shouldBeDefault,
              updatedAt: serverTimestamp(),
            });
          }
        }
        pushToast('success', 'Primary payment method updated.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/paymentMethods/${methodId}`);
      }
    },
    [user, paymentMethods, pushToast]
  );

  const deletePaymentMethod = useCallback(
    async (methodId: string) => {
      if (!user) return;
      const path = `users/${user.uid}/paymentMethods/${methodId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'paymentMethods', methodId));
        pushToast('info', 'Payment method removed.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, pushToast]
  );

  // --- Real-time Messaging & Notifications ---
  const startOrOpenConversation = useCallback(
    async (input: StartConversationInput): Promise<string | null> => {
      if (!user) {
        pushToast('error', 'মেসেজ পাঠাতে অনুগ্রহ করে লগইন করুন। / Please sign in to send messages.');
        return null;
      }
      if (!user.emailVerified) {
        pushToast(
          'error',
          'মেসেজ পাঠাতে প্রথমে আপনার ইমেইল ভেরিফাই করুন। / Verify your email first to message.'
        );
        return null;
      }
      const otherId = clampStr(input.otherUserId, 128);
      if (!otherId || otherId === user.uid) return null;

      // Reuse existing conversation with the same participant if present
      const existing = conversations.find(
        (c) => c.participantIds.includes(user.uid) && c.participantIds.includes(otherId)
      );
      if (existing) {
        if (input.initialMessage?.trim()) {
          const msgId = generateSafeId('msg');
          const cleanText = clampStr(input.initialMessage, SCHEMA_LIMITS.CHAT_MSG_MAX);
          const myName = clampStr(
            myFreelancerProfile?.displayName ||
              privateInfo?.companyName ||
              account?.displayName ||
              user.displayName ||
              'Member',
            120
          );
          await setDoc(doc(db, 'conversations', existing.id, 'messages', msgId), {
            senderId: user.uid,
            senderName: myName,
            text: cleanText,
            attachmentName: '',
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'conversations', existing.id), {
            lastMessageText: cleanText,
            lastSenderId: user.uid,
            unreadBy: [otherId],
            updatedAt: serverTimestamp(),
          });
        }
        return existing.id;
      }

      const convId = generateSafeId('conv');
      const myName = clampStr(
        myFreelancerProfile?.displayName ||
          privateInfo?.companyName ||
          account?.displayName ||
          user.displayName ||
          'Member',
        120
      );
      const myRole = activeRole === 'freelancer' ? 'Freelancer' : 'Client';
      const firstMsg = clampStr(
        input.initialMessage?.trim() ||
          `আসসালামু আলাইকুম ${input.otherUserName}, "${input.jobTitle}" নিয়ে কথা বলতে চাই।`,
        SCHEMA_LIMITS.CHAT_MSG_MAX
      );

      try {
        await setDoc(doc(db, 'conversations', convId), {
          participantIds: [user.uid, otherId],
          participantNames: {
            [user.uid]: myName,
            [otherId]: clampStr(input.otherUserName, 120),
          },
          participantRoles: {
            [user.uid]: myRole,
            [otherId]: clampStr(input.otherUserRole, 120),
          },
          participantAvatars: {
            [user.uid]: myFreelancerProfile?.avatarUrl || '',
            [otherId]: clampStr(input.otherUserAvatar || '', 300),
          },
          jobTitle: clampStr(input.jobTitle || 'Direct Project Discussion', 160),
          lastMessageText: firstMsg,
          lastSenderId: user.uid,
          unreadBy: [otherId],
          personalNotes: {},
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'conversations', convId, 'messages', generateSafeId('msg')), {
          senderId: user.uid,
          senderName: myName,
          text: firstMsg,
          attachmentName: '',
          createdAt: serverTimestamp(),
        });
        return convId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `conversations/${convId}`);
        return null;
      }
    },
    [user, conversations, myFreelancerProfile, privateInfo, account, activeRole, pushToast]
  );

  const sendChatMessage = useCallback(
    async (
      conversationId: string,
      text: string,
      attachmentName = ''
    ): Promise<boolean> => {
      if (!user || !user.emailVerified) {
        pushToast('error', 'ইমেইল ভেরিফাই করে মেসেজ পাঠান।');
        return false;
      }
      const cleanText = clampStr(text, SCHEMA_LIMITS.CHAT_MSG_MAX);
      if (!cleanText) return false;
      const conv = conversations.find((c) => c.id === conversationId);
      if (!conv) return false;
      const otherIds = conv.participantIds.filter((id) => id !== user.uid);
      const myName = clampStr(
        myFreelancerProfile?.displayName ||
          privateInfo?.companyName ||
          account?.displayName ||
          user.displayName ||
          'Member',
        120
      );
      const msgId = generateSafeId('msg');
      try {
        await setDoc(doc(db, 'conversations', conversationId, 'messages', msgId), {
          senderId: user.uid,
          senderName: myName,
          text: cleanText,
          attachmentName: clampStr(attachmentName, 160),
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'conversations', conversationId), {
          lastMessageText: cleanText,
          lastSenderId: user.uid,
          unreadBy: otherIds,
          updatedAt: serverTimestamp(),
        });
        return true;
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `conversations/${conversationId}/messages/${msgId}`
        );
        return false;
      }
    },
    [user, conversations, myFreelancerProfile, privateInfo, account, pushToast]
  );

  const markConversationRead = useCallback(
    async (conversationId: string) => {
      if (!user || !user.emailVerified) return;
      const conv = conversations.find((c) => c.id === conversationId);
      if (!conv || !conv.unreadBy.includes(user.uid)) return;
      try {
        await updateDoc(doc(db, 'conversations', conversationId), {
          unreadBy: conv.unreadBy.filter((id) => id !== user.uid),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        console.warn('Could not mark conversation read:', error);
      }
    },
    [user, conversations]
  );

  const saveConversationNote = useCallback(
    async (conversationId: string, note: string) => {
      if (!user || !user.emailVerified) return;
      const conv = conversations.find((c) => c.id === conversationId);
      if (!conv) return;
      try {
        await updateDoc(doc(db, 'conversations', conversationId), {
          personalNotes: {
            ...(conv.personalNotes || {}),
            [user.uid]: clampStr(note, 1000),
          },
          updatedAt: serverTimestamp(),
        });
        pushToast('success', 'ব্যক্তিগত নোট সংরক্ষিত হয়েছে।');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `conversations/${conversationId}`);
      }
    },
    [user, conversations, pushToast]
  );

  const subscribeConversationMessages = useCallback(
    (conversationId: string, onMessages: (msgs: ChatMessage[]) => void) => {
      return onSnapshot(
        query(collection(db, 'conversations', conversationId, 'messages'), limit(100)),
        (snap) => {
          const list = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ChatMessage, 'id'>),
          }));
          list.sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
          onMessages(list);
        },
        (error) => {
          console.warn('Message stream notice:', error);
        }
      );
    },
    []
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (!user) return;
      if (notificationId.startsWith('live_')) {
        setDismissedLiveNotifIds((prev) =>
          prev.includes(notificationId) ? prev : [...prev, notificationId]
        );
        return;
      }
      if (!user.emailVerified) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'notifications', notificationId), {
          isRead: true,
        });
      } catch (error) {
        console.warn('Could not mark notification read:', error);
      }
    },
    [user]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return;
    const liveIds: string[] = [];
    for (const c of conversations) {
      if (c.unreadBy.includes(user.uid)) liveIds.push(`live_msg_${c.id}`);
    }
    for (const inv of receivedInvitations) {
      if (inv.status === 'pending') liveIds.push(`live_inv_${inv.id}`);
    }
    for (const prop of incomingClientProposals) {
      if (prop.status === 'submitted') liveIds.push(`live_prop_${prop.id}`);
    }
    if (liveIds.length > 0) {
      setDismissedLiveNotifIds((prev) => Array.from(new Set([...prev, ...liveIds])));
    }
    if (!user.emailVerified) return;
    for (const n of storedNotifications.filter((item) => !item.isRead)) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'notifications', n.id), { isRead: true });
      } catch {
        // ignore individual update error
      }
    }
  }, [user, conversations, receivedInvitations, incomingClientProposals, storedNotifications]);

  // --- Super Admin Operations ---
  const fetchAdminDashboardData = useCallback(async (): Promise<AdminOverviewData | null> => {
    if (!user || !isAdmin) return null;
    const [usersRes, jobsRes, freelancersRes, proposalsRes, invitationsRes, adminsRes, kycRes] =
      await Promise.allSettled([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'jobs'), limit(100))),
        getDocs(query(collection(db, 'freelancers'), limit(100))),
        getDocs(query(collection(db, 'proposals'), limit(100))),
        getDocs(query(collection(db, 'invitations'), limit(100))),
        getDocs(query(collection(db, 'admins'), limit(50))),
        getDocs(query(collection(db, 'kycVerifications'), limit(100))),
      ]);

    const failedCollections: string[] = [];
    const results = [
      { name: 'users', res: usersRes },
      { name: 'jobs', res: jobsRes },
      { name: 'freelancers', res: freelancersRes },
      { name: 'proposals', res: proposalsRes },
      { name: 'invitations', res: invitationsRes },
      { name: 'admins', res: adminsRes },
      { name: 'kycVerifications', res: kycRes },
    ];
    for (const item of results) {
      if (item.res.status === 'rejected') {
        failedCollections.push(item.name);
        console.error(`Super Admin fetch failed for ${item.name}:`, item.res.reason);
      }
    }

    if (failedCollections.length > 0) {
      pushToast(
        'error',
        `Could not load ${failedCollections.join(', ')}. Click Refresh to retry.`
      );
    }

    return {
      users:
        usersRes.status === 'fulfilled'
          ? (usersRes.value.docs.map((d) => ({
              id: d.id,
              ...(d.data() as UserAccount),
            })) as AdminUserRecord[])
          : [],
      jobs:
        jobsRes.status === 'fulfilled'
          ? jobsRes.value.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<JobPosting, 'id'>),
            }))
          : [],
      freelancers:
        freelancersRes.status === 'fulfilled'
          ? freelancersRes.value.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<FreelancerProfile, 'id'>),
            }))
          : [],
      proposals:
        proposalsRes.status === 'fulfilled'
          ? proposalsRes.value.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Proposal, 'id'>),
            }))
          : [],
      invitations:
        invitationsRes.status === 'fulfilled'
          ? invitationsRes.value.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Invitation, 'id'>),
            }))
          : [],
      admins:
        adminsRes.status === 'fulfilled'
          ? adminsRes.value.docs.map((d) => ({
              ...(d.data() as AdminMember),
            }))
          : [],
      kycVerifications:
        kycRes.status === 'fulfilled'
          ? kycRes.value.docs.map((d) => d.data() as KycVerificationRecord)
          : [],
    };
  }, [user, isAdmin, pushToast]);

  const savePlatformSettings = useCallback(
    async (input: SavePlatformSettingsInput): Promise<boolean> => {
      if (!user || !isAdmin) {
        pushToast('error', 'Super Admin authorization required.');
        return false;
      }
      const platformFeePercent = Math.max(0, Math.min(50, Number(input.platformFeePercent) || 0));
      const byoFeePercent = Math.max(0, Math.min(25, Number(input.byoFeePercent) || 0));
      const maintenanceBanner = clampStr(input.maintenanceBanner, 240);
      const announcementTone: AnnouncementTone =
        input.announcementTone === 'warning' ? 'warning' : 'info';
      const supportContactLabel =
        clampStr(input.supportContactLabel || '', 80) ||
        DEFAULT_PLATFORM_SETTINGS.supportContactLabel;
      const supportContactNumber = clampStr(input.supportContactNumber || '', 60);
      const supportContactNote =
        clampStr(input.supportContactNote || '', 240) ||
        DEFAULT_PLATFORM_SETTINGS.supportContactNote;

      const ref = doc(db, 'platformSettings', 'global');
      const path = 'platformSettings/global';
      const payload = {
        platformFeePercent,
        byoFeePercent,
        allowNewSignups: Boolean(input.allowNewSignups),
        allowJobPostings: Boolean(input.allowJobPostings),
        maintenanceBanner,
        announcementTone,
        supportContactLabel,
        supportContactNumber,
        supportContactNote,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      };
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, payload);
        } else {
          await setDoc(ref, payload);
        }
        setPlatformSettings({
          platformFeePercent,
          byoFeePercent,
          allowNewSignups: Boolean(input.allowNewSignups),
          allowJobPostings: Boolean(input.allowJobPostings),
          maintenanceBanner,
          announcementTone,
          supportContactLabel,
          supportContactNumber,
          supportContactNote,
          updatedBy: user.uid,
        });
        pushToast('success', 'Global platform settings saved and applied live.');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, isAdmin, pushToast]
  );

  const adminUpdateJob = useCallback(
    async (jobId: string, status: JobStatus, isPublic: boolean): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `jobs/${jobId}`;
      try {
        await updateDoc(doc(db, 'jobs', jobId), {
          status,
          isPublic,
          updatedAt: serverTimestamp(),
        });
        pushToast('success', 'Job posting updated by Super Admin.');
        void refreshPublicMarketplace();
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, isAdmin, pushToast, refreshPublicMarketplace]
  );

  const adminDeleteJob = useCallback(
    async (jobId: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `jobs/${jobId}`;
      try {
        await deleteDoc(doc(db, 'jobs', jobId));
        pushToast('info', 'Job posting permanently removed.');
        void refreshPublicMarketplace();
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, isAdmin, pushToast, refreshPublicMarketplace]
  );

  const adminUpdateFreelancer = useCallback(
    async (
      freelancerId: string,
      updates: { isPublic?: boolean; hourlyRate?: number; availability?: AvailabilityOption }
    ): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `freelancers/${freelancerId}`;
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (typeof updates.isPublic === 'boolean') payload.isPublic = updates.isPublic;
      if (typeof updates.hourlyRate === 'number') {
        payload.hourlyRate = Math.max(
          SCHEMA_LIMITS.RATE_MIN,
          Math.min(SCHEMA_LIMITS.RATE_MAX, updates.hourlyRate)
        );
      }
      if (updates.availability) payload.availability = updates.availability;

      try {
        await updateDoc(doc(db, 'freelancers', freelancerId), payload);
        pushToast('success', 'Freelancer profile updated by Super Admin.');
        void refreshPublicMarketplace();
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, isAdmin, pushToast, refreshPublicMarketplace]
  );

  const adminDeleteFreelancer = useCallback(
    async (freelancerId: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `freelancers/${freelancerId}`;
      try {
        await deleteDoc(doc(db, 'freelancers', freelancerId));
        pushToast('info', 'Freelancer profile removed from directory.');
        void refreshPublicMarketplace();
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, isAdmin, pushToast, refreshPublicMarketplace]
  );

  const adminUpdateProposalStatus = useCallback(
    async (proposalId: string, status: ProposalStatus): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `proposals/${proposalId}`;
      try {
        await updateDoc(doc(db, 'proposals', proposalId), {
          status,
          updatedAt: serverTimestamp(),
        });
        pushToast('success', `Proposal status overridden to ${status}.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, isAdmin, pushToast]
  );

  const adminDeleteProposal = useCallback(
    async (proposalId: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `proposals/${proposalId}`;
      try {
        await deleteDoc(doc(db, 'proposals', proposalId));
        pushToast('info', 'Proposal deleted.');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, isAdmin, pushToast]
  );

  const adminUpdateInvitationStatus = useCallback(
    async (invitationId: string, status: InvitationStatus): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `invitations/${invitationId}`;
      try {
        await updateDoc(doc(db, 'invitations', invitationId), {
          status,
          updatedAt: serverTimestamp(),
        });
        pushToast('success', `Invitation status updated to ${status}.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, isAdmin, pushToast]
  );

  const adminDeleteInvitation = useCallback(
    async (invitationId: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `invitations/${invitationId}`;
      try {
        await deleteDoc(doc(db, 'invitations', invitationId));
        pushToast('info', 'Invitation deleted.');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, isAdmin, pushToast]
  );

  const adminUpdateUserRole = useCallback(
    async (userId: string, role: WorkspaceRole): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `users/${userId}`;
      try {
        await updateDoc(doc(db, 'users', userId), {
          activeRole: role,
          updatedAt: serverTimestamp(),
        });
        pushToast('success', `User workspace role updated to ${role}.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [user, isAdmin, pushToast]
  );

  const adminAddDelegatedAdmin = useCallback(
    async (targetUid: string, displayName: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const cleanUid = targetUid.trim();
      const cleanName = clampStr(displayName, 120);
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
        pushToast('error', 'Enter a valid Firebase User UID (alphanumeric, dashes, underscores).');
        return false;
      }
      if (!cleanName) {
        pushToast('error', 'Enter a display name for the delegated admin.');
        return false;
      }
      const path = `admins/${cleanUid}`;
      try {
        await setDoc(doc(db, 'admins', cleanUid), {
          uid: cleanUid,
          displayName: cleanName,
          addedBy: user.uid,
          createdAt: serverTimestamp(),
        });
        pushToast('success', `${cleanName} granted delegated admin access.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, isAdmin, pushToast]
  );

  const adminRemoveDelegatedAdmin = useCallback(
    async (targetUid: string): Promise<boolean> => {
      if (!user || !isAdmin) return false;
      const path = `admins/${targetUid}`;
      try {
        await deleteDoc(doc(db, 'admins', targetUid));
        pushToast('info', 'Delegated admin access revoked.');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, isAdmin, pushToast]
  );

  const allJobs = useMemo(() => {
    const map = new Map<string, JobPosting>();
    for (const j of publicJobs) map.set(j.id, j);
    for (const j of myClientJobs) {
      if (j.isPublic && !map.has(j.id)) map.set(j.id, j);
    }
    for (const j of CATALOG_JOBS) {
      if (!map.has(j.id)) map.set(j.id, j);
    }
    return Array.from(map.values());
  }, [publicJobs, myClientJobs]);

  const allFreelancers = useMemo(() => {
    const map = new Map<string, FreelancerProfile>();
    if (myFreelancerProfile && myFreelancerProfile.isPublic) {
      map.set(myFreelancerProfile.id, myFreelancerProfile);
    }
    for (const f of publicFreelancers) map.set(f.id, f);
    for (const f of CATALOG_FREELANCERS) {
      if (!map.has(f.id)) map.set(f.id, f);
    }
    return Array.from(map.values());
  }, [myFreelancerProfile, publicFreelancers]);

  const mySubmittedProposals = useMemo(
    () => [...liveProposalsSent, ...catalogApplications],
    [liveProposalsSent, catalogApplications]
  );

  const unreadMessagesCount = useMemo(() => {
    if (!user) return 0;
    return conversations.filter((c) => c.unreadBy.includes(user.uid)).length;
  }, [conversations, user]);

  const notifications = useMemo<AppNotification[]>(() => {
    if (!user) return [];
    const liveDerived: AppNotification[] = [];

    for (const c of conversations) {
      if (c.unreadBy.includes(user.uid)) {
        const otherId = c.participantIds.find((id) => id !== user.uid) || '';
        const sender = c.participantNames[otherId] || 'DownWorksUp';
        const id = `live_msg_${c.id}`;
        liveDerived.push({
          id,
          ownerId: user.uid,
          kind: 'message',
          title: `${sender} নতুন মেসেজ পাঠিয়েছেন`,
          body: c.lastMessageText,
          route: 'messages',
          targetId: c.id,
          isRead: dismissedLiveNotifIds.includes(id),
          createdAt: c.updatedAt,
        });
      }
    }

    if (activeRole === 'freelancer') {
      for (const inv of receivedInvitations) {
        if (inv.status === 'pending') {
          const id = `live_inv_${inv.id}`;
          liveDerived.push({
            id,
            ownerId: user.uid,
            kind: 'invitation',
            title: `${inv.clientName} আপনাকে প্রজেক্টে আমন্ত্রণ জানিয়েছেন`,
            body: inv.jobTitle,
            route: 'invitations',
            targetId: inv.id,
            isRead: dismissedLiveNotifIds.includes(id),
            createdAt: inv.createdAt,
          });
        }
      }
    } else {
      for (const prop of incomingClientProposals) {
        if (prop.status === 'submitted') {
          const id = `live_prop_${prop.id}`;
          liveDerived.push({
            id,
            ownerId: user.uid,
            kind: 'proposal',
            title: `${prop.freelancerName} নতুন প্রস্তাবনা জমা দিয়েছেন`,
            body: prop.jobTitle,
            route: 'client-dashboard',
            targetId: prop.id,
            isRead: dismissedLiveNotifIds.includes(id),
            createdAt: prop.createdAt,
          });
        }
      }
    }

    return [...liveDerived, ...storedNotifications];
  }, [
    user,
    conversations,
    activeRole,
    receivedInvitations,
    incomingClientProposals,
    storedNotifications,
    dismissedLiveNotifIds,
  ]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const verificationBadgesByUserId = useMemo<Record<string, PublicVerificationBadge>>(() => {
    const merged: Record<string, PublicVerificationBadge> = {
      ...CATALOG_VERIFICATION_BADGES,
      ...publicBadges,
    };
    if (user && myKycVerification) {
      merged[user.uid] = {
        userId: user.uid,
        role: myKycVerification.role,
        status: myKycVerification.status,
        progress: myKycVerification.progress,
        faceVerified:
          myKycVerification.faceStepStatus === 'completed' ||
          myKycVerification.faceStepStatus === 'verified',
        idVerified:
          myKycVerification.idStepStatus === 'completed' ||
          myKycVerification.idStepStatus === 'verified',
        addressVerified:
          myKycVerification.addressStepStatus === 'completed' ||
          myKycVerification.addressStepStatus === 'verified',
        updatedAt: myKycVerification.updatedAt,
      };
    }
    return merged;
  }, [publicBadges, user, myKycVerification]);

  const getVerificationBadge = useCallback(
    (userId?: string, roleHint: WorkspaceRole = 'freelancer'): PublicVerificationBadge => {
      if (userId && verificationBadgesByUserId[userId]) {
        return verificationBadgesByUserId[userId];
      }
      if (userId && userId.startsWith('cat_client')) {
        return {
          userId,
          role: 'client',
          status: 'verified',
          progress: 100,
          faceVerified: true,
          idVerified: true,
          addressVerified: true,
        };
      }
      return {
        userId: userId || 'unknown',
        role: roleHint,
        status: 'unverified',
        progress: 0,
        faceVerified: false,
        idVerified: false,
        addressVerified: false,
      };
    },
    [verificationBadgesByUserId]
  );

  const saveKycVerification = useCallback(
    async (input: SaveKycVerificationInput, mode: 'draft' | 'submit'): Promise<boolean> => {
      if (!user) {
        pushToast('error', 'ভেরিফিকেশন সংরক্ষণ করতে সাইন ইন করুন।');
        return false;
      }
      if (!user.emailVerified) {
        pushToast('error', 'ভেরিফিকেশন জমা দেওয়ার আগে অনুগ্রহ করে ইমেইল যাচাই করুন।');
        return false;
      }

      const faceDone = input.faceStepStatus === 'completed' || input.faceStepStatus === 'verified';
      const idDone = input.idStepStatus === 'completed' || input.idStepStatus === 'verified';
      const addressDone =
        input.addressStepStatus === 'completed' || input.addressStepStatus === 'verified';
      const progress = Math.min(
        100,
        (faceDone ? 33 : 0) + (idDone ? 33 : 0) + (addressDone ? 34 : 0)
      );

      let nextStatus: VerificationStatus = 'unverified';
      if (myKycVerification?.status === 'verified' && !isAdmin) {
        nextStatus = 'in_review';
      } else if (mode === 'submit' && progress === 100) {
        nextStatus = 'in_review';
      } else if (mode === 'draft' && myKycVerification?.status === 'in_review' && progress === 100) {
        nextStatus = 'in_review';
      }

      const submissionId =
        myKycVerification?.submissionId ||
        `DWU-KYC-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

      const kycRef = doc(db, 'kycVerifications', user.uid);
      const badgeRef = doc(db, 'verificationBadges', user.uid);

      const kycPayload: Record<string, unknown> = {
        ownerId: user.uid,
        role: input.role,
        displayName: clampStr(
          input.displayName || account?.displayName || user.displayName || 'DownWorksUp Member',
          SCHEMA_LIMITS.DISPLAY_NAME_MAX
        ),
        status: nextStatus,
        progress,
        faceStepStatus: input.faceStepStatus,
        faceLivenessScore: Math.max(0, Math.min(100, Math.round(input.faceLivenessScore))),
        faceMethod: input.faceMethod,
        faceSnapshotUrl: input.faceSnapshotUrl.slice(0, 195000),
        faceCapturedAt: clampStr(input.faceCapturedAt, 60),
        idStepStatus: input.idStepStatus,
        idDocumentType: input.idDocumentType,
        idLegalName: clampStr(input.idLegalName, 120),
        idDocumentNumberMasked: clampStr(input.idDocumentNumberMasked, 60),
        idDateOfBirth: clampStr(input.idDateOfBirth, 30),
        idFrontImageUrl: input.idFrontImageUrl.slice(0, 195000),
        idBackImageUrl: input.idBackImageUrl.slice(0, 195000),
        idOcrConfidence: Math.max(0, Math.min(100, Math.round(input.idOcrConfidence))),
        addressStepStatus: input.addressStepStatus,
        addressDocumentType: input.addressDocumentType,
        addressLine: clampStr(input.addressLine, 240),
        addressCity: clampStr(input.addressCity, 100),
        addressPostalCode: clampStr(input.addressPostalCode, 30),
        addressCountry: clampStr(input.addressCountry || 'Bangladesh', 80),
        addressGpsVerified: Boolean(input.addressGpsVerified),
        addressCoordinates: clampStr(input.addressCoordinates, 80),
        addressProofImageUrl: input.addressProofImageUrl.slice(0, 195000),
        submissionId,
        reviewNote: '',
        updatedAt: serverTimestamp(),
      };
      if (mode === 'submit' && progress === 100) {
        kycPayload.submittedAt = serverTimestamp();
      }

      const badgePayload = {
        userId: user.uid,
        role: input.role,
        status: nextStatus,
        progress,
        faceVerified: faceDone,
        idVerified: idDone,
        addressVerified: addressDone,
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(kycRef, kycPayload);
        await setDoc(badgeRef, badgePayload);
        setPublicBadges((prev) => ({
          ...prev,
          [user.uid]: {
            userId: user.uid,
            role: input.role,
            status: nextStatus,
            progress,
            faceVerified: faceDone,
            idVerified: idDone,
            addressVerified: addressDone,
          },
        }));
        pushToast(
          'success',
          mode === 'submit' && progress === 100
            ? 'KYC ডকুমেন্ট রিভিউয়ের জন্য জমা হয়েছে। অনুমোদনের পর Blue Tick সক্রিয় হবে।'
            : 'ভেরিফিকেশন অগ্রগতি সংরক্ষিত হয়েছে।'
        );
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `kycVerifications/${user.uid}`);
      }
    },
    [user, account, myKycVerification, isAdmin, pushToast]
  );

  const adminReviewKycVerification = useCallback(
    async (
      targetUserId: string,
      status: VerificationStatus,
      reviewNote: string
    ): Promise<boolean> => {
      if (!user || !isAdmin) {
        pushToast('error', 'Super Admin authorization required.');
        return false;
      }
      const kycRef = doc(db, 'kycVerifications', targetUserId);
      const badgeRef = doc(db, 'verificationBadges', targetUserId);
      try {
        const snap = await getDoc(kycRef);
        if (!snap.exists()) {
          pushToast('error', 'KYC verification record not found.');
          return false;
        }
        const existing = snap.data() as KycVerificationRecord;
        const stepStatus: KycStepStatus =
          status === 'verified'
            ? 'verified'
            : status === 'rejected'
              ? 'rejected'
              : 'completed';
        const nextProgress = status === 'verified' ? 100 : existing.progress;
        const nextKyc: Record<string, unknown> = {
          ...existing,
          status,
          progress: nextProgress,
          faceStepStatus: existing.faceStepStatus === 'not_started' ? 'not_started' : stepStatus,
          idStepStatus: existing.idStepStatus === 'not_started' ? 'not_started' : stepStatus,
          addressStepStatus:
            existing.addressStepStatus === 'not_started' ? 'not_started' : stepStatus,
          reviewNote: clampStr(reviewNote, 500),
          updatedAt: serverTimestamp(),
        };
        if (status === 'verified') {
          nextKyc.verifiedAt = serverTimestamp();
        }
        await setDoc(kycRef, nextKyc);
        await setDoc(badgeRef, {
          userId: targetUserId,
          role: existing.role,
          status,
          progress: nextProgress,
          faceVerified: status === 'verified' || existing.faceStepStatus === 'completed',
          idVerified: status === 'verified' || existing.idStepStatus === 'completed',
          addressVerified: status === 'verified' || existing.addressStepStatus === 'completed',
          updatedAt: serverTimestamp(),
        });
        setPublicBadges((prev) => ({
          ...prev,
          [targetUserId]: {
            userId: targetUserId,
            role: existing.role,
            status,
            progress: nextProgress,
            faceVerified: status === 'verified' || existing.faceStepStatus === 'completed',
            idVerified: status === 'verified' || existing.idStepStatus === 'completed',
            addressVerified: status === 'verified' || existing.addressStepStatus === 'completed',
          },
        }));
        pushToast(
          'success',
          status === 'verified'
            ? 'Blue Tick ভেরিফিকেশন অনুমোদিত হয়েছে।'
            : status === 'rejected'
              ? 'ভেরিফিকেশন আবেদন বাতিল করা হয়েছে।'
              : 'ভেরিফিকেশন স্ট্যাটাস আপডেট হয়েছে।'
        );
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `kycVerifications/${targetUserId}`);
      }
    },
    [user, isAdmin, pushToast]
  );

  const value: MarketplaceContextValue = {
    authReady,
    user,
    account,
    privateInfo,
    myFreelancerProfile,
    myKycVerification,
    verificationBadgesByUserId,
    getVerificationBadge,
    activeRole,
    isAdmin,
    adminChecked,
    platformSettings,
    allJobs,
    myClientJobs,
    allFreelancers,
    mySubmittedProposals,
    incomingClientProposals,
    sentInvitations,
    receivedInvitations,
    paymentMethods,
    conversations,
    unreadMessagesCount,
    notifications,
    unreadNotificationsCount,
    savedJobIds,
    loadingPublic,
    toasts,
    dismissToast,
    pushToast,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshEmailVerification,
    signOut,
    switchRole,
    toggleSaveJob,
    createJob,
    updateJobStatus,
    submitProposal,
    updateProposalStatus,
    sendInvitation,
    updateInvitationStatus,
    saveFreelancerProfile,
    savePrivateAccountInfo,
    addPaymentMethod,
    setDefaultPaymentMethod,
    deletePaymentMethod,
    startOrOpenConversation,
    sendChatMessage,
    markConversationRead,
    saveConversationNote,
    subscribeConversationMessages,
    markNotificationRead,
    markAllNotificationsRead,
    refreshPublicMarketplace,
    refreshPlatformSettings,
    fetchAdminDashboardData,
    savePlatformSettings,
    adminUpdateJob,
    adminDeleteJob,
    adminUpdateFreelancer,
    adminDeleteFreelancer,
    adminUpdateProposalStatus,
    adminDeleteProposal,
    adminUpdateInvitationStatus,
    adminDeleteInvitation,
    adminUpdateUserRole,
    adminAddDelegatedAdmin,
    adminRemoveDelegatedAdmin,
    saveKycVerification,
    adminReviewKycVerification,
  };

  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>;
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
