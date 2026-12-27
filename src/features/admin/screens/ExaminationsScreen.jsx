import { Activity, CheckCircle2, ClipboardList, TrendingUp } from 'lucide-react';
import { Card, SkeletonCard } from '../../../components/ui/index.js';
import StatCard from '../../../components/data/StatCard.jsx';
import { BrandBarChart, BrandDonutChart } from '../../../components/data/charts.jsx';
import Screen, { PageHeader } from '../../../components/layout/Screen.jsx';
import { useAdminStats } from '../useAdmin.js';
import BackendBoundary from '../components/BackendBoundary.jsx';
import { LoadError } from './shared.jsx';

const REQUIRED_FIELDS = [
  { label: 'Organization ownership', detail: 'Organization name/ID for every organization exam.' },
  { label: 'Exam status', detail: 'Draft, published, scheduled, live/ongoing and archived.' },
  { label: 'Participation', detail: 'Started, completed, abandoned and average score per exam.' },
  { label: 'Scheduling', detail: 'Starts at, duration and Live CBT state.' },
  { label: 'Recent activity', detail: 'Newest exams, submissions and result events across organizations.' },
  { label: 'Filters & paging', detail: 'Organization, status, date range, search, page and limit with role-scoped access.' },
];

function ExaminationsScreen() {
  const stats = useAdminStats();

  return (
    <Screen width="full">
      <PageHeader
        title="Examinations"
        subtitle="Platform practice activity today, plus the organization exam operations still missing from the admin API."
      />

      {stats.isLoading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <SkeletonCard key={i} className="h-28" />)}
        </div>
      ) : stats.error ? (
        <div className="mt-8"><LoadError error={stats.error} what="examination activity" /></div>
      ) : (
        <div className="mt-8 space-y-8">
          <section aria-labelledby="platform-sessions">
            <h2 id="platform-sessions" className="font-heading text-lg font-extrabold tracking-tight text-foreground-strong">Platform practice sessions</h2>
            <p className="mt-1 text-sm text-muted">Lifetime totals from the existing admin stats endpoint. These cover platform CBT attempts, not organization-run exams.</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Sessions started" value={stats.data.stats.usage.totalSessions} icon={ClipboardList} tone="primary" />
              <StatCard label="Sessions submitted" value={stats.data.stats.usage.completedSessions} icon={CheckCircle2} tone="success" />
              <StatCard label="Started in the last hour" value={stats.data.stats.usage.activeNow} icon={Activity} tone="sage" />
              <StatCard label="Platform average" value={`${stats.data.stats.usage.averageScore}%`} icon={TrendingUp} tone="accent" trendLabel={`Most practised: ${stats.data.stats.usage.topSubject}`} />
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card padding="lg">
              <h2 className="font-heading text-base font-bold text-foreground-strong">Completion split</h2>
              <p className="mb-3 text-sm text-muted">Submitted sessions against sessions not finished.</p>
              <BrandDonutChart
                label="Platform session completion"
                height={200}
                animate
                centerLabel={`${stats.data.stats.usage.totalSessions ? Math.round((stats.data.stats.usage.completedSessions / stats.data.stats.usage.totalSessions) * 100) : 0}%`}
                data={[
                  { name: 'Submitted', value: stats.data.stats.usage.completedSessions },
                  { name: 'Not finished', value: Math.max(0, stats.data.stats.usage.totalSessions - stats.data.stats.usage.completedSessions) },
                ]}
              />
            </Card>
            <Card padding="lg">
              <h2 className="font-heading text-base font-bold text-foreground-strong">Subjects by level</h2>
              <p className="mb-3 text-sm text-muted">Where the question bank is concentrated.</p>
              <BrandBarChart
                label="Subjects by level"
                height={200}
                highlightLast={false}
                animate
                data={Object.entries(stats.data.stats.content.levels ?? {}).map(([name, value]) => ({ name, value }))}
              />
            </Card>
          </div>
        </div>
      )}

      <div className="mt-8">
        <BackendBoundary
          title="Organization examinations are not listed in the admin API"
          description="There is no platform-wide examination endpoint. The organization console can list one organization's exams after membership checks, but the internal admin team cannot inspect all organizations' exams, schedules, participation or results from one operational view."
          endpoint="GET /api/v1/admin/examinations?organizationId=&status=&q=&page=&limit="
          fields={REQUIRED_FIELDS}
        />
      </div>
    </Screen>
  );
}

export default ExaminationsScreen;
