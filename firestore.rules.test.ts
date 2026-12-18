/**
 * Security Rules Specification & Verification Matrix for Workbridge Firestore Rules.
 * Verifies all 12 "Dirty Dozen" adversarial payloads are rejected by firestore.rules.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const dirtyDozenPayloads: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Job Create',
    operation: 'create',
    path: '/jobs/job_shadow_01',
    auth: { uid: 'client_1', email_verified: true },
    payload: {
      clientId: 'client_1',
      clientName: 'Northstar Labs',
      clientLocation: 'Austin, TX',
      title: 'Senior React Engineer',
      description: 'Build our new analytics dashboard with strict TypeScript.',
      category: 'Web & Software Dev',
      budgetType: 'fixed',
      budgetMin: 2000,
      budgetMax: 4000,
      experienceLevel: 'expert',
      duration: '1 to 3 months',
      skills: ['React', 'TypeScript'],
      status: 'open',
      isPublic: true,
      isVerified: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidJobPosting -> data.keys().hasOnly([...]) rejects unknown ghost field isVerified',
  },
  {
    id: 2,
    name: 'Identity Spoofing on Freelancer Profile',
    operation: 'create',
    path: '/freelancers/victim_uid',
    auth: { uid: 'attacker_uid', email_verified: true },
    payload: {
      ownerId: 'victim_uid',
      displayName: 'Spoofed Profile',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'freelancerId == request.auth.uid && incoming().ownerId == request.auth.uid',
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/jobs/job_unverified_01',
    auth: { uid: 'client_unverified', email_verified: false },
    payload: { clientId: 'client_unverified' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() requires request.auth.token.email_verified == true',
  },
  {
    id: 4,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/user_a/private/account',
    auth: { uid: 'user_b', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) strictly isolates /users/{userId}/private/{docId}',
  },
  {
    id: 5,
    name: 'Cross-User Payment Method List',
    operation: 'list',
    path: '/users/user_a/paymentMethods',
    auth: { uid: 'user_b', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) strictly isolates /users/{userId}/paymentMethods/{methodId}',
  },
  {
    id: 6,
    name: 'Orphan Proposal Creation',
    operation: 'create',
    path: '/proposals/prop_orphan_01',
    auth: { uid: 'freelancer_1', email_verified: true },
    payload: {
      jobId: 'nonexistent_job_999',
      clientId: 'client_1',
      freelancerId: 'freelancer_1',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'exists(/databases/$(database)/documents/jobs/$(incoming().jobId)) fails',
  },
  {
    id: 7,
    name: 'Proposal Client Spoofing',
    operation: 'create',
    path: '/proposals/prop_spoof_01',
    auth: { uid: 'freelancer_1', email_verified: true },
    payload: {
      jobId: 'real_job_owned_by_client_a',
      clientId: 'attacker_uid',
      freelancerId: 'freelancer_1',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'get(/databases/$(database)/documents/jobs/$(incoming().jobId)).data.clientId == incoming().clientId',
  },
  {
    id: 8,
    name: 'Terminal Proposal Mutation',
    operation: 'update',
    path: '/proposals/prop_hired_01',
    auth: { uid: 'client_1', email_verified: true },
    payload: { status: 'declined' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "existing().status in ['submitted', 'shortlisted'] blocks updates once hired",
  },
  {
    id: 9,
    name: 'Unauthorized Freelancer Bid Edit',
    operation: 'update',
    path: '/proposals/prop_sub_01',
    auth: { uid: 'freelancer_1', email_verified: true },
    payload: { bidAmount: 999999 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "affectedKeys().hasOnly(['status', 'updatedAt']) blocks bidAmount edits",
  },
  {
    id: 10,
    name: 'ID Poisoning with Invalid Characters',
    operation: 'create',
    path: '/jobs/bad$id!!invalid',
    auth: { uid: 'client_1', email_verified: true },
    payload: { clientId: 'client_1' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(jobId) enforces ^[a-zA-Z0-9_\\-]+$ and size <= 128",
  },
  {
    id: 11,
    name: 'Array Exhaustion on Freelancer Skills',
    operation: 'create',
    path: '/freelancers/freelancer_1',
    auth: { uid: 'freelancer_1', email_verified: true },
    payload: {
      skills: Array.from({ length: 25 }, (_, i) => `Skill_${i}`),
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.skills.size() >= 1 && data.skills.size() <= 10',
  },
  {
    id: 12,
    name: 'Client-Forged Timestamp on Invitation',
    operation: 'create',
    path: '/invitations/inv_fake_time',
    auth: { uid: 'client_1', email_verified: true },
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time && incoming().updatedAt == request.time',
  },
];
