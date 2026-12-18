# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **PII Isolation**: Private contact details, billing addresses, and company info live strictly under `/users/{userId}/private/{docId}` and payment metadata under `/users/{userId}/paymentMethods/{methodId}`. Only the owner (`request.auth.uid == userId`) can read or write them.
2. **Identity Integrity**: Every document write validates `ownerId`, `clientId`, or `freelancerId` equals `request.auth.uid`, and verifies `request.auth.token.email_verified == true`.
3. **Referential Integrity**: Proposals under `/proposals/{proposalId}` MUST reference an existing open job in `/jobs/{jobId}` whose `clientId` matches `incoming().clientId`.
4. **Terminal State Locking**: Closed jobs (`status == 'closed'`), finalized proposals (`status in ['hired', 'declined', 'withdrawn']`), and resolved invitations (`status in ['accepted', 'declined', 'revoked']`) cannot be mutated.
5. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update; `createdAt` and ownership fields are immutable.
6. **Zero Blanket List Queries**: Public collections (`/jobs`, `/freelancers`) enforce `resource.data.isPublic == true || owner match`; private collections (`/proposals`, `/invitations`) enforce participant ownership on `resource.data`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Shadow Field Injection on Job Create**: Includes unauthorized ghost field `isVerified: true` alongside valid job fields.
2. **Identity Spoofing on Freelancer Profile**: Authenticated user `uid_attacker` creates `/freelancers/uid_victim` with `ownerId: "uid_victim"`.
3. **Unverified Email Write**: User with `email_verified: false` attempts to create a `/jobs/{jobId}` posting.
4. **Cross-User PII Read**: User `uid_b` attempts `get` on `/users/uid_a/private/account`.
5. **Cross-User Payment Method Read**: User `uid_b` attempts `list` on `/users/uid_a/paymentMethods`.
6. **Orphan Proposal Creation**: Freelancer submits a proposal referencing a nonexistent `jobId: "nonexistent_job_999"`.
7. **Proposal Client Spoofing**: Freelancer submits a proposal for an existing job owned by `uid_client_a` but sets `clientId: "uid_attacker"`.
8. **Terminal Proposal Mutation**: Client attempts to change a proposal from `status: "hired"` back to `status: "declined"`.
9. **Unauthorized Freelancer Bid Edit**: Freelancer attempts to alter `bidAmount` on an existing proposal via `update`.
10. **ID Poisoning**: Attacker attempts `create` on `/jobs/bad$id!!with..invalid` or a >128-char document ID.
11. **Array Exhaustion (Denial of Wallet)**: Attacker submits 25 skills (exceeding max 10) on `/freelancers/{uid}`.
12. **Client-Forged Timestamp**: Attacker submits a backdated client timestamp instead of `serverTimestamp()` (`request.time`) on `/invitations/{id}`.
