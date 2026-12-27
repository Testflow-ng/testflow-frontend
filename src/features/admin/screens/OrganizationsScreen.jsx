import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Building2, CheckCircle2, Search, ShieldCheck } from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  EmptyState,
  SegmentedControl,
  Select,
  SearchField,
  SkeletonCard,
  StatusBadge,
} from '../../../components/ui/index.js';
import DataTable from '../../../components/data/DataTable.jsx';
import StatCard from '../../../components/data/StatCard.jsx';
import Screen, { PageHeader } from '../../../components/layout/Screen.jsx';
import BackendBoundary from '../components/BackendBoundary.jsx';
import SuperAdminGate from '../components/SuperAdminGate.jsx';
import { useAllAdminOrganizations } from '../useAdmin.js';
import { findDuplicateSignals } from '../organizations/duplicates.js';
import { LoadError } from './shared.jsx';
import { fmtDate, timeAgo } from './format.js';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'closed', label: 'Closed' },
];

const MISSING_FIELDS = [
  { label: 'Owner account', detail: 'Name, email and user ID of the owner so ownership can be verified.' },
  { label: 'Students / active students', detail: 'Membership counts by role and status.' },
  { label: 'Admins & staff', detail: 'Active owner/admin/examiner memberships and pending invitations.' },
  { label: 'Examinations', detail: 'Total, published, draft, completed and recent organisation exams.' },
  { label: 'Subscription status', detail: 'Plan, state (active/expired/cancelled), trial and period end.' },
  { label: 'Payment state', detail: 'Pending, paid, failed and refunded organisation payments, separate from subscription state.' },
  { label: 'Verified domains', detail: 'Subdomain and custom domains with verification status.' },
  { label: 'Last activity', detail: 'Most recent exam, login or membership event for the organisation.' },
];

function OrganizationsScreen() {
  return (
    <SuperAdminGate feature="Organisation management">
      <OrganizationsContent />
    </SuperAdminGate>
  );
}

function OrganizationsContent() {
  const { data, isLoading, error, refetch } = useAllAdminOrganizations(true);
  const [tab, setTab] = useState('directory');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const orgs = useMemo(() => data?.items ?? [], [data]);
  const pairs = useMemo(() => findDuplicateSignals(orgs), [orgs]);
  const summary = useMemo(() => ({
    active: orgs.filter((org) => org.status === 'active').length,
    suspended: orgs.filter((org) => org.status === 'suspended').length,
    closed: orgs.filter((org) => org.status === 'closed').length,
  }), [orgs]);

  const needle = search.trim().toLowerCase();
  const filtered = useMemo(() => orgs.filter((org) => {
    if (status && org.status !== status) return false;
    if (!needle) return true;
    return [org.name, org.slug, org.contactEmail, org.id]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(needle);
  }), [orgs, status, needle]);

  const columns = [
    {
      key: 'name',
      header: 'Organisation',
      primary: true,
      sortable: true,
      render: (org) => (
        <span className="block min-w-0">
          <Link
            to={`/admin/organizations/${org.id}`}
            className="font-semibold text-foreground-strong hover:text-primary hover:underline"
          >
            {org.name}
          </Link>
          <span className="mt-0.5 block truncate font-mono text-xs text-muted">{org.id}</span>
        </span>
      ),
    },
    { key: 'status', header: 'Status', inline: true, render: (org) => <StatusBadge status={org.status ?? 'active'} /> },
    { key: 'slug', header: 'Subdomain', sortable: true, render: (org) => <span className="font-mono text-xs">{org.slug || '-'}</span> },
    { key: 'contactEmail', header: 'Contact email', sortable: true, render: (org) => org.contactEmail || <span className="text-muted">Not provided</span> },
    { key: 'createdAt', header: 'Created', sortable: true, render: (org) => fmtDate(org.createdAt) },
    {
      key: 'updatedAt',
      header: 'Updated',
      sortable: true,
      render: (org) => (org.updatedAt ? timeAgo(org.updatedAt) : '-'),
    },
  ];

  if (error) {
    return (
      <Screen width="full">
        <PageHeader title="Organizations" subtitle="Institutions and tutorial centres running on TestFlow." />
        <div className="mt-8 space-y-4">
          <LoadError error={error} what="organizations" />
          <Button variant="outline" size="sm" onClick={() => refetch()}>Try again</Button>
        </div>
      </Screen>
    );
  }

  return (
    <Screen width="full">
      <PageHeader
        title="Organizations"
        subtitle="Directory, lifecycle and suspected duplicate relationships. Nothing is merged automatically."
      />

      {isLoading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <SkeletonCard key={i} className="h-28" />)}
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Organizations" value={data?.total ?? orgs.length} icon={Building2} tone="primary" trendLabel={data && !data.complete ? `${data.loaded} loaded for review` : 'All records loaded'} />
            <StatCard label="Active" value={summary.active} icon={CheckCircle2} tone="success" />
            <StatCard label="Suspended" value={summary.suspended} icon={AlertTriangle} tone="warning" />
            <StatCard label="Relationship signals" value={pairs.length} icon={ShieldCheck} tone="accent" trendLabel="Needs human review" />
          </div>

          {data && !data.complete ? (
            <Banner variant="warning">
              Showing {data.loaded} of {data.total} organizations. Relationship review is capped at 2,000 records and should be
              moved server-side before the directory grows further.
            </Banner>
          ) : null}

          <SegmentedControl
            label="Organization view"
            value={tab}
            onValueChange={setTab}
            options={[
              { value: 'directory', label: `Directory (${orgs.length})` },
              { value: 'review', label: `Relationship review (${pairs.length})` },
            ]}
          />

          {tab === 'directory' ? (
            <DataTable
              caption="Organizations"
              columns={columns}
              rows={filtered.map((org) => ({ ...org, id: org.id }))}
              pageSize={10}
              initialSort={{ key: 'createdAt', dir: 'desc' }}
              emptyMessage={needle || status ? 'No organizations match those filters.' : 'No organizations yet.'}
              toolbar={
                <>
                  <SearchField
                    className="max-w-sm flex-1"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onClear={() => setSearch('')}
                    placeholder="Search name, slug, email or ID"
                  />
                  <div className="w-44">
                    <Select aria-label="Filter by status" value={status} onValueChange={setStatus} options={STATUS_OPTIONS} />
                  </div>
                </>
              }
              rowActions={(org) => (
                <Link to={`/admin/organizations/${org.id}`}>
                  <Button size="sm" variant="ghost" trailingIcon={<ArrowRight size={14} />}>Open profile</Button>
                </Link>
              )}
            />
          ) : (
            <RelationshipReview pairs={pairs} orgs={orgs} />
          )}

          <BackendBoundary
            title="Operational profile fields are not exposed yet"
            description="The current admin endpoint returns name, slug, status, contact email, timezone and timestamps. It does not return ownership, membership counts, exams, subscriptions, payments or domain records. Those fields are intentionally shown as unavailable instead of being guessed."
            endpoint="GET /api/v1/admin/everybody?page=&limit=&q=&status="
            fields={MISSING_FIELDS}
          />
        </div>
      )}
    </Screen>
  );
}

function RelationshipReview({ pairs, orgs }) {
  if (!pairs.length) {
    return (
      <EmptyState
        icon={Search}
        title="No relationship signals found"
        description={`Compared ${orgs.length} organization${orgs.length === 1 ? '' : 's'} using contact email, non-public email domain, normalized name and subdomain. This checks only the fields the API exposes; it is not proof that no duplicates exist.`}
      />
    );
  }

  return (
    <div className="space-y-4">
      <Banner variant="info" title="Signals, not proof.">
        A shared email or similar name does not prove two organizations are duplicates. Review the profiles and confirm with the
        owners before taking action. No merge, delete, transfer or deactivation is automated from this screen.
      </Banner>
      <ul className="grid gap-4 lg:grid-cols-2">
        {pairs.map((pair) => (
          <li key={pair.id}>
            <div className="rounded-[14px] border border-border bg-surface p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <Badge variant={pair.strength >= 4 ? 'danger' : 'warning'}>{pair.confidence}</Badge>
                <span className="text-xs text-muted">Evidence strength {pair.strength}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
                <OrgMini org={pair.a} />
                <span className="hidden text-xs font-bold uppercase tracking-[0.12em] text-muted sm:block">vs</span>
                <OrgMini org={pair.b} />
              </div>
              <ul className="mt-4 flex flex-wrap gap-2">
                {pair.reasons.map((reason) => (
                  <li key={reason}><Badge variant="outline">{reason}</Badge></li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function OrgMini({ org }) {
  return (
    <Link
      to={`/admin/organizations/${org.id}`}
      className="block min-w-0 rounded-[12px] border border-border p-3 transition-colors hover:border-border-strong hover:bg-surface-strong/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="block truncate font-semibold text-foreground-strong">{org.name}</span>
      <span className="mt-0.5 block truncate font-mono text-xs text-muted">{org.slug || org.id}</span>
      <span className="mt-2 block">
        <StatusBadge status={org.status ?? 'active'} />
      </span>
    </Link>
  );
}

export default OrganizationsScreen;
