import { useState } from 'react';
import { CreditCard, Download, RotateCcw, Wallet, XCircle } from 'lucide-react';
import { Button, StatusBadge, useToast } from '../../../../components/ui/index.js';
import DataTable from '../../../../components/data/DataTable.jsx';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { formatMoney } from '../../../../utils/money.js';
import { commandApi } from '../../command/api.js';
import { useCommandFinance, useCommandTransactions } from '../../command/useCommand.js';
import { BreakdownChart, DetailSections, DrillLink, FilterBar, MetricGrid, QueryGate } from '../../command/shared.jsx';
import { useUrlFilters } from '../../command/useUrlFilters.js';
import { asPaged, fmtCount, fmtDateTime, idOf, labelize, moneyOf, nameOf, num, pick } from '../../command/normalize.js';

const PAGE = 15;
const STREAMS = ['student_pass', 'organization_subscription', 'exam_fee', 'ads', 'post_utme', 'library', 'payout'];
const TX_STATUSES = ['paid', 'pending', 'failed', 'refunded', 'cancelled', 'initialized'];

const moneyFrom = (obj, koboPaths, plainPaths = []) => {
  const kobo = pick(obj, koboPaths);
  if (kobo != null) return formatMoney(num(kobo, 0));
  const plain = pick(obj, plainPaths);
  return plain == null ? null : formatMoney(Math.round(num(plain, 0) * 100));
};

function FinanceScreen() {
  const toast = useToast();
  const [exporting, setExporting] = useState(false);
  const { get, set } = useUrlFilters({ page: '1' });
  const page = Math.max(1, Number(get('page')) || 1);
  const q = get('q');
  const stream = get('stream') || 'all';
  const status = get('status') || 'all';

  const finance = useCommandFinance();
  const tx = useCommandTransactions({ page, limit: PAGE, q, stream, status });
  const { items, total, pages } = asPaged(tx.data, ['transactions', 'payments']);
  const f = finance.data ?? {};
  const totals = pick(f, ['totals', 'summary'], f);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const blob = await commandApi.transactionsCsv({ q, stream, status });
      const url = URL.createObjectURL(blob instanceof Blob ? blob : new Blob([blob], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'testflow-transactions.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not export transactions', 'Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      key: 'reference', header: 'Transaction', primary: true,
      render: (r) => (
        <span>
          <span className="font-semibold text-foreground-strong">{pick(r, ['reference', 'ref', 'id', '_id'], '-')}</span>
          <span className="block text-xs text-muted">{labelize(pick(r, ['stream', 'type', 'kind', 'product'], 'payment'))}</span>
        </span>
      ),
    },
    {
      key: 'payer', header: 'From',
      render: (r) => {
        const payer = pick(r, ['payer', 'user', 'student', 'customer'], null);
        const org = pick(r, ['organization', 'organisation', 'org'], null);
        if (org && idOf(org)) return <DrillLink to={`/admin/organizations/${idOf(org)}`} sub={pick(r, ['payer.email', 'email'])}>{nameOf(org)}</DrillLink>;
        if (payer && idOf(payer)) return <DrillLink to={`/admin/users/${idOf(payer)}`} sub={pick(payer, ['email'])}>{nameOf(payer)}</DrillLink>;
        return <span>{payer ? nameOf(payer) : pick(r, ['payerName', 'email', 'organizationName'], '-')}</span>;
      },
    },
    { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="font-semibold tabular-nums text-foreground-strong">{moneyOf(r)}</span> },
    {
      key: 'status', header: 'Status', inline: true,
      render: (r) => {
        const s = String(pick(r, ['status', 'state'], 'pending')).toLowerCase();
        return <StatusBadge status={s} label={labelize(s)} />;
      },
    },
    { key: 'createdAt', header: 'When', render: (r) => fmtDateTime(pick(r, ['paidAt', 'createdAt', 'date'])) },
  ];

  return (
    <Screen width="full">
      <PageHeader
        title="Finance"
        subtitle="Every payment stream in one place, with the ledger underneath."
        action={<Button variant="outline" size="sm" loading={exporting} onClick={exportCsv} leadingIcon={<Download size={15} />}>Export CSV</Button>}
      />
      <div className="mt-8 space-y-6">
        <QueryGate query={finance} what="finance totals" skeleton="cards">
          <MetricGrid metrics={[
            { label: 'Revenue', icon: Wallet, tone: 'accent', value: moneyFrom(totals, ['revenueKobo', 'totalRevenueKobo', 'paidKobo', 'grossKobo'], ['revenue', 'totalRevenue']) },
            { label: 'Paid transactions', icon: CreditCard, tone: 'sage', value: fmtCount(pick(totals, ['paidCount', 'successfulCount', 'paid', 'transactions'])) },
            { label: 'Failed', icon: XCircle, tone: 'warning', to: '/admin/finance?status=failed', value: fmtCount(pick(totals, ['failedCount', 'failed'])) },
            { label: 'Pending', icon: CreditCard, tone: 'primary', to: '/admin/finance?status=pending', value: fmtCount(pick(totals, ['pendingCount', 'pending'])) },
            { label: 'Refunded', icon: RotateCcw, tone: 'warning', value: moneyFrom(totals, ['refundedKobo', 'refundsKobo'], ['refunded']) ?? fmtCount(pick(totals, ['refundedCount'])) },
            { label: 'MRR', icon: Wallet, tone: 'primary', value: moneyFrom(totals, ['mrrKobo'], ['mrr']) },
          ]} />
          <div className="grid gap-6 lg:grid-cols-2">
            <BreakdownChart
              title="Revenue by stream"
              subtitle="Where the money comes from."
              kind="bar"
              source={pick(f, ['byStream', 'streams', 'revenueByStream'], [])}
              valueKeys={['revenueKobo', 'amountKobo', 'totalKobo', 'value', 'amount']}
            />
            <BreakdownChart title="Transactions by status" subtitle="Paid against everything else." source={pick(f, ['byStatus', 'statusCounts'], {})} />
          </div>
        </QueryGate>

        <section aria-label="Transactions" className="space-y-4">
          <h2 className="font-heading text-base font-bold text-foreground-strong">Transactions</h2>
          <FilterBar
            search={q}
            onSearch={(v) => set({ q: v, page: '1' })}
            searchPlaceholder="Search reference, email or organisation"
            values={{ stream, status }}
            onSelect={(name, v) => set({ [name]: v, page: '1' })}
            selects={[
              { name: 'stream', label: 'Stream', options: STREAMS.map((v) => ({ value: v, label: labelize(v) })) },
              { name: 'status', label: 'Status', options: TX_STATUSES.map((v) => ({ value: v, label: labelize(v) })) },
            ]}
          />
          <QueryGate query={tx} what="transactions">
            <DataTable
              caption="Transactions"
              columns={columns}
              rows={items.map((r, i) => ({ ...r, id: idOf(r) ?? pick(r, ['reference'], i) }))}
              emptyMessage={q || stream !== 'all' || status !== 'all' ? 'No transactions match those filters.' : 'No transactions yet.'}
              server={{ page, pageCount: pages, total, onPageChange: (p) => set({ page: String(p) }), sort: null, onSortChange: () => {} }}
            />
          </QueryGate>
        </section>

        {finance.data && <DetailSections data={f} exclude={['byStream', 'streams', 'revenueByStream', 'byStatus', 'statusCounts', 'totals', 'summary']} />}
      </div>
    </Screen>
  );
}

export default FinanceScreen;
