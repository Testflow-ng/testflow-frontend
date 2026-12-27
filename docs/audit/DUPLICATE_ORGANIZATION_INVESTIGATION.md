# TestFlow — Duplicate Organization Investigation

Date: 2026-12-27  
Scope: frontend repository and read-only backend contract inspection. No production database or production student/org data was queried or mutated.

## 1. Why this cannot be a frontend-only conclusion

The brief noted that some people may have created multiple organisations and that the exact organisation count requires verification. From this environment we can verify the *code paths and API contracts*, not production records. The exact count will come from the live admin endpoint/UI; production data was not accessed.

The current admin API exposes only these organisation fields:

- `name`
- `slug` (subdomain identifier)
- `status` (`active | suspended | closed`)
- `contactEmail`
- `timezone`
- `createdAt` (list/detail; detail omits timestamps in the current controller)

It does **not** expose: owner user ID/name/email, verified email domains, member accounts, staff, exams, subscriptions, payments, custom domains or last activity. There is no duplicate-review/merge endpoint.

Therefore a name match alone cannot prove duplication, and no automatic merge could be considered safe.

## 2. What was built (advisory, human-review only)

### Detection logic
Pure frontend utility: `src/features/admin/organizations/duplicates.js`  
Tests: `src/features/admin/organizations/duplicates.test.js`

Signals compared across all loaded organisations:

| Signal | Rule | Evidence weight | Caveat |
|---|---|---|---|
| Same contact email | Exact lowercase/trimmed equality | Strong (+4) | Shared admin email may be intentional (e.g. consultant/group) |
| Same non-public email domain | Domain equal, ignoring public providers (gmail, yahoo, outlook, icloud, proton, etc.) | Moderate (+2) | Many schools share a domain legitimately (e.g. university departments) |
| Same normalised name | Lowercase, accents removed, punctuation/suffixes (ltd/limited/plc/inc/the/and) normalised | Strong (+3) | Still not proof |
| Similar name | Significant-token containment or high Jaccard similarity (generic tokens like cbt/school/academy/centre/test/exam ignored) | Weak (+1) | Deliberately conservative to avoid generic-word false positives |
| Normalised subdomain collision | Slug stripped to `[a-z0-9]` equal | Moderate (+2) | Unique slugs normally make this rare |

Output: pairs sorted by strength with stable pair IDs, reasons, confidence label (“Strong signal” vs “Review needed”). `signalsForOrganization(orgs, id)` filters relationships for a profile.

### UI experience
- `/admin/organizations` (super-admin only; screen also guards itself): summary cards (total, active, suspended, relationship signals), search by name/slug/email/ID, status filter, directory table, and a **Relationship review** tab.
- Relationship cards show both organisations side by side with status, links to profiles, evidence chips, confidence/strength, and a prominent “Signals, not proof” notice: no merge/delete/transfer/deactivate actions exist.
- `/admin/organizations/:organizationId`: profile with supported identity fields (name, ID, slug, contact email, timezone, created/updated), lifecycle actions (suspend/reinstate with required written reason and audit note), related suspected relationships, and an explicit operational-data gap panel.
- Coverage limit: `listAllOrganizations` loads the backend paginated list (100/page, capped at 20 pages / 2,000 orgs) and the UI states when review is incomplete. With 13–18 organisations this comfortably loads all records; the cap should still move server-side as the platform grows.

## 3. What we can and cannot conclude

**Can conclude (code/contract):**
- Frontend did not previously provide any organisation management or duplicate review.
- Existing admin API is insufficient to establish true duplicates or safely resolve them.
- The implemented signals are deterministic and tested against false positives like “Grace CBT” vs “Grace Academy” (generic word only).
- No automated destructive action is taken.

**Cannot conclude without production/backend access:**
- The exact number of organisations (verify from live admin directory total).
- Which organisations are actually duplicates.
- Whether an owner has multiple organisations intentionally (e.g. multiple centres/campuses) or accidentally.
- Billing/payment ownership equivalence.

## 4. Backend functionality needed for reliable investigation and safe resolution

Detailed contract in `BACKEND_DEPENDENCY_REGISTER.md` (B01, B02). Minimum fields for evidence:

- Owner account: `owner.id`, `owner.fullName`, `owner.email`, ownership creation date.
- Verified email domains associated with the organisation (not just contact email free-text).
- Membership overlap counts between candidate organisations (staff/student accounts, by role).
- Verified custom domains and subdomains.
- Payment identity/billing contact/subscription ownership; avoid exposing raw payment credentials.
- Organization-level audit timestamps (created, last activity, last payment, last exam).

Proposed backend endpoints:
1. `GET /api/v1/admin/organizations/duplicate-signals` (server computes evidence using owner/domain/membership/name signals; returns explainable evidence, not just a score).
2. `POST /api/v1/admin/organizations/duplicate-signals/:id/resolve` with approved decision (`not_duplicate | linked | merged_into`), target org, required reason, actor/time/audit log.
3. Any merge must be a carefully specified backend operation with a data migration plan (memberships, students, exams, question banks, library books, payments, subscriptions, domains, audit) and rollback/soft-archive strategy. It should not be triggered automatically from frontend.

## 5. Recommended human review process

1. Sort review queue by strongest evidence (same owner + same verified domain + member overlap).
2. Open both profiles; verify ownership/contact by a documented channel; note that shared public domain or similar name alone is insufficient.
3. Record decision `not_duplicate` or escalate for approved merge/transfer.
4. If merged later via backend, retain an immutable link/audit record from old org ID to surviving org, preserve payments/subscription history and notify affected admins/students.

## 6. Current git/API integration points

- `adminApi.listAllOrganizations`, `getOrganization`, `suspendOrganization`, `reinstateOrganization` in `src/features/admin/api.js`.
- `OrganizationsScreen.jsx`, `OrganizationDetailScreen.jsx`.
- Duplicate logic + tests as above.
- Routes `/admin/organizations` and `/admin/organizations/:organizationId` (tested in `router.test.js`).
- Dev-only sample orgs in `src/dev/mockAdminConsole.js` (clearly marked dev; not production data).
