import { Link } from 'react-router-dom';
import {
  Activity, ArrowRight, Building2, ClipboardList, CreditCard, Download, Flag, Globe, Megaphone,
  MessageSquare, ShieldCheck, Users, Wallet,
} from 'lucide-react';
import { Badge, Button, Card, SegmentedControl, SkeletonCard, useToast } from '../../../../components/ui/index.js';
import { BrandAreaChart, BrandMultiLineChart } from '../../../../components/data/charts.jsx';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { formatMoney } from '../../../../utils/money.js';
import { adminApi } from '../../api.js';
import { useActivity, useAdminStats, useAdsOverview, useFeedback, useFlags, useVerifications } from '../../useAdmin.js';
import { useCommandOverview, useCommandTrends } from '../../command/useCommand.js';
import { ChartCard, DetailSections, MetricGrid } from '../../command/shared.jsx';
import { useUrlFilters } from '../../command/useUrlFilters.js';
import { fmtCount, hasSeries, labelize, num, pick, seriesFrom } from '../../command/normalize.js';
import { LoadError } from '../shared.jsx';
import { timeAgo } from '../format.js';

const firstNum = (obj, paths) => {
  const v = pick(obj, paths);
  return v == null ? null : num(v);
};
const moneyMetric = (obj, koboPaths, plainPaths = []) => {
  const kobo = firstNum(obj, koboPaths);
  if (kobo != null) return formatMoney(kobo);
  const plain = firstNum(obj, plainPaths);
  return plain == null ? null : formatMoney(Math.round(plain * 100));
};

/**
 * Command overview: platform totals and trends from /command/overview +
 * /command/trends, with the older attention queues kept underneath so
 * nothing operators relied on disappears. Either source can fail alone.
 */
function CommandOverviewScreen() {
  const toast = useToast();
  const { get, set } = useUrlFilters({ days: '30' });
  const days = ['7', '30', '90'].includes(get('days')) ? get('days') : '30';
  const overview = useCommandOverview();
  const trends = useCommandTrends(Number(days));
  const stats = useAdminStats();
  const activity = useActivity(8);
  const feedback = useFeedback({ limit: 1 });
  const flags = useFlags();
  const verifications = useVerifications('pending');
  const ads = useAdsOverview();

  const o = overview.data ?? {};
  const s = stats.data?.stats;
  const series = seriesFrom(trends.data);
  const trendSeries = [
    hasSeries(series, 'signups') && { key: 'signups', label: 'Signups' },
    hasSeries(series, 'exams') && { key: 'exams', label: 'Exams' },
    hasSeries(series, 'organizations') && { key: 'organizations', label: 'Organisations' },
    hasSeries(series, 'subscriptions') && { key: 'subscriptions', label: 'Subscriptions' },
  ].filter(Boolean);

  const metrics = [
    { label: 'Users', icon: Users, tone: 'primary', to: '/admin/users', value: fmtCount(firstNum(o, ['users.total', 'users.students', 'totalUsers', 'students']) ?? s?.users?.students), trend: s?.users?.growth?.weekPercent, trendLabel: 'new this week vs last' },
    { label: 'Organisations', icon: Building2, tone: 'sage', to: '/admin/organizations', value: fmtCount(firstNum(o, ['organizations.total', 'organizations.active', 'organisations.total', 'totalOrganizations', 'everybody.organizations'])) },
    { label: 'Revenue', icon: Wallet, tone: 'accent', to: '/admin/finance', value: moneyMetric(o, ['finance.revenueKobo', 'finance.totalRevenueKobo', 'revenueKobo', 'finance.paidKobo'], ['finance.revenue', 'revenue']) },
    { label: 'Active subscriptions', icon: CreditCard, tone: 'primary', to: '/admin/subscriptions', value: fmtCount(firstNum(o, ['subscriptions.active', 'subscriptions.total', 'activeSubscriptions'])) },
    { label: 'Exams taken', icon: ClipboardList, tone: 'sage', to: '/admin/exams', value: fmtCount(firstNum(o, ['exams.completed', 'exams.total', 'exams.sessions', 'totalExams']) ?? s?.usage?.completedSessions) },
    { label: 'Active now', icon: Activity, tone: 'accent', value: fmtCount(firstNum(o, ['users.activeNow', 'activeNow', 'usage.activeNow']) ?? s?.usage?.activeNow), trendLabel: 'exams started in the last hour' },
    { label: 'Domains verified', icon: Globe, tone: 'primary', to: '/admin/domains', value: fmtCount(firstNum(o, ['domains.verified', 'domains.total', 'totalDomains'])) },
    { label: 'MRR', icon: Wallet, tone: 'sage', to: '/admin/finance', value: moneyMetric(o, ['finance.mrrKobo', 'subscriptions.mrrKobo', 'mrrKobo'], ['finance.mrr', 'mrr']) },
  ].filter((m) => m.value !== '-');

  const attentionFromApi = pick(o, ['attention', 'alerts', 'needsAttention'], []);
  const attention = [
    ...(Array.isArray(attentionFromApi)
      ? attentionFromApi.map((a) => ({
          to: pick(a, ['to', 'href', 'link'], '/admin/activity'),
          icon: Flag,
          label: pick(a, ['label', 'title', 'name'], 'Needs attention'),
          count: pick(a, ['count', 'total', 'value']),
        }))
      : []),
    { to: '/admin/reports', icon: Flag, label: 'Reported questions', count: flags.data?.counts?.open },
    { to: '/admin/feedback', icon: MessageSquare, label: 'Feedback to answer', count: feedback.data?.counts?.open },
    { to: '/admin/verifications', icon: ShieldCheck, label: 'Verifications waiting', count: verifications.data?.length },
    { to: '/admin/ads', icon: Megaphone, label: 'Ads awaiting review', count: ads.data?.campaignsByStatus?.pending_review },
    { to: '/admin/finance?status=failed', icon: Wallet, label: 'Failed payments', count: firstNum(o, ['finance.failedCount', 'finance.failed', 'attention.failedPayments']) },
    { to: '/admin/domains?status=pending', icon: Globe, label: 'Domains not verified', count: firstNum(o, ['domains.pending', 'domains.unverified', 'attention.unverifiedDomains']) },
    { to: '/admin/subscriptions', icon: CreditCard, label: 'Subscriptions past due', count: firstNum(o, ['subscriptions.pastDue', 'subscriptions.past_due', 'attention.pastDueSubscriptions']) },
  ].filter((a) => a.count !== undefined && a.count !== null);

  const exportCsv = async () => {
    try {
      const blob = await adminApi.exportResults();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'testflow-results.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not export results', 'Please try again.');
    }
  };

  const loading = overview.isLoading && stats.isLoading;

  return (
    <Screen width="full">
      <PageHeader
        title="Command overview"
        subtitle="The whole platform: people, organisations, money, exams and health."
        action={(
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              label="Trend range"
              size="sm"
              value={days}
              onValueChange={(v) => set({ days: v })}
              options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }]}
            />
            <Button variant="outline" size="sm" onClick={exportCsv} leadingIcon={<Download size={15} />}>Export results</Button>
          </div>
        )}
      />

      <div className="mt-8 space-y-8">
        {overview.error && !stats.data && <LoadError error={overview.error} what="the command overview" />}
        {overview.error && stats.data && (
          <p className="rounded-[20px] border border-border bg-surface p-4 text-sm text-muted">
            Command totals are unavailable right now ({overview.error.message ?? 'request failed'}). Showing the classic overview numbers below.
          </p>
        )}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading">
            {Array.from({ length: 8 }, (_, i) => <SkeletonCard key={i} className="h-32" />)}
          </div>
        ) : (
          <MetricGrid metrics={metrics} />
        )}

        {attention.length > 0 && (
          <section aria-labelledby="attention">
            <h2 id="attention" className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Needs attention</h2>
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {attention.map(({ to, icon: Icon, label, count }) => (
                <li key={`${to}-${label}`}>
                  <Link to={to} className="flex items-center gap-3 rounded-[20px] border border-border bg-surface p-4 hover:border-border-strong hover:bg-surface-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-lavender)] text-primary"><Icon size={18} strokeWidth={1.5} aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-heading text-2xl font-extrabold leading-none tabular-nums text-foreground-strong">{count ?? '-'}</span>
                      <span className="mt-1 block text-sm text-muted">{label}</span>
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard
            title="Growth"
            subtitle={`Signups, exams and organisations over the last ${days} days.`}
            empty={!trendSeries.length}
            emptyText={trends.error ? 'Trends are unavailable right now.' : 'No trend data for this range yet.'}
          >
            <BrandMultiLineChart label="Growth trends" height={260} data={series} series={trendSeries} />
          </ChartCard>
          <ChartCard
            title="Revenue"
            subtitle={`Money in over the last ${days} days.`}
            empty={!hasSeries(series, 'revenue')}
            emptyText={trends.error ? 'Trends are unavailable right now.' : 'No revenue recorded for this range yet.'}
          >
            <BrandAreaChart
              label="Revenue trend"
              height={260}
              data={series.map((d) => ({ name: d.name, value: d.revenue }))}
              valueFormatter={(v) => formatMoney(Math.round(Number(v) * 100))}
            />
          </ChartCard>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card padding="lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-foreground-strong">Recent activity</h2>
              <Link to="/admin/activity" className="text-sm font-semibold text-primary hover:underline">Audit log</Link>
            </div>
            {activity.data?.logs?.length ? (
              <ul className="divide-y divide-border">
                {activity.data.logs.map((l) => (
                  <li key={l._id ?? l.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <span className="min-w-0 truncate text-foreground-strong">
                      <span className="font-semibold">{l.actor?.fullName ?? 'System'}</span> {labelize(l.action).toLowerCase()}
                    </span>
                    <Badge variant="outline" className="shrink-0">{timeAgo(l.createdAt)}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted">No activity yet.</p>
            )}
          </Card>
          <Card padding="lg">
            <h2 className="mb-4 font-heading text-base font-bold text-foreground-strong">Jump to</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {[
                ['/admin/organizations', 'Organisations'], ['/admin/finance', 'Finance'],
                ['/admin/subscriptions', 'Subscriptions'], ['/admin/exams', 'Exams'],
                ['/admin/domains', 'Domains'], ['/admin/everybody', 'Everybody'],
                ['/admin/system', 'System'], ['/admin/users', 'Users'],
              ].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-sm font-semibold text-foreground-strong hover:border-border-strong hover:bg-surface-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    {label}<ArrowRight size={15} className="text-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {overview.data && (
          <section aria-label="Platform detail">
            <h2 className="mb-3 font-heading text-base font-bold text-foreground-strong">Platform detail</h2>
            <DetailSections data={o} exclude={['attention', 'alerts', 'needsAttention']} />
          </section>
        )}
      </div>
    </Screen>
  );
}

export default CommandOverviewScreen;
