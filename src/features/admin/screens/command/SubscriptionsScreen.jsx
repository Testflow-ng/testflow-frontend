import { CreditCard, Hourglass, Wallet, XCircle } from 'lucide-react';
import { StatusBadge } from '../../../../components/ui/index.js';
import DataTable from '../../../../components/data/DataTable.jsx';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { formatMoney } from '../../../../utils/money.js';
import { useCommandSubscriptions } from '../../command/useCommand.js';
import { BreakdownChart, DetailSections, DrillLink, FilterBar, GenericTable, MetricGrid, QueryGate } from '../../command/shared.jsx';
import { useUrlFilters } from '../../command/useUrlFilters.js';
import { asPaged, fmtCount, fmtDate, idOf, labelize, moneyOf, nameOf, num, pick } from '../../command/normalize.js';

const PAGE = 15;
const STATUSES = ['active', 'trialing', 'past_due', 'expired', 'cancelled', 'grace'];

/**
 * Subscriptions: student passes and organisation plans together.
 * The endpoint may answer with a summary, a paged list, or both; render both.
 */
function SubscriptionsScreen() {
  const { get, set } = useUrlFilters({ page: '1' });
  const page = Math.max(1, Number(get('page')) || 1);
  const q = get('q');
  const status = get('status') || 'all';
  const query = useCommandSubscriptions({ page, limit: PAGE, q, status });
  const data = query.data ?? {};
  const totals = pick(data, ['totals', 'counts', 'summary'], data);
  const { items, total, pages } = asPaged(data, ['subscriptions', 'items']);
  const expiring = pick(data, ['expiring', 'expiringSoon', 'renewalsDue'], []);
  const mrrKobo = pick(totals, ['mrrKobo', 'monthlyRecurringKobo']);

  const rows = items.filter((r) => {
    const s = String(pick(r, ['status', 'state'], '')).toLowerCase();
    const matchesStatus = status === 'all' || s === status;
    const haystack = `${nameOf(pick(r, ['user', 'student', 'organization', 'org'], {}), '')} ${pick(r, ['plan', 'planKey', 'email'], '')}`.toLowerCase();
    return matchesStatus && (!q || haystack.includes(q.toLowerCase()));
  });

  const columns = [
    {
      key: 'holder', header: 'Who', primary: true,
      render: (r) => {
        const org = pick(r, ['organization', 'organisation', 'org'], null);
        const user = pick(r, ['user', 'student', 'payer'], null);
        if (org && idOf(org)) return <DrillLink to={`/admin/organizations/${idOf(org)}`} sub="Organisation">{nameOf(org)}</DrillLink>;
        if (user && idOf(user)) return <DrillLink to={`/admin/users/${idOf(user)}`} sub={pick(user, ['email'])}>{nameOf(user)}</DrillLink>;
        return <span className="font-semibold text-foreground-strong">{pick(r, ['holderName', 'name', 'email'], '-')}</span>;
      },
    },
    { key: 'plan', header: 'Plan', render: (r) => labelize(pick(r, ['plan', 'planKey', 'planName', 'tier'], '-')) },
    {
      key: 'status', header: 'Status', inline: true,
      render: (r) => {
        const s = String(pick(r, ['status', 'state'], 'active')).toLowerCase();
        return <StatusBadge status={s} label={labelize(s)} />;
      },
    },
    { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="tabular-nums">{moneyOf(r)}</span> },
    { key: 'currentPeriodEnd', header: 'Renews / ends', render: (r) => fmtDate(pick(r, ['currentPeriodEnd', 'expiresAt', 'endsAt', 'renewalDate'])) },
    { key: 'createdAt', header: 'Started', render: (r) => fmtDate(pick(r, ['createdAt', 'startedAt'])) },
  ];

  return (
    <Screen width="full">
      <PageHeader title="Subscriptions" subtitle="Student passes and organisation plans: who is paying, who is lapsing." />
      <div className="mt-8 space-y-6">
        <QueryGate query={query} what="subscriptions" skeleton="cards">
          <MetricGrid metrics={[
            { label: 'Active', icon: CreditCard, tone: 'sage', value: fmtCount(pick(totals, ['active', 'activeCount'])) },
            { label: 'Past due', icon: XCircle, tone: 'warning', to: '/admin/subscriptions?status=past_due', value: fmtCount(pick(totals, ['pastDue', 'past_due', 'pastDueCount'])) },
            { label: 'Expiring soon', icon: Hourglass, tone: 'warning', value: fmtCount(pick(totals, ['expiringSoon', 'expiring']) ?? (Array.isArray(expiring) && expiring.length ? expiring.length : null)) },
            { label: 'MRR', icon: Wallet, tone: 'accent', to: '/admin/finance', value: mrrKobo != null ? formatMoney(num(mrrKobo, 0)) : null },
            { label: 'Trials', icon: Hourglass, tone: 'primary', value: fmtCount(pick(totals, ['trialing', 'trials', 'trial'])) },
            { label: 'Cancelled', icon: XCircle, tone: 'warning', value: fmtCount(pick(totals, ['cancelled', 'canceled'])) },
          ]} />
          <div className="grid gap-6 lg:grid-cols-2">
            <BreakdownChart title="By plan" subtitle="Where subscribers sit." kind="bar" source={pick(data, ['byPlan', 'planCounts'], {})} />
            <BreakdownChart title="By status" subtitle="Active against lapsing." source={pick(data, ['byStatus', 'statusCounts'], {})} />
          </div>
        </QueryGate>

        <section aria-label="All subscriptions" className="space-y-4">
          <h2 className="font-heading text-base font-bold text-foreground-strong">All subscriptions</h2>
          <FilterBar
            search={q}
            onSearch={(v) => set({ q: v, page: '1' })}
            searchPlaceholder="Search person, organisation or plan"
            values={{ status }}
            onSelect={(name, v) => set({ [name]: v, page: '1' })}
            selects={[{ name: 'status', label: 'Status', options: STATUSES.map((v) => ({ value: v, label: labelize(v) })) }]}
          />
          <QueryGate query={query} what="subscriptions">
            <DataTable
              caption="Subscriptions"
              columns={columns}
              rows={rows.map((r, i) => ({ ...r, id: idOf(r) ?? i }))}
              emptyMessage={q || status !== 'all' ? 'No subscriptions match those filters.' : 'No subscriptions yet.'}
              server={{ page, pageCount: pages, total, onPageChange: (p) => set({ page: String(p) }), sort: null, onSortChange: () => {} }}
            />
          </QueryGate>
        </section>

        {Array.isArray(expiring) && expiring.length > 0 && (
          <GenericTable title="Expiring soon" rows={expiring} caption="Expiring subscriptions" />
        )}
        {query.data && (
          <DetailSections data={data} exclude={['totals', 'counts', 'summary', 'byPlan', 'planCounts', 'byStatus', 'statusCounts', 'subscriptions', 'items', 'expiring', 'expiringSoon', 'renewalsDue']} />
        )}
      </div>
    </Screen>
  );
}

export default SubscriptionsScreen;
