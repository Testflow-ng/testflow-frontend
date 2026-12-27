# TestFlow — Testing & Verification Report

Date: 2026-12-27 (updated after full visual redesign follow-up)  
Branch: `redesign` (created from `origin/main` @ `8ae3e7f`; prior dirty uncommitted redesign preserved in stash).  
Environment: frontend repository only; no live backend, staging database, production data, or real browser automation was available to this agent.

## 1. Environment / commands

| Check | Command | Result |
|---|---|---|
| Production build | `npm run build` | **Passed** (Vite + PWA build; `dist/sw.js` generated). Warning: main chunk ~2.09 MB (gzip ~594 kB), precache 246 entries / ~7.2 MB — existing performance debt (F18), not a build failure. |
| Lint (touched files) | `npx eslint <all touched/new files>` | **Passed** with 0 errors and 0 warnings after fixing two exhaustive-deps warnings in new admin screens. |
| Focused unit tests | `npx vitest run` on targeted files | **Passed**: duplicate signals 6/6, routes 5/5, `BillingCompleteScreen` 14/14, `OrganizationsScreen` 3/3, `AdminBillingScreen` 1/1, `BillingPage` 8/8 alone, `BillingScreen` 19/19 alone. |
| Full test suite (run once in parallel with build) | `npm test` | 182 passed, 3 failed (185 total). Failures were timing-related under CPU contention: `BillingPage.test.jsx` “Wema Bank” timeout passed 8/8 when rerun alone; `ApiTokensCard.test.jsx` had 1–2 5-second timeouts, including the same pre-existing failure seen at baseline (171/172 baseline). Rerun of `ApiTokensCard.test.jsx` alone: 5 passed, 1 pre-existing timeout. No failures in new/modified logic tests. |

## 2. Baseline (before our changes)

- `npm test` on clean `origin/main`: 172 tests, **171 passed / 1 failed** — pre-existing `ApiTokensCard.test.jsx > lets a normal admin create a read+draft token...` timed out at 5s in this environment.
- `npm run build` on baseline: passed with same large-chunk warning.

## 3. Tests added/changed in this branch

| File | Purpose | Result |
|---|---|---|
| `src/features/admin/organizations/duplicates.test.js` (new) | Verifies name normalisation, public-vs-org email domains, same-contact-email strong signal, domain+name signal, no false positive on generic shared word, per-org relationship filter. | 6/6 pass |
| `src/features/workspace/screens/BillingCompleteScreen.test.jsx` (updated) | Replaced the test that codified the bug (“subscription object = success”) with tests proving pending/failed payment + subscription object does **not** show “Payment received”. Kept callback/paid/failure/pending/retry tests. | 14/14 pass |
| `src/routes/router.test.js` (updated) | Verifies `/admin/organizations`, `/admin/organizations/:organizationId`, `/admin/examinations`, `/admin/billing` route matching; existing public/auth library route tests kept. | 5/5 pass |
| `src/features/admin/screens/OrganizationsScreen.test.jsx` (new) | Verifies list/status rendering, relationship review with “Signals, not proof” and no merge/delete actions, and super-admin gate for normal admin. | 3/3 pass |
| `src/features/admin/screens/AdminBillingScreen.test.jsx` (new) | Verifies live plan catalogue rendering and explicit backend boundary/status definitions (no fake totals). | 1/1 pass |

## 3b. Visual redesign follow-up verification

- `npm run lint` — passes with 0 errors / 0 warnings after the visual redesign.
- `npm run build` — passes after the visual redesign (Vite + PWA; existing large-chunk warning remains).
- Targeted tests after redesign: duplicate signals, routes, payment callback, admin organization/billing screens, workspace BillingScreen and student BillingPage — all passed.
- Headless Chrome visual verification (dev bypass, 1440px desktop + 390px mobile) confirmed rendering of:
  - editorial landing hero/board/approach/two-path/subjects/stats band and mobile layout;
  - student dashboard with dark ink sidebar, ruled readiness ledger, recent/unfinished sections and mobile dock;
  - admin overview with dark sidebar, stat cards, attention queues, operations cards and charts;
  - organisation onboarding and workspace overview (plan summary, recent exams, setup checklist);
  - auth screen (editorial split card / indigo panel) and footer.
- Confirmed Solar linear icons render in the app shell and forms and that the Flo mascot no longer appears.
- Screenshot pass caught and fixed: excessive hero min-height on tall viewports, “undefined papers” on strongest-subject row, and lingering mascot slots replaced with icons.
- Additional follow-up browser checks after onboarding/auth/courses/settings polish: desktop and mobile onboarding, courses, settings, profile, workspace exams, library, exam result, home and auth screenshots reviewed; sidebar active-state double highlight fixed.
- Remaining caveat: screenshots used dev mock data; live backend integration and full manual QA checklist below remain required.

## 4. Verification classification (honest status)

### Verified working (automated / code-level)
- Production build compiles; no new lint errors/warnings on touched files.
- Organisation payment callback no longer trusts `subscription` object as success; pending/failed states tested.
- Duplicate-signal logic deterministic and false-positive-tested.
- New admin routes are wired and tested for matching.
- Admin organization/billing screens render with expected data and honest boundaries under component tests.
- Public landing query gating and homepage stats code compile; no syntax/runtime build errors.
- Exam runtime changes compile: save error notice, failed submit stays on paper with retry (no redirect/ad-due), truthful offline banner copy. (No automated runtime integration test exists for this with a real session; existing suite does not cover runtime failure branches.)

### Implemented but not fully verified (requires live backend + browser/device manual pass)
- Admin organizations directory/profile/suspend/reinstate against real `/api/v1/admin/everybody` (super_admin) with real auth/CSRF cookies.
- Admin overview org summary data and role filtering in live app.
- Workspace overview plan card, published/draft/recent exams, loading/error states against real workspace APIs.
- Workspace Billing “Cancel payment” action wiring to existing backend cancel endpoint (added `wsApi.cancelSubscriptionCheckout`, UI button; no new automated test; backend contract inspected).
- Marketing homepage live stats ticker with real `/api/public/stats`, responsive two-path section on mobile/desktop, public landing no protected call.
- Admin Billing plan catalogue from real public plans endpoint.
- Admin Users detail modal with real user payload shapes (e.g. memberships/lastActiveAt/lastLoginAt availability varies by backend response).
- Student/workspace/tenant existing flows regression: build + existing tests passed; no full manual walkthrough in real browser was performed here.

### Blocked by backend dependencies (frontend boundary built; cannot verify live)
- Admin organisation operational fields (owner/counts/exams/subscription/payment/domain/last activity) and admin read-only access.
- Duplicate investigation reliable evidence / resolution workflow.
- Admin billing overview and payment ledger; admin examinations list/detail; admin user server-side filters/detail; explicit account suspension field; pending invitations list; groups; unified event feed; corrected org plan edit endpoint.
- Real end-to-end bank-transfer confirmation with Paystack/staging is required before financial sign-off.

### Not implemented (documented, deliberately not faked)
- True offline exam answer outbox/sync in the web frontend. Backend sync routes exist; frontend has no queue. Current behavior now tells student when save fails and requires reconnection; no false sync claim.
- Saved student groups UI (honest unavailable state shown).
- Server-side duplicate merge/transfer (must be backend + human approval).
- Full visual token cleanup of sidebar/nav hardcoded colors (requires sidebar sign-off per project rules).
- Code-splitting/precache size reduction (P2 performance work).

## 5. Manual QA checklist required before release (especially before examinations)

**Student**
- [ ] Register/login/verify/forgot-reset; expired session redirect + login notice; public pages do not trigger protected org calls.
- [ ] Dashboard loading/empty/error/recent/unfinished; courses pin/start.
- [ ] Exam start dialog; answer save success and forced network failure notice; resume unfinished; refresh/reopen; focus-loss strikes; timer expiry auto-submit; manual submit success and simulated failure/retry; result review; report print; share.
- [ ] Offline banner honesty; confirm no “will sync” claim without queue.
- [ ] Progress/history, library reader/public course page, profile/settings/notifications/feedback.
- [ ] Student billing checkout pending/paid/failed/cancel/complete; invoices.

**Organisation**
- [ ] Create org/onboarding; owner/admin/examiner/student role boundaries; suspension/expired plan behavior.
- [ ] Overview real numbers vs APIs, plan card statuses (free/pro/studio/trial/expired/past_due), recent exams, loading/error retry.
- [ ] Exams create/questions/import/bank/rules/integrity/publish prerequisites/share/results/CSV.
- [ ] Students list/search/suspend/detail; groups tab honest state.
- [ ] Team invite; note pending list still unavailable.
- [ ] Billing compare/start/checkout transfer/poll/recover/refresh/cancel unpaid paid-after-arrival safety; callback paid/failed/pending.
- [ ] Payments/earnings/payout/wallet/withdrawals/receipts/CSV/PDF.
- [ ] Domains/announcements/reports/library.

**Admin**
- [ ] Overview metrics/links/role-aware org summary (super_admin vs admin), queues, audit log.
- [ ] Organizations directory search/status/filter/pagination, profile identity, suspend/reinstate required reason + audit event, relationship review signals and coverage.
- [ ] Users search/add/reset/Student Pass/suspend/delete(super)/detail modal privacy; missing server filters acknowledged.
- [ ] Examinations/Analytics existing admin screens; new examination session health + boundary.
- [ ] Billing plan catalogue/status definitions + boundary.
- [ ] Questions/Library/Subjects/Problems/Feedback/Verifications/Ads/Broadcast/Settings broadcast and retention.

**General**
- [ ] 360px mobile, 768 tablet, 1280/1440 desktop for changed pages; keyboard-only focus; reduced-motion; no horizontal scroll.
- [ ] Loading/empty/error states on all changed screens; refresh on deep links `/admin/organizations/:id`, `/admin/billing`, etc.

## 6. Remaining release blockers / cautions

1. **Exam network failure policy**: changed UI now avoids false success claims, but full offline answer reliability is unresolved. Decide with backend/QA before upcoming exams; do not advertise offline sync.
2. **Financial contract**: backend should confirm/document that payment verification callers rely on `payment.status`/top-level status, not subscription presence; test in staging with Paystack bank transfer (pending → paid, failed, abandoned/refunded).
3. **Backend operational endpoints** (B01/B03/B04/B05/B06/B07) are required for a complete admin command centre; current UI honestly marks gaps.
4. **Pre-existing flaky test** `ApiTokensCard` timeout in this environment should be stabilised separately (unrelated to this branch).
5. **Manual full-stack verification** is still mandatory; automated tests here are unit/component/build-level only.
