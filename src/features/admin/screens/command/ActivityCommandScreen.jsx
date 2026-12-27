import { Badge } from '../../../../components/ui/index.js';
import DataTable from '../../../../components/data/DataTable.jsx';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { useCommandActivity } from '../../command/useCommand.js';
import { DrillLink, FilterBar, QueryGate } from '../../command/shared.jsx';
import { useUrlFilters } from '../../command/useUrlFilters.js';
import { asPaged, fmtDateTime, idOf, labelize, nameOf, pick } from '../../command/normalize.js';

const PAGE = 20;
const ACTIVITY_TYPES = ['admin', 'auth', 'payment', 'exam', 'organization', 'subscription', 'domain', 'system'];

const tone = (a) => (/DELETE|REFUND|REVOKE|REJECT|SUSPEND|FAIL/.test(a) ? 'danger' : /CREATE|APPROVE|GRANT|IMPORT|PAID|VERIF/.test(a) ? 'success' : 'lavender');
const detail = (m) =>
  m && typeof m === 'object'
    ? Object.entries(m).filter(([, v]) => v == null || typeof v !== 'object').slice(0, 4).map(([k, v]) => `${labelize(k)}: ${v}`).join(' · ')
    : '';

/**
 * Audit log, upgraded: server-side search, type filter and paging from
 * /command/activity, with drilldowns to the person or organisation touched.
 */
function ActivityCommandScreen() {
  const { get, set } = useUrlFilters({ page: '1' });
  const page = Math.max(1, Number(get('page')) || 1);
  const q = get('q');
  const type = get('type') || 'all';
  const query = useCommandActivity({ page, limit: PAGE, q, type });
  const { items, total, pages } = asPaged(query.data, ['activity', 'logs', 'events']);

  const columns = [
    { key: 'when', header: 'When', render: (r) => fmtDateTime(pick(r, ['createdAt', 'at', 'timestamp'])) },
    {
      key: 'actor', header: 'Who', primary: true,
      render: (r) => {
        const actor = pick(r, ['actor', 'user', 'performedBy'], null);
        const actorId = pick(r, ['actorId', 'userId']) ?? (actor ? idOf(actor) : null);
        const label = actor ? nameOf(actor) : pick(r, ['actorName', 'email'], 'System');
        return actorId ? <DrillLink to={`/admin/users/${actorId}`}>{label}</DrillLink> : <span className="font-semibold text-foreground-strong">{label}</span>;
      },
    },
    {
      key: 'action', header: 'Action', inline: true,
      render: (r) => {
        const action = String(pick(r, ['action', 'event', 'type'], '-'));
        return <Badge variant={tone(action.toUpperCase())}>{labelize(action)}</Badge>;
      },
    },
    {
      key: 'target', header: 'On',
      render: (r) => {
        const targetType = pick(r, ['targetType', 'target.type', 'resourceType']);
        const targetId = pick(r, ['targetId', 'target.id', 'resourceId']);
        const label = pick(r, ['targetName', 'target.name']) ?? (targetType ? labelize(targetType) : '-');
        if (targetId && /org/i.test(String(targetType))) return <DrillLink to={`/admin/organizations/${targetId}`}>{label}</DrillLink>;
        if (targetId && /user|student|account/i.test(String(targetType))) return <DrillLink to={`/admin/users/${targetId}`}>{label}</DrillLink>;
        return label;
      },
    },
    { key: 'metadata', header: 'Details', render: (r) => <span className="text-xs text-muted">{detail(pick(r, ['metadata', 'details', 'meta']))}</span> },
  ];

  return (
    <Screen width="full">
      <PageHeader title="Audit log" subtitle="Admin and platform activity, newest first. Search and filters run on the server." />
      <div className="mt-6 space-y-4">
        <FilterBar
          search={q}
          onSearch={(v) => set({ q: v, page: '1' })}
          searchPlaceholder="Search by person, action or target"
          values={{ type }}
          onSelect={(name, v) => set({ [name]: v, page: '1' })}
          selects={[{ name: 'type', label: 'Type', options: ACTIVITY_TYPES.map((v) => ({ value: v, label: labelize(v) })) }]}
        />
        <QueryGate query={query} what="the audit log">
          <DataTable
            caption="Audit log"
            columns={columns}
            rows={items.map((r, i) => ({ ...r, id: idOf(r) ?? i }))}
            emptyMessage={q || type !== 'all' ? 'No activity matches those filters.' : 'No activity yet.'}
            server={{ page, pageCount: pages, total, onPageChange: (p) => set({ page: String(p) }), sort: null, onSortChange: () => {} }}
          />
        </QueryGate>
      </div>
    </Screen>
  );
}

export default ActivityCommandScreen;
