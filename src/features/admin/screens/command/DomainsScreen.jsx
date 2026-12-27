import { Globe, ShieldCheck, ShieldAlert } from 'lucide-react';
import { StatusBadge } from '../../../../components/ui/index.js';
import DataTable from '../../../../components/data/DataTable.jsx';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { useCommandDomains } from '../../command/useCommand.js';
import { BreakdownChart, DrillLink, FilterBar, MetricGrid, QueryGate } from '../../command/shared.jsx';
import { useUrlFilters } from '../../command/useUrlFilters.js';
import { asPaged, fmtCount, fmtDate, idOf, labelize, nameOf, pick } from '../../command/normalize.js';

const PAGE = 20;
const hostOf = (r) => pick(r, ['domain', 'hostname', 'host', 'name', 'url'], '-');
const statusOf = (r) => String(pick(r, ['status', 'verificationStatus', 'state'], pick(r, ['verified']) ? 'verified' : 'pending')).toLowerCase();

function DomainsScreen() {
  const { get, set } = useUrlFilters({ page: '1' });
  const page = Math.max(1, Number(get('page')) || 1);
  const q = get('q');
  const status = get('status') || 'all';
  const query = useCommandDomains({ page, limit: PAGE, q, status });
  const { items, total, pages } = asPaged(query.data, ['domains']);
  const counts = pick(query.data, ['counts', 'totals', 'summary'], {});
  const byStatus = pick(query.data, ['byStatus', 'statusCounts'], counts);

  // If the endpoint ignores q/status, filter the page we got so the UI still tells the truth.
  const rows = items.filter((r) => {
    const matchesQ = !q || `${hostOf(r)} ${nameOf(pick(r, ['organization', 'org'], {}), '')}`.toLowerCase().includes(q.toLowerCase());
    const matchesStatus = status === 'all' || statusOf(r) === status;
    return matchesQ && matchesStatus;
  });

  const columns = [
    { key: 'domain', header: 'Domain', primary: true, render: (r) => <span className="font-semibold text-foreground-strong">{hostOf(r)}</span> },
    {
      key: 'organization', header: 'Organisation',
      render: (r) => {
        const org = pick(r, ['organization', 'organisation', 'org'], null);
        const orgId = pick(r, ['organizationId', 'orgId']) ?? (org ? idOf(org) : null);
        const label = org ? nameOf(org) : pick(r, ['organizationName', 'orgName'], '-');
        return orgId ? <DrillLink to={`/admin/organizations/${orgId}`}>{label}</DrillLink> : label;
      },
    },
    { key: 'status', header: 'Status', inline: true, render: (r) => <StatusBadge status={statusOf(r)} label={labelize(statusOf(r))} /> },
    {
      key: 'ssl', header: 'SSL',
      render: (r) => {
        const ssl = pick(r, ['sslStatus', 'ssl.status', 'ssl']);
        return ssl == null ? <span className="text-muted">-</span> : typeof ssl === 'boolean' ? (ssl ? 'Active' : 'Not active') : <StatusBadge status={String(ssl).toLowerCase()} label={labelize(ssl)} />;
      },
    },
    { key: 'verifiedAt', header: 'Verified', render: (r) => fmtDate(pick(r, ['verifiedAt', 'lastCheckedAt', 'checkedAt'])) },
    { key: 'createdAt', header: 'Added', render: (r) => fmtDate(pick(r, ['createdAt'])) },
  ];

  return (
    <Screen width="full">
      <PageHeader title="Domains" subtitle="Custom domains organisations have connected, and whether they verify." />
      <div className="mt-8 space-y-6">
        <MetricGrid metrics={[
          { label: 'Domains', icon: Globe, tone: 'primary', value: fmtCount(pick(counts, ['total', 'domains']) ?? (query.data ? total : null)) },
          { label: 'Verified', icon: ShieldCheck, tone: 'sage', value: fmtCount(pick(counts, ['verified', 'active'])) },
          { label: 'Waiting on DNS', icon: ShieldAlert, tone: 'warning', value: fmtCount(pick(counts, ['pending', 'unverified', 'dns_pending'])) },
          { label: 'Failed', icon: ShieldAlert, tone: 'warning', value: fmtCount(pick(counts, ['failed', 'rejected'])) },
        ]} />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <BreakdownChart title="By status" subtitle="Where domains are stuck." source={byStatus} />
          </div>
          <div className="space-y-4 lg:col-span-2">
            <FilterBar
              search={q}
              onSearch={(v) => set({ q: v, page: '1' })}
              searchPlaceholder="Search domain or organisation"
              values={{ status }}
              onSelect={(name, v) => set({ [name]: v, page: '1' })}
              selects={[{ name: 'status', label: 'Status', options: ['verified', 'pending', 'dns_pending', 'ssl_pending', 'failed'].map((v) => ({ value: v, label: labelize(v) })) }]}
            />
            <QueryGate query={query} what="domains">
              <DataTable
                caption="Domains"
                columns={columns}
                rows={rows.map((r, i) => ({ ...r, id: idOf(r) ?? hostOf(r) ?? i }))}
                emptyMessage={q || status !== 'all' ? 'No domains match those filters.' : 'No custom domains yet.'}
                server={{ page, pageCount: pages, total, onPageChange: (p) => set({ page: String(p) }), sort: null, onSortChange: () => {} }}
              />
            </QueryGate>
          </div>
        </div>
      </div>
    </Screen>
  );
}

export default DomainsScreen;
