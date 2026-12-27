import { Link, useParams } from 'react-router-dom';
import { Building2, ClipboardList, CreditCard, Globe, Users } from 'lucide-react';
import { StatusBadge } from '../../../../components/ui/index.js';
import DataTable from '../../../../components/data/DataTable.jsx';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { useCommandOrganization, useCommandOrganizations } from '../../command/useCommand.js';
import { DetailSections, DrillLink, FilterBar, MetricGrid, QueryGate } from '../../command/shared.jsx';
import { useUrlFilters } from '../../command/useUrlFilters.js';
import { asPaged, fmtCount, fmtDate, idOf, labelize, nameOf, pick } from '../../command/normalize.js';

const PAGE = 15;
const statusOf = (r) => String(pick(r, ['status', 'state'], 'active')).toLowerCase();
const planOf = (r) => pick(r, ['plan', 'planKey', 'subscription.plan', 'tier'], null);

export function OrganizationsScreen() {
  const { get, set } = useUrlFilters({ page: '1' });
  const page = Math.max(1, Number(get('page')) || 1);
  const q = get('q');
  const status = get('status') || 'all';
  const plan = get('plan') || 'all';
  const query = useCommandOrganizations({ page, limit: PAGE, q, status, plan });
  const { items, total, pages } = asPaged(query.data, ['organizations', 'organisations', 'orgs']);
  const counts = pick(query.data, ['counts', 'totals'], {});

  const columns = [
    {
      key: 'name', header: 'Organisation', primary: true,
      render: (r) => <DrillLink to={`/admin/organizations/${idOf(r)}`} sub={pick(r, ['slug', 'owner.email', 'email'])}>{nameOf(r)}</DrillLink>,
    },
    { key: 'plan', header: 'Plan', render: (r) => (planOf(r) ? <StatusBadge status={String(planOf(r)).toLowerCase()} label={labelize(planOf(r))} /> : <span className="text-muted">-</span>) },
    { key: 'status', header: 'Status', inline: true, render: (r) => <StatusBadge status={statusOf(r)} label={labelize(statusOf(r))} /> },
    { key: 'members', header: 'Members', render: (r) => fmtCount(pick(r, ['membersCount', 'memberCount', 'members', 'teamCount'])) },
    { key: 'students', header: 'Students', render: (r) => fmtCount(pick(r, ['studentsCount', 'studentCount', 'students'])) },
    { key: 'exams', header: 'Exams', render: (r) => fmtCount(pick(r, ['examsCount', 'examCount', 'exams'])) },
    { key: 'createdAt', header: 'Created', render: (r) => fmtDate(pick(r, ['createdAt', 'joinedAt'])) },
  ];

  return (
    <Screen width="full">
      <PageHeader title="Organisations" subtitle="Every Testflow for Everyone organisation on the platform." />
      <div className="mt-8 space-y-6">
        <MetricGrid metrics={[
          { label: 'Organisations', icon: Building2, tone: 'primary', value: fmtCount(pick(counts, ['total', 'organizations']) ?? (query.data ? total : null)) },
          { label: 'Active', icon: Building2, tone: 'sage', value: fmtCount(pick(counts, ['active'])) },
          { label: 'Suspended', icon: Building2, tone: 'warning', value: fmtCount(pick(counts, ['suspended'])) },
          { label: 'On paid plans', icon: CreditCard, tone: 'accent', value: fmtCount(pick(counts, ['paid', 'pro', 'studio'])) },
        ]} />
        <FilterBar
          search={q}
          onSearch={(v) => set({ q: v, page: '1' })}
          searchPlaceholder="Search name, slug or owner email"
          values={{ status, plan }}
          onSelect={(name, v) => set({ [name]: v, page: '1' })}
          selects={[
            { name: 'status', label: 'Status', options: ['active', 'suspended', 'trialing', 'archived'].map((v) => ({ value: v, label: labelize(v) })) },
            { name: 'plan', label: 'Plan', options: ['free', 'pro', 'studio'].map((v) => ({ value: v, label: labelize(v) })) },
          ]}
        />
        <QueryGate query={query} what="organisations">
          <DataTable
            caption="Organisations"
            columns={columns}
            rows={items.map((r) => ({ ...r, id: idOf(r) }))}
            emptyMessage={q || status !== 'all' || plan !== 'all' ? 'No organisations match those filters.' : 'No organisations yet.'}
            server={{ page, pageCount: pages, total, onPageChange: (p) => set({ page: String(p) }), sort: null, onSortChange: () => {} }}
          />
        </QueryGate>
      </div>
    </Screen>
  );
}

export function OrganizationDetailScreen() {
  const { id } = useParams();
  const query = useCommandOrganization(id);
  const data = query.data ?? {};
  const org = pick(data, ['organization', 'organisation', 'org'], data);
  const owner = pick(org, ['owner'], pick(data, ['owner'], null));
  const subscription = pick(data, ['subscription'], pick(org, ['subscription'], null));

  return (
    <Screen width="full">
      <PageHeader
        title={query.data ? nameOf(org, 'Organisation') : 'Organisation'}
        subtitle={pick(org, ['slug']) ? `/${pick(org, ['slug'])}` : 'Organisation detail'}
        back="/admin/organizations"
      />
      <div className="mt-8 space-y-6">
        <QueryGate query={query} what="this organisation" skeleton="cards">
          <MetricGrid metrics={[
            { label: 'Status', icon: Building2, tone: 'primary', value: labelize(statusOf(org)) },
            { label: 'Plan', icon: CreditCard, tone: 'accent', value: planOf(org) ?? pick(subscription, ['plan', 'planKey']) ? labelize(planOf(org) ?? pick(subscription, ['plan', 'planKey'])) : null },
            { label: 'Members', icon: Users, tone: 'sage', value: fmtCount(pick(org, ['membersCount', 'memberCount']) ?? pick(data, ['members.length', 'counts.members'])) },
            { label: 'Students', icon: Users, tone: 'primary', value: fmtCount(pick(org, ['studentsCount', 'studentCount']) ?? pick(data, ['counts.students'])) },
            { label: 'Exams', icon: ClipboardList, tone: 'sage', value: fmtCount(pick(org, ['examsCount', 'examCount']) ?? pick(data, ['counts.exams'])) },
            { label: 'Domains', icon: Globe, tone: 'accent', to: '/admin/domains', value: fmtCount(pick(data, ['domains.length', 'counts.domains'])) },
          ]} />
          {owner && (
            <p className="text-sm text-muted">
              Owner:{' '}
              {idOf(owner) ? (
                <Link to={`/admin/users/${idOf(owner)}`} className="font-semibold text-primary hover:underline">{nameOf(owner)}</Link>
              ) : (
                <span className="font-semibold text-foreground-strong">{nameOf(owner)}</span>
              )}
              {pick(owner, ['email']) ? ` (${pick(owner, ['email'])})` : ''}
            </p>
          )}
          <DetailSections
            data={data === org ? org : data}
            linkForList={(key) =>
              /member|student|user/i.test(key)
                ? (row) => (idOf(row) ? `/admin/users/${idOf(row)}` : null)
                : /domain/i.test(key)
                  ? () => '/admin/domains'
                  : /payment|transaction|invoice/i.test(key)
                    ? () => '/admin/finance'
                    : null
            }
          />
        </QueryGate>
      </div>
    </Screen>
  );
}

export default OrganizationsScreen;
