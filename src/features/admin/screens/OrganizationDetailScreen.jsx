import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Ban, Building2, CheckCircle2, Mail, RotateCcw } from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Card,
  ConfirmDialog,
  CopyField,
  KeyValueList,
  SkeletonCard,
  StatusBadge,
  useToast,
} from '../../../components/ui/index.js';
import Screen, { PageHeader } from '../../../components/layout/Screen.jsx';
import { adminApi } from '../api.js';
import { useAdminMutation, useAdminOrganization, useAllAdminOrganizations } from '../useAdmin.js';
import { signalsForOrganization } from '../organizations/duplicates.js';
import BackendBoundary from '../components/BackendBoundary.jsx';
import SuperAdminGate from '../components/SuperAdminGate.jsx';
import { LoadError } from './shared.jsx';
import { fmtDate, timeAgo } from './format.js';

const UNAVAILABLE_FIELDS = [
  { label: 'Owner account', detail: 'Not returned by GET /api/v1/admin/everybody/:id today.' },
  { label: 'Students / staff counts', detail: 'Requires membership aggregation by role and status.' },
  { label: 'Examinations & completion', detail: 'Requires organisation exam totals and recent activity.' },
  { label: 'Subscription & trial', detail: 'Requires plan, status, period end and trial state.' },
  { label: 'Payments & revenue', detail: 'Requires separate payment-status records, not just subscription state.' },
  { label: 'Domains & recent activity', detail: 'Requires verified domains and last-activity timestamps.' },
];

function OrganizationDetailScreen() {
  return (
    <SuperAdminGate feature="Organisation profiles">
      <OrganizationDetailContent />
    </SuperAdminGate>
  );
}

function OrganizationDetailContent() {
  const { organizationId } = useParams();
  const toast = useToast();
  const { data: org, isLoading, error, refetch } = useAdminOrganization(organizationId);
  const allOrgs = useAllAdminOrganizations(true);
  const [action, setAction] = useState(null); // 'suspend' | 'reinstate'

  const related = useMemo(
    () => (allOrgs.data?.items?.length ? signalsForOrganization(allOrgs.data.items, organizationId) : []),
    [allOrgs.data, organizationId],
  );

  const suspend = useAdminMutation(
    ({ id, reason }) => adminApi.suspendOrganization(id, reason),
    {
      onSuccess: () => { toast.success('Organization suspended', 'The change is recorded in the audit log.'); refetch(); },
      onError: (e) => toast.error('Could not suspend organization', e.message),
    },
  );
  const reinstate = useAdminMutation(
    ({ id, reason }) => adminApi.reinstateOrganization(id, reason),
    {
      onSuccess: () => { toast.success('Organization reinstated'); refetch(); },
      onError: (e) => toast.error('Could not reinstate organization', e.message),
    },
  );

  if (isLoading) {
    return (
      <Screen width="full">
        <PageHeader back="/admin/organizations" title="Organization" />
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <SkeletonCard className="h-64" />
          <SkeletonCard className="h-64" />
        </div>
      </Screen>
    );
  }

  if (error || !org) {
    return (
      <Screen width="full">
        <PageHeader back="/admin/organizations" title="Organization" />
        <div className="mt-8 space-y-4">
          <LoadError error={error} what="this organization" />
          <Button variant="outline" size="sm" onClick={() => refetch()}>Try again</Button>
        </div>
      </Screen>
    );
  }

  const suspended = org.status === 'suspended';
  const statusAction = suspended ? reinstate : suspend;

  return (
    <Screen width="full">
      <PageHeader
        back="/admin/organizations"
        eyebrow="Organization profile"
        title={org.name}
        subtitle={`Organization ID ${org.id}`}
        action={
          suspended ? (
            <Button size="sm" onClick={() => setAction('reinstate')} leadingIcon={<RotateCcw size={15} />}>Reinstate organization</Button>
          ) : (
            <Button size="sm" variant="danger" onClick={() => setAction('suspend')} leadingIcon={<Ban size={15} />}>Suspend organization</Button>
          )
        }
      />

      <div className="mt-8 space-y-6">
        {suspended ? (
          <Banner variant="warning" title="This organization is suspended.">
            Its status is suspended in the admin record. Check the audit log for the reason and confirm any student impact before reinstating.
          </Banner>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <Card padding="lg" className="space-y-5">
            <div className="flex items-center gap-2">
              <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--brand-lavender)] text-primary">
                <Building2 size={18} strokeWidth={1.6} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-base font-bold text-foreground-strong">Identity & lifecycle</h2>
                <p className="text-sm text-muted">Fields returned by the current admin API.</p>
              </div>
            </div>
            <KeyValueList
              items={[
                { label: 'Name', value: org.name },
                { label: 'Status', value: <StatusBadge status={org.status ?? 'active'} /> },
                { label: 'Subdomain slug', value: org.slug ? <span className="font-mono text-sm">{org.slug}</span> : 'Not set' },
                {
                  label: 'Contact email',
                  value: org.contactEmail ? (
                    <a href={`mailto:${org.contactEmail}`} className="inline-flex items-center gap-1.5 text-primary hover:underline">
                      <Mail size={14} aria-hidden="true" /> {org.contactEmail}
                    </a>
                  ) : 'Not provided',
                },
                { label: 'Timezone', value: org.timezone || 'Not set' },
                { label: 'Created', value: `${fmtDate(org.createdAt)}${org.createdAt ? ` · ${timeAgo(org.createdAt)}` : ''}` },
                { label: 'Last updated', value: org.updatedAt ? `${fmtDate(org.updatedAt)} · ${timeAgo(org.updatedAt)}` : 'Not returned' },
              ]}
            />
            <CopyField label="Organization ID" value={org.id} />
          </Card>

          <div className="space-y-6">
            <Card padding="lg" className="space-y-4">
              <h2 className="font-heading text-base font-bold text-foreground-strong">Lifecycle actions</h2>
              <p className="text-sm leading-relaxed text-muted">
                Suspending changes the organization status only. It does not delete data, cancel a subscription or move ownership.
                Every lifecycle change requires a written reason for the audit log.
              </p>
              <div className="flex flex-wrap gap-2">
                {suspended ? (
                  <Button onClick={() => setAction('reinstate')} leadingIcon={<CheckCircle2 size={15} />}>Reinstate</Button>
                ) : (
                  <Button variant="danger" onClick={() => setAction('suspend')} leadingIcon={<Ban size={15} />}>Suspend</Button>
                )}
                <Link to="/admin/activity">
                  <Button variant="outline">Open audit log</Button>
                </Link>
              </div>
            </Card>

            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-heading text-base font-bold text-foreground-strong">Suspected relationships</h2>
                <Badge variant="outline">{related.length} signal{related.length === 1 ? '' : 's'}</Badge>
              </div>
              {related.length ? (
                <ul className="space-y-2">
                  {related.map((pair) => {
                    const other = String(pair.a.id) === String(org.id) ? pair.b : pair.a;
                    return (
                      <li key={pair.id}>
                        <Link
                          to={`/admin/organizations/${other.id}`}
                          className="flex items-start justify-between gap-3 rounded-[12px] border border-border p-3 transition-colors hover:border-border-strong hover:bg-surface-strong/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-foreground-strong">{other.name}</span>
                            <span className="mt-1 block text-xs text-muted">{pair.reasons.join(' · ')}</span>
                          </span>
                          <ArrowRight size={15} className="mt-1 shrink-0 text-muted" aria-hidden="true" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted">No relationship signals found against the loaded organizations.</p>
              )}
              <p className="text-xs leading-relaxed text-muted">
                Signals come from available contact email, email domain, normalized name and slug. Owner, verified domain and
                membership overlap checks need the backend fields below. Never merge or transfer ownership from a name match alone.
              </p>
            </Card>
          </div>
        </div>

        <BackendBoundary
          title="Operational profile unavailable"
          description="An organization profile should answer: who owns it, how many students and staff it has, what exams are running, and whether billing is healthy. The current endpoint returns none of those fields."
          endpoint={`GET /api/v1/admin/everybody/${org.id}/summary`}
          fields={UNAVAILABLE_FIELDS}
        />
      </div>

      <ConfirmDialog
        open={action === 'suspend'}
        onOpenChange={(open) => !open && setAction(null)}
        tone="danger"
        title={`Suspend ${org.name}?`}
        description="This marks the organization suspended in the admin record. Do not use it as a substitute for resolving billing unless that is the intended policy."
        confirmLabel="Suspend organization"
        requireReason
        minReasonLength={5}
        reasonLabel="Reason for suspending"
        onConfirm={(reason) => statusAction.mutateAsync({ id: org.id, reason })}
      />
      <ConfirmDialog
        open={action === 'reinstate'}
        onOpenChange={(open) => !open && setAction(null)}
        title={`Reinstate ${org.name}?`}
        description="This returns the organization status to active."
        confirmLabel="Reinstate organization"
        requireReason
        minReasonLength={5}
        reasonLabel="Reason for reinstating"
        onConfirm={(reason) => statusAction.mutateAsync({ id: org.id, reason })}
      />
    </Screen>
  );
}

export default OrganizationDetailScreen;
