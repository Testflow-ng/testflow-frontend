# TestFlow — Backend Dependency Register

This register specifies the backend contracts the redesigned frontend needs. All responses shown assume the existing `/api` mount, cookie auth, CSRF header `X-CSRF-Token` for unsafe methods, and normalized error envelope `{ error: { code, message } }`.

**Important:** No endpoint below was invented in the UI. Where an endpoint is missing, the frontend shows an explicit boundary (for example `/admin/billing` and `/admin/examinations`) and this document records the requirement. Existing endpoints preserved by the frontend are listed first for clarity.

## Existing contracts used (unchanged)

| Method | Path | Auth | Used by | Notes |
|---|---|---|---|---|
| GET | `/api/admin/stats` | admin | Admin overview, examinations | Returns `{ stats: { users, content, usage }, recentUsers }`. Note `users.admins` counts `role: 'admin'` only (does not appear to include `super_admin`); clarify or add `superAdmins`/`totalAccounts`. |
| GET | `/api/admin/students?page=&limit=&search=` | admin | Admin users | Pagination + search only. |
| PATCH | `/api/admin/students/:id/toggle-status` | admin | Admin users | Currently flips `isEmailVerified` (see F07 / B07). |
| GET | `/api/v1/admin/everybody?page=&limit=` | super_admin | Admin organizations | Returns `{ orgs: [{ _id, name, slug, status, contactEmail, timezone, createdAt }], page, limit, total }`. Max `limit` validated at 100. |
| GET | `/api/v1/admin/everybody/:organizationId` | super_admin | Org profile | Returns `{ org: { name, slug, status, contactEmail, timezone } }` (no timestamps/owner). |
| PATCH | `/api/v1/admin/everybody/:organizationId/suspend` | super_admin | Org profile | Body `{ reason? }`, sets status `suspended`, writes audit action `ORG_SUSPEND`. |
| PATCH | `/api/v1/admin/everybody/:organizationId/reinstate` | super_admin | Org profile | Body `{ reason? }`, sets status `active`, writes `ORG_REINSTATE`. |
| GET | `/api/public/stats` | public | Homepage ticker | Returns `{ totalQuestions, totalStudents, totalExams, totalSubjects }`. |
| GET | `/api/v1/everybody/plans` | public | Admin billing plan catalogue / org billing | Returns `{ plans: [{ key, name, priceMinor, currency, interval, available, adsEnabled }] }`. |
| GET/PATCH/POST | `/api/v1/everybody/organizations/:id/*` | org owner/admin | Workspace | Existing exams, questions, students, library, payments, domains, subscription, checkout endpoints preserved. |
| POST/GET | `/api/exam-sessions`, `/api/exam-sessions/:id/*` | student | Exam runtime/results | Server-authoritative timing, answers, submission, result preserved. |

---

## B01 — Admin organisation summary fields + filters

**Endpoint:** `GET /api/v1/admin/everybody` (extend existing)  
**Also:** `GET /api/v1/admin/everybody/:organizationId` (extend detail) or `GET /api/v1/admin/everybody/:organizationId/summary`  
**Authorization:** `super_admin` today; business decision needed whether `admin` gets read-only access.  
**Query parameters (list):**

- `page` (int ≥ 1, default 1)
- `limit` (int 1..100, default 20)
- `q` (optional string; match name, slug, contactEmail, owner email, organisation id)
- `status` (`active | suspended | closed`)
- `sort` (`createdAt | updatedAt | name | status`)
- `order` (`asc | desc`)

**Requested list item / detail response fields (backward compatible additions):**

```json
{
  "orgs": [
    {
      "id": "665f...",
      "name": "Grace CBT",
      "slug": "grace",
      "status": "active",
      "contactEmail": "owner@grace.example",
      "timezone": "Africa/Lagos",
      "createdAt": "2026-01-12T09:00:00.000Z",
      "updatedAt": "2026-12-20T10:30:00.000Z",
      "owner": { "id": "6650...", "fullName": "Grace Adebayo", "email": "owner@grace.example" },
      "counts": {
        "students": 124,
        "activeStudents": 98,
        "admins": 2,
        "examiners": 1,
        "pendingInvitations": 4,
        "examsTotal": 8,
        "examsPublished": 5,
        "examsDraft": 3,
        "examsCompleted": 3
      },
      "subscription": {
        "planKey": "pro",
        "planName": "Pro",
        "status": "active",
        "isTrial": false,
        "trialEndsAt": null,
        "currentPeriodEnd": "2027-01-12T00:00:00.000Z",
        "cancelAtPeriodEnd": false,
        "paymentState": "paid"
      },
      "domains": [
        { "type": "subdomain", "hostname": "grace.testflow.com.ng", "status": "active" },
        { "type": "custom", "hostname": "cbt.grace.edu.ng", "status": "pending" }
      ],
      "lastActivityAt": "2026-12-27T08:10:00.000Z"
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 18
}
```

**Why needed:** Organization directory, operational profile, duplicate investigation evidence, and org health monitoring (F04, F05). Current fields cannot answer who owns an organisation, how active it is, or whether billing/exams are healthy.  
**Also needed:** `GET .../:organizationId` should return the same profile object (or `/summary`) so the detail page does not need multiple unrelated calls.  
**Frontend status:** Directory/profile/duplicate review implemented on current fields; missing fields are marked “Not in current API” / BackendBoundary until contract exists.

---

## B02 — Reliable server-side duplicate investigation + safe resolution workflow

**Endpoint (signals):** `GET /api/v1/admin/organizations/duplicate-signals` (or under `/api/v1/admin/everybody/duplicates`)  
**Authorization:** super_admin (or admin read-only if approved).  
**Query:** `minStrength` optional.  
**Expected response:**

```json
{
  "signals": [
    {
      "id": "sig_...",
      "organizations": [
        { "id": "org1", "name": "Grace CBT", "slug": "grace", "ownerEmail": "owner@grace.example", "createdAt": "..." },
        { "id": "org2", "name": "Grace CBT Annex", "slug": "grace-annex", "ownerEmail": "owner@grace.example", "createdAt": "..." }
      ],
      "evidence": [
        { "type": "same_owner", "detail": "Same owner account (owner@grace.example)" },
        { "type": "same_verified_domain", "detail": "Verified domain grace.edu.ng on both" },
        { "type": "overlapping_members", "count": 3, "detail": "3 shared staff/student accounts" },
        { "type": "similar_name", "detail": "Normalized name containment" }
      ],
      "strength": "high",
      "reviewedAt": null,
      "reviewedBy": null,
      "decision": null
    }
  ],
  "total": 2
}
```

**Resolution endpoint (only after human approval, not frontend-automatic):** `POST /api/v1/admin/organizations/duplicate-signals/:id/resolve`  
**Body:**

```json
{ "decision": "not_duplicate | linked | merged_into", "targetOrganizationId": "org1", "reason": "Verified with owner by phone" }
```

**Rules:** never auto-merge; `merged_into` must define how memberships, students, exams, question banks, library books, payments, subscriptions, domains and audit history are transferred/retained; require `reason`, actor, timestamp and audit log entry. Consider soft-link/archive instead of destructive merge initially.  
**Why needed:** The current frontend can only compare name/email/slug; reliable duplicate evidence requires owner, verified domain, membership overlap and payment identity.  
**Frontend status:** Advisory client-side signal UI built (`OrganizationsScreen` relationship review, `OrganizationDetailScreen` suspected relationships) with explicit “signals, not proof” copy. No merge actions exist.

---

## B03 — Admin billing overview and payment ledger

**Endpoint 1:** `GET /api/v1/admin/billing/overview`  
**Authorization:** admin or super_admin (decide; finance ops).  
**Query:** optional `from`, `to` (ISO dates; default trailing 30/90 days or documented).  
**Expected response:**

```json
{
  "organizationSubscriptions": {
    "total": 18,
    "byPlan": { "free": 8, "pro": 6, "studio": 4 },
    "byStatus": { "active": 12, "pending": 2, "past_due": 1, "expired": 2, "cancelled": 1 },
    "trialing": 2,
    "payingOrganizations": 10,
    "freeOrganizations": 8
  },
  "payments": {
    "currency": "NGN",
    "initiated": 4,
    "pending": 2,
    "successful": 27,
    "failed": 5,
    "refunded": 1,
    "verifiedRevenueKobo": 18300000,
    "recent": [
      {
        "id": "pay_...",
        "reference": "SUB-AB12CD",
        "organization": { "id": "org1", "name": "Grace CBT" },
        "planKey": "pro",
        "kind": "renewal",
        "amountKobo": 700000,
        "currency": "NGN",
        "status": "paid",
        "paymentMethod": "paystack_bank_transfer",
        "createdAt": "...",
        "paidAt": "...",
        "verifiedAt": "..."
      }
    ]
  },
  "generatedAt": "2026-12-27T10:00:00.000Z"
}
```

**Endpoint 2:** `GET /api/v1/admin/payments`  
**Query:** `state` (`initialized | paid | failed | abandoned | refunded`), `organizationId`, `planKey`, `from`, `to`, `q`, `page`, `limit`.  
**Response:** `{ items: [...payment view with organization name/id, amountKobo, currency, planKey, kind, status, method, reference, createdAt, paidAt, verifiedAt, providerTransactionId?], total, page, limit, pages }`.  
**Semantics required:**

- Payment status (`SubscriptionPayment.status`) is distinct from subscription status (`Subscription.status`). Do not derive one from the other in the API response except as clearly separate fields.
- “Revenue” must sum only provider-confirmed **paid** records (not initialized/pending); refunds/reversals reported separately.
- Subscription lifecycle: Free default exists for every org; Pro/Studio paid. Trials are subscriptions with `isTrial`/`trialEndsAt`; expired/cancelled must be queryable.
- Do not expose bank account details or provider secrets unnecessarily.

**Why needed:** Admin cannot currently monitor billing (F03). Frontend `/admin/billing` shows plan catalogue + status definitions + boundary until this lands.  
**Also:** `GET /api/v1/admin/organizations/:id/billing` can be composed by filtering above, or reuse B01 profile fields.

---

## B04 — Admin platform examinations

**Endpoint 1:** `GET /api/v1/admin/examinations`  
**Authorization:** admin/super_admin with role policy for student exam data; must not expose student PII to unauthorized roles.  
**Query:** `organizationId`, `status` (`draft | published | scheduled | live | archived`), `mode` (`anytime | live`), `q`, `from`, `to`, `page`, `limit`, `sort`.  
**Expected response:**

```json
{
  "items": [
    {
      "id": "exam_...",
      "organization": { "id": "org1", "name": "Grace CBT" },
      "title": "Mathematics Mock",
      "mode": "live",
      "status": "published",
      "startsAt": "2026-12-28T09:00:00.000Z",
      "durationMinutes": 45,
      "priceMinor": 0,
      "currency": "NGN",
      "access": "link",
      "questionCount": 50,
      "attempts": { "started": 120, "submitted": 112, "inProgress": 5, "averageScore": 63 },
      "createdAt": "...",
      "updatedAt": "..."
    }
  ],
  "total": 24,
  "page": 1,
  "limit": 20,
  "pages": 2
}
```

**Endpoint 2:** `GET /api/v1/admin/examinations/:examId`  
**Response:** exam details + results summary/attempt list according to role; support CSV export if admin already has permission policy.  
**Why needed:** Admin cannot see org exams, schedules, participation or results across the platform (F06).  
**Frontend status:** `/admin/examinations` shows real platform session aggregates from `/api/admin/stats` and an explicit BackendBoundary for org exams.

---

## B05 — Admin users filters, detail, and explicit account status

**Endpoint 1 (extend existing):** `GET /api/admin/students` → ideally `GET /api/admin/users`  
**Query:** `page`, `limit`, `q` (name/email/matric/username), `role` (`student | admin | super_admin`), `status` (`active | suspended`), `verified` (`true | false`), `recentDays`, `sort` (`createdAt | lastActiveAt | fullName | email`), `order`.  
**Response items:** existing safe user representation + `id`, `fullName`, `email`, `username`, `matricNumber`, `role`, `status`, `isEmailVerified` (distinct), `memberships`, `organizationMemberships` summary, `createdAt`, `lastActiveAt`, `lastLoginAt`, `isPostUtmePaid`, `postUtmeStatus`. Never include `passwordHash`, token hashes, `tokenVersion`, verification/reset secrets.  
**Endpoint 2:** `GET /api/admin/users/:id` for account overview with safe fields, org memberships, recent exam activity summary, subscription/entitlement summary if relevant.

**Schema change required (B07 below):** explicit account suspension field separate from email verification.

**Why needed:** ~5,000 users cannot be operated with search+pagination only; admins need suspended/unverified/recent/role views and account detail (F07/F08).

---

## B06 — Pending invitations list / resend / revoke

**Endpoint:** `GET /api/v1/everybody/organizations/:organizationId/invitations`  
**Auth:** org owner/admin.  
**Query:** `status` (`pending | accepted | expired | revoked | all`), `page`, `limit`.  
**Response:**

```json
{
  "items": [
    {
      "id": "inv_...",
      "email": "teacher@school.example",
      "role": "admin",
      "status": "pending",
      "expiresAt": "2027-01-03T09:00:00.000Z",
      "invitedBy": { "id": "u1", "fullName": "Grace Adebayo" },
      "createdAt": "2026-12-27T09:00:00.000Z"
    }
  ],
  "counts": { "pending": 4, "accepted": 2, "expired": 1, "revoked": 0 },
  "total": 4
}
```

**Endpoint:** `POST /api/v1/everybody/organizations/:organizationId/invitations/:invitationId/resend` and `DELETE .../:invitationId` (revoke).  
**Why needed:** Admins currently cannot see pending/expired invitations after sending; invitations are a core onboarding/operations gap (F10). Also add `pendingInvitations` count to B01 for admin org profile.

---

## B07 — Separate account status from email verification

**Schema/API:** add `User.status: 'active' | 'suspended'` (or `accountStatus`) and keep `isEmailVerified` meaning verification only. Migrate existing records: decide whether currently unverified users are active-but-unverified (likely yes) rather than suspended. Update `toggleUserStatus`, login/authorization middleware, `/api/admin/users` filters and any UI expecting `isEmailVerified` as active.  
**Why needed:** Backend `toggleUserStatus` currently flips `isEmailVerified` and uses it as active/inactive (F07). Frontend now labels this as “Account status” and explains the workaround; real separation prevents verification/suspension bugs.

---

## B08 — Student groups (organisation console)

**Endpoints:**

- `GET /api/v1/everybody/organizations/:organizationId/groups?page=&limit=`
- `POST /api/v1/everybody/organizations/:organizationId/groups` body `{ name }`
- `PATCH /api/v1/everybody/organizations/:organizationId/groups/:groupId` body `{ name? }`
- `DELETE /api/v1/everybody/organizations/:organizationId/groups/:groupId`
- `PUT /api/v1/everybody/organizations/:organizationId/groups/:groupId/members` body `{ studentIds: [] }`

**Auth:** owner/admin (respect plan entitlements if groups are plan-gated).  
**Response item:** `{ id, name, description?, memberCount, studentIds?, createdAt, updatedAt }` with validation (unique name per org, student must belong to org).  
**Why needed:** The baseline UI had a Groups tab with fake local state; it was replaced with an honest unavailable state because nothing persisted (F09). If groups are required for assigning exams/students before upcoming exams, implement backend first.

---

## B09 — Unified platform activity / audit event feed

**Endpoint:** `GET /api/v1/admin/activity` or extend existing `GET /api/admin/activity`  
**Query:** `q`, `action`, `actorId`, `targetType`, `targetId`, `from`, `to`, `page`, `limit`, `sort`.  
**Required event envelope (stable, no sensitive PII beyond necessary identifiers):**

```json
{
  "id": "evt_...",
  "occurredAt": "2026-12-27T10:00:00.000Z",
  "actor": { "id": "u1", "fullName": "Feranmi Oresajo", "role": "super_admin" },
  "action": "SUBSCRIPTION_PAYMENT_CONFIRMED",
  "target": { "type": "Organization", "id": "org1", "label": "Grace CBT" },
  "metadata": { "reference": "SUB-AB12CD", "amountKobo": 700000, "planKey": "pro" },
  "request": { "ip": "...", "userAgent": "..." }
}
```

**Events that must be emitted (at minimum):** user registration/verification/status change, organization create/update/suspend/reinstate, staff invitation accepted/revoked, exam create/publish/unpublish/delete, exam attempt completion (aggregate or reference only; avoid answer-key exposure), question flag/feedback resolution, subscription create/activate/expire/cancel/change, payment checkout initiated/confirmed/failed/refunded, plan definition edit, admin token/API changes.  
**Why needed:** Admin activity currently mostly reflects admin actions; operators need a full operational timeline for incidents and trust (F17). Do not fabricate this trail in frontend.

---

## B10 — Admin organisation plan endpoint correction

**Current risky endpoint:** `PATCH /api/v1/admin/everybody/:organizationId/plan`  
**Problem:** Body `{ key, priceMinor, available }` updates global `PlanDefinition` for plan key `key`, not the specified organisation's subscription/override; returns `{ org, planDef }`. It is mis-scoped and dangerous if exposed as per-organisation editing (F16).  
**Required decision/fix:** either:

1. **Deprecate/remove** it (plan price/availability already managed via `/api/admin/settings` / plan definitions), or
2. **Make it explicitly global** (`PATCH /api/admin/plans/:key`) with super-admin guard + audit, and add a **separate** organisation-scoped endpoint only if business wants overrides, e.g. `PATCH /api/v1/admin/everybody/:organizationId/subscription` body `{ planKey?, status?, trialEndsAt?, graceEndsAt?, reason }` with strict validation, audit, and billing/entitlement semantics.  
**Frontend status:** Not exposed in the new organisation UI.

---

## B11 — Payment verification response contract clarification

**Existing endpoints:** `GET /api/v1/everybody/organizations/:orgId/subscriptions/:subId/verify`, `.../payment-status`, `GET /api/v1/everybody/payments/verify`, plus student billing status endpoints.  
**Finding:** Organisation verify/status responses always include `subscription` (context), while `payment.status` carries the actual payment state. The frontend previously treated `subscription` presence as success; fixed to rely on normalized normalized payment status (`paid`/`success`) only.  
**Requested backend contract clarification (not necessarily code change):**

```json
{
  "status": "paid | pending | failed | abandoned | refunded",
  "payment": { "reference": "...", "status": "paid | initialized | failed | abandoned | refunded", "amountKobo": 700000, "currency": "NGN", "paidAt": "...", "verifiedAt": "..." },
  "subscription": { "id": "...", "planKey": "pro", "status": "active", "currentPeriodEnd": "..." }
}
```

- Guarantee `status` and `payment.status` are present and authoritative for payment outcome; document that `subscription` presence does not imply payment success.
- Keep idempotent verification and webhook-confirmed activation (already implemented server-side per inspection).
- For failed/pending responses, frontend should never show “Payment received” until normalized status is success (fixed with tests).

---

## B12 — Optional consolidated organisation workspace overview

**Endpoint:** `GET /api/v1/everybody/organizations/:organizationId/overview`  
**Auth:** org owner/admin.  
**Suggested response:** `{ subscription summary, counts: { students, publishedExams, draftExams, pendingInvitations, staff }, recentExams: [...], earnings30d, payoutStatus, domainsSummary }`.  
**Why useful:** Workspace overview currently makes separate calls to site/exams/students/earnings/domains/subscription; a consolidated endpoint reduces requests on poor mobile networks and includes pending invitations once B06 exists. Not blocking; frontend works with existing endpoints today.

---

## Out of scope / explicitly not done in frontend

- Do not bypass membership/role guards or add admin access to membership-scoped endpoints.
- Do not infer payment success from redirect URLs or `subscription` objects.
- Do not merge/delete/transfer organisations automatically.
- Do not hardcode platform metrics or fallback revenue/org counts in production UI.
- Do not modify any backend files in this assignment.
