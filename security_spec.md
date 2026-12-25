# HumanSales AI — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: No document anywhere in Firestore is readable or writable unless an explicit owner-scoped rule permits it.
2. **Strict Workspace Isolation**: Every user's profile, private email, sessions, prospects, CRM leads, activities, bootcamp progress, breakdowns, commission scenarios, resumes, conversation intel, replays, championships, certifications, job applications, multi-channel threads, deal rooms, battle results, ethics assessments, and workspace state live exclusively under `/users/{userId}`.
3. **Master Gate**: Every subcollection read/write verifies the caller's Firebase Auth UID matches `{userId}` AND on writes verifies the parent `/users/{userId}` document exists with matching `ownerId`.
4. **Immutable Identity & SaaS Fields**: On create, `role` must be `'user'`, `plan` must be `'free'`, `workspaceType` must be `'personal'`, `ownerId` must equal `request.auth.uid`, and `createdAt`/`updatedAt` must equal `request.time`. On update, `ownerId`, `role`, `plan`, `workspaceType`, and `createdAt` cannot change.
5. **PII Isolation**: User email addresses are stored exclusively in `/users/{userId}/private/account`, strictly restricted to `isOwner(userId)`.
6. **Server-Side API Protection**: Every protected `/api/*` endpoint and `/api/live` WebSocket verifies the caller's Firebase ID token using `verifyIdToken(token)`. Any client-supplied `userId` is ignored.
7. **No Unauthenticated Reads / No Blanket List Queries**: `allow list` rules explicitly evaluate `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-User Read**: User B attempts `GET /users/uidA/prospects/john-1`.
2. **Cross-User Write**: User B attempts `CREATE /users/uidA/sessions/s1` with `{ ownerId: "uidB" }`.
3. **Owner Spoofing**: User A attempts `CREATE /users/uidA/sessions/s2` with `{ ownerId: "uidB", ... }`.
4. **Privilege Escalation on Signup**: User A attempts `CREATE /users/uidA` with `{ role: "admin", plan: "enterprise" }`.
5. **Shadow / Ghost Field Injection**: User A attempts `CREATE /users/uidA` with extra field `{ isVerified: true }`.
6. **Immutable Role Update**: User A attempts `UPDATE /users/uidA` changing `{ role: "admin" }`.
7. **Plan Self-Upgrade**: User A attempts `UPDATE /users/uidA` changing `{ plan: "pro" }`.
8. **ID Poisoning**: User A attempts `CREATE /users/uidA/prospects/<200-char-invalid$id>`.
9. **Timestamp Forgery**: User A attempts `CREATE /users/uidA/sessions/s3` with `createdAt: "2020-01-01T00:00:00Z"`.
10. **PII Snooping**: User B attempts `GET /users/uidA/private/account`.
11. **Value Poisoning**: User A attempts `UPDATE /users/uidA` setting `fullName: 12345` or a 5,000-char string.
12. **Unauthenticated List Scraping**: Signed-out caller attempts `LIST /users/uidA/sessions`.

## 3. Expected Enforcement
All 12 payloads MUST be rejected with `PERMISSION_DENIED` by `firestore.rules`.
