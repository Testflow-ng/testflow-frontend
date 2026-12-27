import { useParams } from 'react-router-dom';
import { ClipboardList, CreditCard, ShieldCheck, Users } from 'lucide-react';
import { StatusBadge } from '../../../../components/ui/index.js';
import DataTable from '../../../../components/data/DataTable.jsx';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { useCommandUser, useCommandUsers } from '../../command/useCommand.js';
import { DetailSections, DrillLink, FilterBar, MetricGrid, QueryGate } from '../../command/shared.jsx';
import { useUrlFilters } from '../../command/useUrlFilters.js';
import { asPaged, fmtCount, fmtDate, idOf, labelize, nameOf, pick } from '../../command/normalize.js';

const PAGE = 15;
const USER_TYPES = ['student', 'organizer', 'advertiser', 'admin', 'super_admin'];

/** All accounts from the command API, with a type filter. Management actions stay on the Students tab. */
export function AllAccounts() {
  const { get, set } = useUrlFilters({ page: '1' });
  const page = Math.max(1, Number(get('page')) || 1);
  const q = get('q');
  const type = get('type') || 'all';
  const query = useCommandUsers({ page, limit: PAGE, q, type });
  const { items, total, pages } = asPaged(query.data, ['users']);

  const columns = [
    {
      key: 'fullName', header: 'Person', primary: true,
      render: (r) => <DrillLink to={`/admin/users/${idOf(r)}`} sub={pick(r, ['email'])}>{nameOf(r)}</DrillLink>,
    },
    { key: 'type', header: 'Type', render: (r) => labelize(pick(r, ['type', 'role', 'product'], '-')) },
    {
      key: 'status', header: 'Status', inline: true,
      render: (r) => {
        const verified = pick(r, ['isEmailVerified', 'emailVerified', 'verified']);
        const s = String(pick(r, ['status'], verified === false ? 'suspended' : 'active')).toLowerCase();
        return <StatusBadge status={s} label={labelize(s)} />;
      },
    },
    { key: 'matricNumber', header: 'Matric', render: (r) => pick(r, ['matricNumber'], <span className="text-muted">-</span>) },
    { key: 'lastLoginAt', header: 'Last seen', render: (r) => fmtDate(pick(r, ['lastLoginAt', 'lastActiveAt'])) },
    { key: 'createdAt', header: 'Joined', render: (r) => fmtDate(pick(r, ['createdAt'])) },
  ];

  return (
    <div className="space-y-4">
      <FilterBar
        search={q}
        onSearch={(v) => set({ q: v, page: '1' })}
        searchPlaceholder="Search name, email or matric"
        values={{ type }}
        onSelect={(name, v) => set({ [name]: v, page: '1' })}
        selects={[{ name: 'type', label: 'Type', options: USER_TYPES.map((v) => ({ value: v, label: labelize(v) })) }]}
      />
      <QueryGate query={query} what="accounts">
        <DataTable
          caption="All accounts"
          columns={columns}
          rows={items.map((r) => ({ ...r, id: idOf(r) }))}
          emptyMessage={q || type !== 'all' ? 'No accounts match those filters.' : 'No accounts yet.'}
          server={{ page, pageCount: pages, total, onPageChange: (p) => set({ page: String(p) }), sort: null, onSortChange: () => {} }}
        />
      </QueryGate>
    </div>
  );
}

/** One person, everything the platform knows: passes, payments, exams, organisations. */
export function UserDetailScreen() {
  const { id } = useParams();
  const query = useCommandUser(id);
  const data = query.data ?? {};
  const user = pick(data, ['user', 'account', 'profile'], data);
  const counts = pick(data, ['counts', 'totals', 'summary'], {});

  return (
    <Screen width="full">
      <PageHeader
        title={query.data ? nameOf(user, 'User') : 'User'}
        subtitle={pick(user, ['email']) ?? 'Account detail'}
        back="/admin/users"
      />
      <div className="mt-8 space-y-6">
        <QueryGate query={query} what="this user" skeleton="cards">
          <MetricGrid metrics={[
            { label: 'Type', icon: Users, tone: 'primary', value: labelize(pick(user, ['type', 'role'], '-')) === '-' ? null : labelize(pick(user, ['type', 'role'])) },
            { label: 'Email verified', icon: ShieldCheck, tone: 'sage', value: pick(user, ['isEmailVerified', 'emailVerified']) == null ? null : pick(user, ['isEmailVerified', 'emailVerified']) ? 'Yes' : 'No' },
            { label: 'Exams taken', icon: ClipboardList, tone: 'accent', to: '/admin/exams', value: fmtCount(pick(counts, ['exams', 'sessions', 'examSessions']) ?? pick(data, ['exams.length', 'sessions.length'])) },
            { label: 'Payments', icon: CreditCard, tone: 'primary', to: '/admin/finance', value: fmtCount(pick(counts, ['payments', 'transactions']) ?? pick(data, ['payments.length', 'transactions.length'])) },
            { label: 'Organisations', icon: Users, tone: 'sage', to: '/admin/organizations', value: fmtCount(pick(counts, ['organizations', 'memberships']) ?? pick(data, ['organizations.length', 'memberships.length'])) },
            { label: 'Joined', icon: Users, tone: 'accent', value: pick(user, ['createdAt']) ? fmtDate(pick(user, ['createdAt'])) : null },
          ]} />
          <DetailSections
            data={data}
            linkForList={(key) =>
              /org|membership/i.test(key)
                ? (row) => {
                    const orgId = pick(row, ['organizationId', 'orgId', 'organization.id']) ?? idOf(row);
                    return orgId ? `/admin/organizations/${orgId}` : null;
                  }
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

export default UserDetailScreen;
