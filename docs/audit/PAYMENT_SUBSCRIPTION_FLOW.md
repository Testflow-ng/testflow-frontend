# TestFlow — Payment & Subscription Flow Investigation

This document maps the implemented frontend + backend contracts inspected in the repo. Server authority is preserved: **payment success is only what the backend/provider confirms**, never a redirect URL or a subscription object by itself.

## 1. Product surfaces involved

| Surface | Route | Code | Purpose |
|---|---|---|---|
| Student Plus plan page | `/billing` | `features/billing/BillingPage.jsx`, `billing/api.js`, `useBilling.js` | Shows student pass products, starts Paystack bank-transfer checkout, recovers/polls pending checkout, cancels, lists purchases/invoices. |
| Student checkout callback | `/billing/complete` | `BillingCompletePage.jsx` + `PaymentReturnStatus` | Recovers reference, polls `checkoutStatus` + `refreshStatus`, shows paid/failed/pending. |
| Student invoices | `/billing/invoices`, `/profile/invoices` | `InvoicesPage.jsx` | Payment history. |
| Organisation plan page | `/workspace/billing` | `features/workspace/screens/BillingScreen.jsx` | Current plan, compare plans, start/renew/upgrade checkout, recover/poll pending, show transfer instructions, list subscription payments. |
| Organisation checkout page | `/workspace/billing/checkout` | `BillingCheckoutScreen.jsx` | Verification by reference, bank-transfer instructions, polling, manual “I’ve made payment” refresh, terminal states. |
| Organisation callback | `/workspace/billing/complete` | `BillingCompleteScreen.jsx` + `PaymentReturnStatus` | Verifies reference via org verify endpoint (or flat verify fallback), shows paid/failed/pending. |
| Onboarding / checkout initiation | `/everybody/start`, `/workspace/billing` | `OnboardingPage`, `wsApi.subscriptionCheckout` | Creates org and subscription; plan selection; checkout creation. |
| Admin billing | `/admin/billing` | `AdminBillingScreen.jsx` (new) | Published plan catalogue + status definitions + explicit backend boundary (no fake totals). |

## 2. Current student pass journey (inspected)

1. Student opens `/billing`; `useProducts` fetches real student products; `useEntitlement` fetches current entitlement.
2. Selecting a plan calls `billingApi.checkout(planKey, idempotencyKey)`. Idempotency key is reused from `localStorage` (`tf_student_idem_<planKey>`) until terminal state, preventing duplicate checkout attempts on retry.
3. Server returns a purchase/reference + bank transfer instructions. Frontend stores reference in `localStorage` (`tf_student_checkout_ref`), renders transfer instructions (`BankTransferInstructions`), and polls `refreshStatus(reference)` every 6s while pending.
4. User can click “I’ve made payment” → calls `refreshStatus`; it **does not** activate locally. Only normalized status `paid`/`success` transitions UI to success and invalidates `billing` queries.
5. Failure/expiry/cancel states are terminal and clear instructions; cancel endpoint cancels unpaid checkout server-side.
6. Callback `/billing/complete` polls up to 8× (2.5s apart) using `checkoutStatus` + `refreshStatus`; only normalized success shows “Payment received”; failure shows “Payment did not go through”; exhausted retries show pending (“Still confirming”). It does not use redirect query alone as proof.
7. History: `/billing/invoices` reads purchases list.

Observed strengths: idempotency, local recovery of pending reference, terminal failure handling, explicit error toasts, server polling, tests for callback states.

Observed gaps/risks: 
- Student paid-exam checkout redirects may be provider-specific; verify all Paystack return URLs include reference and membership access; frontend handles flat verify. 
- If a pending checkout’s instructions expire client-side, backend remains authority; UI copy should clarify expiry time from server. 
- No admin visibility (see below).

## 3. Current organisation subscription journey (inspected)

### Discovery / selection
- `/everybody` and `/workspace/billing` list plans from `GET /api/v1/everybody/plans` (`Pro`, `Studio`; Free is default).
- Workspace plan page (`BillingScreen`) shows current subscription from `GET /api/v1/everybody/subscription?organizationId=`. Real response shape (`orgConsole.controller.js` `consoleSubscription`): `{ subscription: { id, planKey, planName, status, priceMinor, currency, interval, currentPeriodStart, currentPeriodEnd, cancelAtPeriodEnd, pendingPlanKey, pendingPlanName, entitlements, adsEnabled, graceEndsAt, reference, provider, trial }, perks }`.

### Checkout initiation
- First paid plan (from Free or trial) → `POST /api/v1/everybody/organizations/:orgId/subscriptions/:subId/checkout` with `{ paymentMethod: 'paystack_bank_transfer', planKey }` and `Idempotency-Key` persisted in `localStorage` per org/sub/operation.
- Upgrade from paid plan → `POST /api/v1/everybody/subscriptions/:subId/upgrade` (prorated checkout; downgrade returns `{}` scheduled at period end).
- Renew → `POST /api/v1/everybody/subscriptions/:subId/renew` (full period checkout).
- Server creates/loads `SubscriptionPayment` (`initialized`) and returns reference + transfer instructions (native Paystack bank transfer). Provider never trusts client price; backend reads `PlanDefinition`.

### Waiting / confirmation
- `BillingScreen` stores pending `{ reference, operation }` in `localStorage` (`tf_org_checkout_<orgId>_<subId>`), recovers via `checkoutStatus` + `payment-status?refresh=true`, and polls `payment-status` every 6s.
- `BillingCompleteScreen` (callback) polls `verifySubscriptionPayment(orgId, subId, reference)` (or flat `verifyPayment(reference)` if org/sub missing) up to 8× / 2.5s; polls server; shows pending if not confirmed.
- Backend `verifySubscriptionPayment` calls `getSubscriptionPaymentStatus` with `refresh: true`; it checks provider, writes `paid`/`failed`, and only then activates via `settlePaid`/`activate`. Webhook path `POST /api/v1/everybody/subscriptions/webhook` verifies Paystack signature, checks amount/currency, is idempotent, and activates only on `charge.success`. “I have paid” claims never activate server-side.
- **Bug found and fixed (F01):** callback treated `res?.subscription` as success. Backend always includes `subscription` (pending/failed too). Now success requires `normalizePaymentStatus(res).isSuccess` (payment status `paid`/`success`). Tests updated to prove pending/failed + subscription stays pending/failed.

### Failure / expiry / cancellation
- Payment states from backend: `initialized`, `paid`, `failed`, `abandoned`, `refunded`; frontend normalizer maps failure states including `failed`, `expired`, `abandoned`, `cancelled/canceled`, `refunded`. Subscription states: `pending`, `active`, `past_due`, `expired`, `cancelled`.
- `BillingScreen` failure/cancel UI with retry/check again; workspace checkout cancel endpoint exists in API (`cancelCheckout` in backend) and UI cancel may be added if needed; current BillingScreen doesn't show a dedicated cancel-unpaid button on the checkout card (backend endpoint exists `POST .../checkout/cancel`; `wsApi` does not currently expose it). **Gap:** add cancel-unpaid action to workspace pending-transfer UI (backend contract exists).
- Expiry: backend lifecycle job handles subscription expiration/reminders; frontend displays status/period end and plan restrictions. Workspace overview now surfaces `expired`/`past_due`/`cancelled` with warning.

### History & invoices
- Org: `GET /api/v1/everybody/payments?organizationId=` (membership-scoped) returns subscription payment history; `/workspace/billing` shows `InvoiceTable`.
- Student: `billingApi.purchases` + `/billing/invoices`.
- Admin: **no platform-wide payment/subscription history endpoint** (B03).

### Ownership
- Student subscription belongs to the student account (`StudentEntitlement`/`StudentPurchase` per backend billing routes).
- Organisation subscription belongs to the organisation (owner/admin can manage; membership guard); payment verification checks payer membership of paying org. Admin oversight currently blocked by lack of role-safe endpoint.

## 4. Status semantics (must stay distinct)

| Dimension | States | Meaning | Frontend treatment |
|---|---|---|---|
| Payment / checkout | `initialized` / pending, `paid`, `failed`, `abandoned`/`expired`, `refunded` | What happened to money/attempt | Never show “Payment received” unless `paid`/`success`. Pending shows transfer instructions + polling. |
| Subscription | `active`, `pending`, `past_due`, `expired`, `cancelled` (plus trial) | Entitlement lifecycle | Shown as plan status with period end/trial; not equivalent to payment success. |
| Entitlement (student) | active/free/expired per billing API | What features student can use | Invalidated after confirmed payment only. |

## 5. Current checkout experience audit (UX)

**What is good**
- Native bank transfer instructions are reusable (`BankTransferInstructions`), copyable fields, expiry display, manual refresh, polling.
- Idempotency keys protect retries and are cleared per operation only on terminal outcomes (covered by `BillingScreen.test.jsx`).
- Pending checkout recovery after refresh is implemented (localStorage + server status).
- Callback is server-verified and bounded, with pending/failed/expired states.
- Student and org flows distinguish payment vs subscription visually mostly.

**Problems found**
1. **False success on org callback** (critical; fixed).
2. **No admin billing oversight** (high; backend required, `/admin/billing` boundary built).
3. **Workspace pending checkout cannot be cancelled from UI** despite backend `POST .../checkout/cancel` (medium). Frontend should expose cancel with confirmation; requires only wiring existing API.
4. **Raw state labels in workspace checkout** (`BillingCheckoutScreen` renders `status === 'initialized' ? 'Awaiting payment' : status`), so states like `abandoned`/`refunded` appear raw; normalise labels with `StatusBadge`.
5. **Expired plan effect copy**: workspace overview now says renew to unlock new exams; confirm exact backend entitlement behaviour for expired orgs so wording matches enforcement.
6. **Plan price editing scope confusion**: admin settings edits plans vs mis-scoped org plan endpoint (F16/B10); keep admin plan editing in one place with explicit scope.
7. **Test that codified wrong success rule** replaced with correct tests.
8. **Trial/free labels**: workspace plan summary now shows trial days/period end; ensure backend `trial` shape (`active/endsAt/daysLeft`) used consistently (current code handles it).

## 6. Recommended checkout flow (target)

1. **Plan selection** shows current plan, price, interval, renewal/expiry, trial state, and distinct “what changes now” (upgrade prorated vs downgrade at period end vs renew).
2. **Start checkout** calls server with idempotency key; server returns `{ reference, payment: { status: initialized }, transferInstructions }`.
3. **Pending state** shows amount, unique transfer reference, bank details, expiry, copy buttons, “Check payment status”, and “Cancel payment” (wired to existing backend endpoint with confirmation). Poll every ~6–8s and on visibility change; stop on terminal.
4. **Confirmation** happens only when server verification/webhook returns payment `paid`/`success`; then invalidate subscription/entitlement queries and show plan active with verified reference/amount/date. If verification is pending after bounded polling, show “Still confirming — we’ll keep checking” and allow manual recheck; never show success.
5. **Failure/expiry** shows plain reason if available, no charge claim unless provider says failed/abandoned, and a clear retry path that creates a new idempotent attempt only after terminal state.
6. **History** shows payments with distinct payment status and subscription period; admin (once B03 exists) can inspect same records read-only with filters and verified revenue definitions.
7. **Post-payment instructions** explain what happens next (plan active, students can start exams, receipt/history location, support contact) and handle owner/org mismatch safely (membership check).

## 7. What frontend fixes now vs backend work

**Done in frontend this branch**
- Fixed false success condition in `BillingCompleteScreen.jsx`; updated/added tests (pending/failed with subscription not success).
- Added admin Billing screen with live plan catalogue, honest status glossary, and BackendBoundary instead of fake totals.
- Workspace overview now surfaces plan status, period end/trial, and restricted-state warning.
- Public plan tile values in admin billing derive from real catalogue.

**Safe frontend work still recommended (P1)**
- Wire workspace “Cancel unpaid checkout” to existing `POST /api/v1/everybody/organizations/:orgId/subscriptions/:subId/checkout/cancel` with `{ reference }` (requires adding `wsApi.cancelSubscriptionCheckout`; preserve backend rule that paid money is kept/activated).
- Normalize workspace checkout status labels with shared `StatusBadge`/`statusMap`; surface provider/payment distinction.
- Add student/org payment history empty/error/loading polish and receipt links if backend supplies `receiptUrl` (currently `null` from backend).

**Requires backend**
- Admin billing overview + payment ledger (B03).
- Clarify/document verification response contract (B11) and subscription-vs-payment fields.
- Clarify/remove mis-scoped org plan edit endpoint (B10).
- Ensure renewal/expiry/grace/trial states are consistent across `Subscription` and `PlanDefinition` and exposed in admin overview.
- If paid exam checkout has redirect return flow, ensure callback verification contract matches this same rule (server-confirmed only).

## 8. Flow diagram (current + corrected callback)

```
Student plan:
/billing -> billingApi.checkout(planKey, idemKey) -> server returns reference + transfer instructions
   -> UI awaiting_transfer (poll refreshStatus/6s; manual "I've made payment")
   -> server provider-verified status paid/success? -> UI success + invalidate billing queries
   -> failed/expired/cancelled -> terminal failure state; preserve retry rules
Callback /billing/complete?reference= -> checkoutStatus + refreshStatus (bounded retries)
   -> paid/success -> Payment received | failed/expired/cancelled -> failed | pending -> Still confirming

Organisation plan:
/workspace/billing -> subscriptionCheckout/upgrade/renew (idemKey) -> server returns reference + transfer instructions
   -> await transfer + poll payment-status/6s + recover from localStorage -> payment/status normalized
   -> payment paid/success ONLY (fixed) -> success UI + invalidate ['ws'] queries
   -> pending/failed/abandoned/refunded -> explicit pending/failure UI
Callback /workspace/billing/complete -> verifySubscriptionPayment or verifyPayment (bounded retries)
   -> payment status paid/success -> Payment received | failed states -> failed | else -> pending
   (subscription object alone is NOT success)

Admin oversight:
/admin/billing -> plan catalogue (real) + status definitions + BackendBoundary
   -> waits for GET /api/v1/admin/billing/overview + /api/v1/admin/payments
```
