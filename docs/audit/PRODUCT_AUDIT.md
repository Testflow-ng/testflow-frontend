# TestFlow — Product Audit & Feature Inventory

Date: 2026-12-27  
Frontend baseline: `origin/main` @ `8ae3e7f` on branch `redesign` (prior dirty tree preserved in stash; backend untouched).  
Method: full route/page/feature inspection, API integration audit against the frontend code and read-only backend routes/controllers/models, build/lint/test verification. No production database access was used; production counts (for example exact number of organisations) are verified by the live API/admin UI, not assumed here.

## 1. Product inventory by user role

### Public / marketing
- `/` Homepage (hero, approach, two-path students/institutions section added, subjects, how it works, FAQ, CTA) — `HomePage.jsx`, `landing.css`.
- `/everybody` Testflow for Everyone institutional landing (plans from `/api/v1/everybody/plans`, features, audience, FAQ) — `EverybodyLandingPage`, `LandingTemplate`.
- `/ads`, `/ads/terms`, `/ads/rules` TestFlow Ads + legal/marketing.
- `/eddyrus` Eddyrus Media company page.
- `/privacy`, `/terms`, `/help`, `/question/:id` (public shareable question), `/library/:courseSlug` (public course shelf), `/ui-kit` (internal component catalogue).
- `/invitations/accept`, `/oauth/authorize` (public entry points for org invitations/SSO-like flow).
- Auth: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/ads/signin`, `/ads/register`, `/everybody/signin|register` (feature-flagged via `AUTH_ENABLED`).
- Plan discovery: `/everybody#plans` for organisations; `/billing` for students; `/workspace/billing` for existing organisations.

### Student experience (authenticated)
- `/dashboard` readiness ledger (streak, readiness score, weakest/strongest subject, unfinished papers, recent papers, quick links).
- `/courses` course discovery, pin courses, start exam dialog.
- Exam flow: `/exam/:id` runtime (full-screen takeover; server-authoritative timer/answers/scoring; keyboard shortcuts; flags/review; calculator; focus-loss strikes; submit; resume; beforeunload; offline behavior), `/exam/:id/result` result/review + post-exam ad gate, `/exam/:id/report` printable report.
- `/progress` (history/progress/achievements), `/history` redirects to `/progress`.
- `/library`, `/library/:id/read` (authenticated reader; public course routes separate), `/profile`, `/profile/bookmarks`, `/settings`, `/settings/notifications`, `/settings/feedback`.
- `/live` Live CBT hub and `/live/:code`, `/live-cbt/:code` real-time rooms.
- `/ai-study` (coming-soon/placeholder experience), `/post-utme` (coming soon), `/hall-of-fame`, `/achievements`.
- `/billing`, `/billing/complete`, `/billing/invoices`, `/profile/invoices` (student Plus pass/payments).
- `/everybody/authorize`, `/everybody/start` (organisation launch/onboarding from a student account).

### Organisation workspace (owner/admin/examiner as allowed by backend)
- `/workspace` overview (upgraded: real plan summary, students, exam counts, live/draft, earnings, recent exams, setup checklist, loading/error states).
- `/workspace/exams`, `/workspace/exams/:examId` (exam settings, questions, rules/integrity, results, publish/unpublish, retake grants, share link).
- `/workspace/banks`, `/workspace/banks/:bankId`; `/workspace/questions` redirects to banks.
- `/workspace/students`, `/workspace/students/:studentId` (student list/status/suspend, detail record with attempts/score charts; Groups tab now honest unavailable state).
- `/workspace/team` (staff members, invite dialog), `/workspace/announcements`, `/workspace/reports` (reported questions), `/workspace/library` (flag-gated), `/workspace/payments` (earnings/payout/wallet/withdrawals/receipts/CSV/PDF), `/workspace/domains` (subdomain/custom domains/DNS), `/workspace/billing`, `/workspace/billing/complete`, `/workspace/billing/checkout` (plan/checkout/payment history), `/workspace/website` (flag-gated coming soon if disabled).
- Organisation onboarding: `/everybody/start`; invitation accept; authorization page.

### Admin command centre (`/admin`, `RequireAdmin` admin/super_admin; some endpoints super_admin only)
- Existing: Overview, Broadcast, Users, Questions (+ editor/bulk import), Subjects, Library (books/notes/publish/search), Problems (question flags), Feedback, Verifications, Ads, Audit log, Settings (pricing/plans/retention/API tokens).
- Added/redesigned in this branch: Overview (platform totals + admin account count + role-aware org summary + operations + existing charts/queues), Organizations directory (super-admin), Organization profile (identity/lifecycle/suspect relationships/explicit gaps), Examinations (real session health + boundary), Subscriptions & billing (live plan catalogue + status definitions + boundary), role-aware nav/mobile nav.

### Tenant / organisation-owned student portal
- Hostname-detected tenant app (`features/tenant/*`): public site rendering, tenant auth/login/register, Google complete, set password, portal, exam sitting/results, payment complete, branding/theme, ads. Uses `/api/v1/public/*` with tenant tokens. Preserved.

### Other products
- Ads advertiser placeholder/dashboard routes and admin Ads management (review queue, payments/refunds, house ads, settings, health); not the primary TestFlow student/org product, preserved untouched except shared design system.
- UI Kit at `/ui-kit` documents shared components.

## 2. Feature state classification (grounded findings)

### Works correctly (verified by inspection/tests; not all manually run against live backend)
- Authentication guards and product membership switching (`AuthProvider`, `RequireAuth`, `PublicOnly`, `RequireAdmin`, `WorkspaceLayout` staff-only org selection). 30-minute idle auto-logout.
- Examination runtime core: server session fetch, per-question answer persistence calls, server expiry deadline driving timer, focus-loss strike reporting, review/submit confirmation, result route, review states with icon+text, no answer key leakage in session serialization (backend model transform), PWA `/exam/` navigation denylist so stale shell is not used.
- Exam answering failure handling improved in this branch (save warning, submit retry/no false redirect).
- Organisation exam flow: question authoring/import/bank picking, integrity/rules settings, publish checks (payout/plan checks), results table/CSV, retake grants, live counts.
- Organisation billing state machine: idempotency keys, pending recovery, 6s polling, manual refresh, terminal states, payment vs subscription fields (workspace plan page), tests cover idempotency/clear rules and callback states.
- Admin queues: question flags, feedback reply/close, Post-UTME verifications, library books/notes CRUD/publish, API tokens, retention sweep, ads.
- PWA shell/offline banner existence and reduced-motion handling.

### Works but poor UX (improved this branch where feasible)
- Admin navigation lacked operational sections and role filtering → expanded and role-aware.
- Admin overview lacked organisation/admin-count/operational entry points → expanded.
- Admin users lacked account overview and last-active context → added detail modal/column with safe fields; server filters still missing.
- Organisation overview lacked plan health/recent exams/errors → redesigned.
- Public homepage used outdated hardcoded metrics and weak institutional explanation → real stats + two-path section.
- Admin activity/billing/exams had no screen for operational questions → screens with honest boundaries.

### Partially implemented / broken / misleading (found)
- **Critical:** org payment callback showed success on any subscription object (fixed + tests).
- **Critical:** silent answer/submit failures and false “will sync” offline claim (mitigated; full offline queue not implemented).
- Fake local “Groups” state in workspace students (removed, honest unavailable state).
- Public marketing components triggered authenticated org API requests while signed out (fixed).
- Admin org plan edit endpoint mis-scoped to global plan definition (not exposed; backend fix required).
- Admin org API restricted to super_admin and lacks operational fields (directory/profile built on exposed fields; backend required).
- Admin billing/subscriptions/payments and platform-wide exams have no admin API (boundary screens; backend required).
- Pending invitations have no listing endpoint (gap).
- Backend account suspension stored in `isEmailVerified` (semantics flaw; frontend labels as account status; backend schema fix required).

### Depends on missing backend capabilities
See `BACKEND_DEPENDENCY_REGISTER.md`: org profile summary fields/filters, duplicate signals/resolution, admin billing/payments, admin examinations, admin user filters/detail, pending invitations, groups, unified audit events, explicit account status, org plan endpoint correction, payment response clarification.

### Redundant / confusing
- Admin user status conflated verification/suspension.
- Misleading admin org plan endpoint.
- Workspace Groups non-persistent UI.
- Two marketing CSS systems/homepage not on shared template (maintainability debt, documented P3).
- Large main JS bundle/precache on mobile networks.

## 3. User journey findings

### Student journey
1. **Discover → register → dashboard**: clear; marketing now clarifies independent vs institution path. Dashboard answers readiness, weakest/strongest subject, unfinished papers, recent papers and next action. Does not overload.
2. **Choose course → instructions/start → sit exam → submit → result/review**: well-designed exam shell with fixed distraction-free takeover and strong integrity logic. Main risk is network failure during answer save/submit/offline (F02) and no true offline sync despite backend sync endpoints.
3. **Results/history/progress**: review keeps icon/text for correctness; score bands use text+color; printable report exists. Keep protected.
4. **Library/courses/profile/settings**: modern shared components; loading/empty/error states mostly present; library access flags honoured.
5. **Reports/feedback**: student can report broken questions and send feedback; admin queues exist.

### Organisation journey
1. **Launch/enrol**: `/everybody` explains plans, `/everybody/start` creates org; invitations flow exists. Pending invitation visibility missing after send.
2. **Overview**: now shows plan state, students, live/draft exams, earnings, recent exams, setup steps; errors/loading handled.
3. **Exam creation → questions → rules → publish → share → results**: comprehensive; publishing prerequisites visible (payout, plan, questions); plan locks clear.
4. **Students**: list/search/suspend/detail record works. Groups absent (honest state now).
5. **Billing**: plan comparison/checkout/history works with bank transfer; callback bug fixed. Pending cancel UI and status label normalization still recommended.
6. **Payments (student→org)**: earnings/wallet/payout/withdrawal/receipts/CSV/PDF exist; plan-gated to Studio appropriately.
7. **Team/domains/announcements/reports**: functional; team lacks pending invitation status.

### Admin journey
1. **Understand platform**: Overview now shows students, admins, organizations (super-admin), active now, exams taken, platform average, questions, subjects, needs-attention queues, operations links, charts, recent users/activity. Subscription/payment metrics remain unavailable (boundary).
2. **Inspect users**: search/pagination/add/reset/Student Pass/suspend/delete (super)/detail; missing server-side role/status/recent filters.
3. **Inspect organisations**: directory/search/status/summary/lifecycle actions/profile/suspected relationships with explicit gaps; normal admins blocked by backend role.
4. **Billing**: plan catalogue + status definitions + boundary; no real org billing visibility yet (critical backend dependency).
5. **Examinations**: platform session health real; org exam operations missing backend endpoint.
6. **Support queues**: question flags, feedback, verifications, ads, audit log, settings all usable.

## 4. Organisation and subscription visibility assessment

**What an organisation admin can answer today:** plan name/status/price/interval/period end/trial/ads setting/scheduled change (Plan page + new Overview card), student total, exam totals/published/draft, earnings 30d, domains, staff members, payment history to Testflow, student payment history (Studio), payout/wallet status. Cannot see pending invitations list/count or groups.

**What the TestFlow admin team can answer today:** user counts/activity/content/usage aggregates, admin accounts, organization directory count/status/identity/contact/timezone/created (super-admin only), suspected duplicate signals on limited fields, audit actions, question/feedback/verification/ads queues, plan catalogue definitions. **Cannot answer** paying organisations, free/trial/expired/cancelled subscriptions, payment ledger/failed/pending/reversed payments, verified revenue, owner identity, per-org student/staff/exam counts, per-org exam schedule/participation/results, domains/last activity, pending invites, full platform event feed. This is the largest operational gap and is documented with exact backend contracts.

## 5. Duplicate organisation investigation summary

With only name/slug/contactEmail/timezone/createdAt/status exposed, the frontend now compares all loaded organisations for: exact contact email (strong), shared non-public email domain, normalized/contained name similarity, normalized slug collision. Results are advisory “relationship review” cards with evidence labels, coverage note and explicit “signals, not proof; never auto-merge”. Production duplicate status and exact org count cannot be verified from this environment; no destructive or automatic actions exist. Reliable investigation needs owner identity, verified domains, membership overlap and payment identity (backend dependency B02). Full detail in `DUPLICATE_ORGANIZATION_INVESTIGATION.md`.

## 6. Recommended information architecture (current + target)

**Student (current)** — Home/Dashboard; CBT (Courses → exam); Live CBT; Library; Progress; Hall of Fame; Achievements; Profile; Settings; Notifications; Billing; Feedback; Post-UTME/AI (honest soon states). Keep compact mobile nav (Home, CBT, Live CBT, Library, Settings).

**Organisation workspace** — Overview; Exams; Question banks; Students (+ future Groups); Team (+ future Invitations); Announcements; Reported questions; Payments (earnings/payout/withdrawals); Library (when enabled); Domains; Billing/Plan. Matches existing nav; add pending invitations to Team/Overview when backend lands.

**Admin command centre (now)**
- Overview (platform totals, needs attention, operations, charts, recent users/activity)
- Organizations (super-admin directory + profile + relationship review) → future: org health filters, duplicate resolution
- Users (students/admins + detail; future filters)
- Examinations (session health; future org exam list)
- Questions / Library / Subjects (content operations)
- Problems / Feedback / Verifications / Ads (queues)
- Subscriptions & billing (plan catalogue + definitions; future billing overview/payment ledger)
- Broadcast (communications)
- Audit log (accountability)
- Settings (pricing/plans, retention, API tokens)
This is logical, role-aware and extensible without putting everything on one screen.

## 7. Prioritisation and execution plan

### P0 — Immediate operational risks (exam/financial correctness)
- Fixed: org payment callback false success (F01) + tests.
- Mitigated: exam save/submit failure visibility and truthful offline banner (F02); **remaining:** design/implement true offline queue or enforce online sitting; manual QA run-through.
- Release gate: verify exam runtime end-to-end (start, save, flag, resume, focus strike, timeout submit, manual submit, network loss/retry, result, review) on phone and laptop with real backend before exams.
- Backend clarification: payment verification contract and product subscription webhook/status verification in staging.

### P1 — Essential product experience & operations
- Backend: admin org profile summary fields/filters (B01), admin billing overview/payments (B03), admin exams (B04), admin user filters/detail + explicit suspension field (B05/B07), pending invitations (B06).
- Frontend follow-up: wire these endpoints when available; workspace cancel-unpaid checkout via existing backend endpoint; normalize workspace checkout status labels; add pending invitations to Team/Overview.
- QA: full manual test matrix on all roles; verify expired/suspended access rules.

### P2 — Product maturity
- Server-side duplicate investigation + safe approved resolution workflow (B02).
- Unified platform activity event envelope/feed (B09).
- Student groups backend + real UI (B08); organisation overview consolidated endpoint (B12).
- Performance: code-split admin/workspace routes, reduce precache size for mobile data; measure under throttled network.
- Marketing: converge homepage onto shared LandingTemplate/marketing primitives; review claims/pricing copy; SEO/prerender check for new section (client only stats are fine, noindex not needed).
- Admin UX: server-side sorting/filtering everywhere; export/ops tooling; better financial reconciliation views.

### P3 — Future enhancements / polish
- Token cleanup of shell/nav hardcoded colors (requires sidebar sign-off).
- Deeper analytics/trends once historical backend data exists (do not fabricate charts).
- Dark mode (parked per design system).
- Additional onboarding personalisation, AI study, Post-UTME (only when real capabilities exist).

## 8. Verification approach for release

See `TESTING_VERIFICATION_REPORT.md`. At minimum before upcoming exams: automated suite green, build green, staged end-to-end manual verification with real backend for student org admin, and explicit sign-off on F02/offline policy and B11 billing contract.
