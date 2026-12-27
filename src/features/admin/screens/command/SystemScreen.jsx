import { Activity, Database, Server, ShieldCheck } from 'lucide-react';
import { Badge, Card } from '../../../../components/ui/index.js';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { useCommandSystem } from '../../command/useCommand.js';
import { DetailSections, GenericTable, MetricGrid, QueryGate } from '../../command/shared.jsx';
import { fmtCount, fmtDateTime, labelize, pick } from '../../command/normalize.js';

const uptimeLabel = (data) => {
  const seconds = pick(data, ['uptimeSeconds', 'uptime.seconds', 'process.uptimeSeconds']);
  if (seconds != null) {
    const s = Number(seconds);
    if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min`;
    if (s < 86400) return `${Math.round(s / 360) / 10} h`;
    return `${Math.round(s / 8640) / 10} days`;
  }
  const started = pick(data, ['startedAt', 'bootedAt', 'process.startedAt']);
  return started ? `since ${fmtDateTime(started)}` : null;
};

/** Platform health: status, database, queues/jobs, storage and config checks. */
function SystemScreen() {
  const query = useCommandSystem();
  const data = query.data ?? {};
  const status = String(pick(data, ['status', 'health', 'overall'], '')).toLowerCase();
  const checks = pick(data, ['checks', 'healthChecks', 'services'], []);
  const jobs = pick(data, ['jobs', 'queues', 'workers', 'cron'], []);

  return (
    <Screen width="full">
      <PageHeader
        title="System"
        subtitle="Is the platform healthy, and what is it running?"
        action={status ? <Badge variant={status === 'healthy' || status === 'ok' || status === 'up' ? 'success' : status === 'degraded' ? 'warning' : 'danger'}>{labelize(status)}</Badge> : null}
      />
      <div className="mt-8 space-y-6">
        <QueryGate query={query} what="system health" skeleton="cards">
          <MetricGrid metrics={[
            { label: 'Status', icon: ShieldCheck, tone: 'sage', value: status ? labelize(status) : null },
            { label: 'Uptime', icon: Activity, tone: 'primary', value: uptimeLabel(data) },
            { label: 'Version', icon: Server, tone: 'accent', value: pick(data, ['version', 'release', 'build', 'commit']) },
            { label: 'Environment', icon: Server, tone: 'primary', value: pick(data, ['environment', 'env', 'nodeEnv']) ? labelize(pick(data, ['environment', 'env', 'nodeEnv'])) : null },
            { label: 'Database', icon: Database, tone: 'sage', value: pick(data, ['database.status', 'db.status', 'database', 'db']) && typeof pick(data, ['database.status', 'db.status', 'database', 'db']) === 'string' ? labelize(pick(data, ['database.status', 'db.status', 'database', 'db'])) : null },
            { label: 'Queued jobs', icon: Activity, tone: 'warning', value: fmtCount(pick(data, ['queues.pending', 'jobs.pending', 'queueDepth', 'pendingJobs'])) },
          ]} />
          {Array.isArray(checks) && checks.length > 0 && (
            <GenericTable title="Health checks" rows={checks} caption="Health checks" />
          )}
          {Array.isArray(jobs) && jobs.length > 0 && jobs !== checks && (
            <GenericTable title="Jobs and queues" rows={jobs} caption="Jobs and queues" />
          )}
          <DetailSections data={data} exclude={['checks', 'healthChecks', 'services', 'jobs', 'queues', 'workers', 'cron']} />
          {!query.data && (
            <Card padding="lg"><p className="text-sm text-muted">No system information returned.</p></Card>
          )}
        </QueryGate>
      </div>
    </Screen>
  );
}

export default SystemScreen;
