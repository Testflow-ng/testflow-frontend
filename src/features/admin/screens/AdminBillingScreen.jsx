import { CreditCard, Receipt, ShieldCheck } from 'lucide-react';
import {
  Badge,
  Card,
  SkeletonCard,
  StatusBadge,
} from '../../../components/ui/index.js';
import Screen, { PageHeader } from '../../../components/layout/Screen.jsx';
import { formatMoney } from '../../../utils/money.js';
import { useAdminPlanCatalog } from '../useAdmin.js';
import BackendBoundary from '../components/BackendBoundary.jsx';
import { LoadError } from './shared.jsx';

const REQUIRED_FIELDS = [
  { label: 'Paying organizations', detail: 'Count of organizations with at least one verified paid subscription payment.' },
  { label: 'Free / trial / expired / cancelled', detail: 'Current subscription state split by plan and lifecycle status.' },
  { label: 'Pending & failed payments', detail: 'Checkout initiated and failed payments, kept separate from subscription state.' },
  { label: 'Plan distribution', detail: 'Organizations per plan (Free, Pro, Studio) and active subscription count.' },
  { label: 'Recent payment activity', detail: 'Reference, organization, amount, currency, state and timestamp.' },
  { label: 'Verified revenue', detail: 'Sum of provider-confirmed successful payments only, never initiated checkouts.' },
];

const PAYMENT_MEANINGS = [
  { status: 'pending', title: 'Initiated / pending', body: 'A checkout exists and the provider has not confirmed it. This is not revenue and does not activate a plan.' },
  { status: 'paid', title: 'Successful payment', body: 'Provider-confirmed payment. Only then should it count as revenue or activate a subscription.' },
  { status: 'failed', title: 'Failed payment', body: 'The provider rejected or abandoned the charge. The plan should not activate from it.' },
  { status: 'refunded', title: 'Reversed / refunded', body: 'Money was returned after a successful payment. Keep it separate from failed payments.' },
  { status: 'active', title: 'Active subscription', body: 'The organization currently has an entitled plan. This is a lifecycle state, not a payment state.' },
  { status: 'expired', title: 'Expired subscription', body: 'A previously entitled plan reached its period end without renewal.' },
];

function AdminBillingScreen() {
  const plans = useAdminPlanCatalog();

  return (
    <Screen width="full">
      <PageHeader
        title="Subscriptions & billing"
        subtitle="Organization plan catalogue, payment definitions and the operational billing data still missing from the admin API."
      />

      <div className="mt-8 space-y-8">
        <BannerNote />

        <section aria-labelledby="plans">
          <h2 id="plans" className="font-heading text-lg font-extrabold tracking-tight text-foreground-strong">Published plan catalogue</h2>
          <p className="mt-1 text-sm text-muted">Live prices from the public plan catalogue. These are plan definitions, not organization subscriptions.</p>
          <div className="mt-4">
            {plans.error ? (
              <LoadError error={plans.error} what="the plan catalogue" />
            ) : plans.isLoading ? (
              <div className="grid gap-4 sm:grid-cols-3">
                {Array.from({ length: 3 }, (_, i) => <SkeletonCard key={i} className="h-32" />)}
              </div>
            ) : !plans.data?.length ? (
              <Card padding="lg"><p className="text-sm text-muted">No plans are published.</p></Card>
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {plans.data.map((plan) => (
                  <li key={plan.key}>
                    <Card padding="lg" className="h-full space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-heading text-xl font-extrabold text-foreground-strong">{plan.name}</h3>
                          <p className="font-mono text-xs text-muted">{plan.key}</p>
                        </div>
                        <Badge variant={plan.available === false ? 'outline' : 'success'}>
                          {plan.available === false ? 'Unavailable' : 'Available'}
                        </Badge>
                      </div>
                      <p className="font-heading text-2xl font-extrabold tabular-nums text-foreground-strong">
                        {formatMoney(plan.priceMinor ?? 0, plan.currency ?? 'NGN')}
                        <span className="text-sm font-semibold text-muted"> / {plan.interval ?? 'month'}</span>
                      </p>
                      <p className="text-sm text-muted">
                        {plan.adsEnabled === false ? 'Ad-free for organization students.' : 'Ads may be shown to organization students.'}
                      </p>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="statuses">
          <h2 id="statuses" className="font-heading text-lg font-extrabold tracking-tight text-foreground-strong">Payment and subscription states are different</h2>
          <p className="mt-1 text-sm text-muted">Use these definitions when reading billing data. An initiated checkout is never proof of payment.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {PAYMENT_MEANINGS.map((item) => (
              <li key={item.status}>
                <Card padding="md" className="h-full space-y-2">
                  <StatusBadge status={item.status} label={item.title} />
                  <p className="text-sm leading-relaxed text-muted">{item.body}</p>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        <BackendBoundary
          title="Organization billing overview is not available yet"
          description="There is no admin endpoint that returns organization subscriptions or subscription payments. The organization-scoped billing endpoints require membership of that organization, so an admin cannot safely use them to inspect the whole platform."
          endpoint="GET /api/v1/admin/billing/overview and GET /api/v1/admin/payments?state=&organizationId=&page=&limit="
          fields={REQUIRED_FIELDS}
        />

        <Card padding="lg" className="flex flex-wrap items-start gap-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-lavender)] text-primary">
            <ShieldCheck size={18} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-heading text-base font-bold text-foreground-strong">What is already correct in the frontend</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Organization billing uses native Paystack bank transfer and polls server-verified payment status. The callback page no
              longer treats the presence of a subscription record as proof of payment. The backend remains authoritative for
              settlement and activation.
            </p>
          </div>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-muted">
            <CreditCard size={14} aria-hidden="true" /> <Receipt size={14} aria-hidden="true" /> Server-authoritative
          </span>
        </Card>
      </div>
    </Screen>
  );
}

function BannerNote() {
  return (
    <Card padding="lg" className="border-warning/30 bg-warning/5">
      <p className="text-sm leading-relaxed text-foreground-strong">
        <span className="font-semibold">Why this screen has no totals yet:</span> the admin API does not expose subscriptions or
        subscription payments. Showing counts here would require inventing data, so this screen shows only verified plan
        definitions and documents the exact endpoint the backend team needs to provide.
      </p>
    </Card>
  );
}

export default AdminBillingScreen;
