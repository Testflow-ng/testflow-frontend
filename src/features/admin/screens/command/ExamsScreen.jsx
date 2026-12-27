import { ClipboardList, Radio, TrendingUp, Users } from 'lucide-react';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { useCommandExams } from '../../command/useCommand.js';
import { BreakdownChart, DetailSections, GenericTable, MetricGrid, QueryGate } from '../../command/shared.jsx';
import { fmtCount, pick } from '../../command/normalize.js';

/**
 * Exam oversight: platform CBT and organisation exams together.
 * Summary first, then whatever live/recent lists the endpoint returns.
 */
function ExamsScreen() {
  const query = useCommandExams();
  const data = query.data ?? {};
  const totals = pick(data, ['totals', 'summary', 'stats'], data);
  const live = pick(data, ['live', 'liveSessions', 'inProgress', 'activeSessions'], []);
  const recent = pick(data, ['recent', 'recentSessions', 'recentExams', 'items', 'exams', 'sessions'], []);
  const orgExams = pick(data, ['organizationExams', 'orgExams', 'everybodyExams'], []);

  return (
    <Screen width="full">
      <PageHeader title="Exams" subtitle="Sessions, live rooms and organisation exams across the platform." />
      <div className="mt-8 space-y-6">
        <QueryGate query={query} what="exams" skeleton="cards">
          <MetricGrid metrics={[
            { label: 'Sessions started', icon: ClipboardList, tone: 'primary', value: fmtCount(pick(totals, ['totalSessions', 'sessions', 'total', 'started'])) },
            { label: 'Finished', icon: ClipboardList, tone: 'sage', value: fmtCount(pick(totals, ['completedSessions', 'completed', 'submitted', 'finished'])) },
            { label: 'Live now', icon: Radio, tone: 'accent', value: fmtCount(pick(totals, ['liveNow', 'activeNow', 'inProgress', 'live']) ?? (Array.isArray(live) && live.length ? live.length : null)) },
            { label: 'Platform average', icon: TrendingUp, tone: 'primary', value: pick(totals, ['averageScore', 'avgScore']) != null ? `${Math.round(pick(totals, ['averageScore', 'avgScore']))}%` : null },
            { label: 'Organisation exams', icon: Users, tone: 'sage', to: '/admin/organizations', value: fmtCount(pick(totals, ['organizationExams', 'orgExams', 'everybodyExams']) ?? (Array.isArray(orgExams) && orgExams.length ? orgExams.length : null)) },
            { label: 'Abandoned', icon: ClipboardList, tone: 'warning', value: fmtCount(pick(totals, ['abandoned', 'timedOut', 'incomplete'])) },
          ]} />
          <div className="grid gap-6 lg:grid-cols-2">
            <BreakdownChart title="Sessions by status" subtitle="Finished against stuck or abandoned." source={pick(data, ['byStatus', 'statusCounts'], {})} />
            <BreakdownChart title="Most practised" subtitle="Subjects or exams with the most sessions." kind="bar" source={pick(data, ['topSubjects', 'bySubject', 'topExams'], [])} />
          </div>
          {Array.isArray(live) && live.length > 0 && <GenericTable title="Live now" rows={live} caption="Live sessions" />}
          {Array.isArray(recent) && recent.length > 0 && (
            <GenericTable
              title="Recent exams and sessions"
              rows={recent}
              caption="Recent exams"
              linkFor={(row) => {
                const orgId = pick(row, ['organizationId', 'orgId', 'organization.id', 'org.id']);
                return orgId ? `/admin/organizations/${orgId}` : null;
              }}
            />
          )}
          {Array.isArray(orgExams) && orgExams.length > 0 && orgExams !== recent && (
            <GenericTable title="Organisation exams" rows={orgExams} caption="Organisation exams" />
          )}
          <DetailSections
            data={data}
            exclude={['totals', 'summary', 'stats', 'byStatus', 'statusCounts', 'topSubjects', 'bySubject', 'topExams', 'live', 'liveSessions', 'inProgress', 'activeSessions', 'recent', 'recentSessions', 'recentExams', 'items', 'exams', 'sessions', 'organizationExams', 'orgExams', 'everybodyExams']}
          />
        </QueryGate>
      </div>
    </Screen>
  );
}

export default ExamsScreen;
