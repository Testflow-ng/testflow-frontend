import { Building2, ClipboardList, CreditCard, Globe, Users } from 'lucide-react';
import Screen, { PageHeader } from '../../../../components/layout/Screen.jsx';
import { useCommandEverybody } from '../../command/useCommand.js';
import { BreakdownChart, DetailSections, MetricGrid, QueryGate } from '../../command/shared.jsx';
import { fmtCount, pick } from '../../command/normalize.js';

/**
 * Testflow for Everyone at platform level: organisations, their people,
 * exams, domains and plans. Drilldowns go to the dedicated pages.
 */
function EverybodyScreen() {
  const query = useCommandEverybody();
  const data = query.data ?? {};
  const totals = pick(data, ['totals', 'counts', 'summary'], data);

  return (
    <Screen width="full">
      <PageHeader title="Everybody" subtitle="Testflow for Everyone: organisations running their own exams and sites." />
      <div className="mt-8 space-y-6">
        <QueryGate query={query} what="Everybody" skeleton="cards">
          <MetricGrid metrics={[
            { label: 'Organisations', icon: Building2, tone: 'primary', to: '/admin/organizations', value: fmtCount(pick(totals, ['organizations.total', 'organizations', 'orgs', 'totalOrganizations'])) },
            { label: 'Organisers and members', icon: Users, tone: 'sage', to: '/admin/users?type=organizer', value: fmtCount(pick(totals, ['users.total', 'users', 'members', 'organizers'])) },
            { label: 'Organisation students', icon: Users, tone: 'accent', value: fmtCount(pick(totals, ['students.total', 'students', 'orgStudents'])) },
            { label: 'Exams', icon: ClipboardList, tone: 'primary', to: '/admin/exams', value: fmtCount(pick(totals, ['exams.total', 'exams', 'totalExams'])) },
            { label: 'Domains', icon: Globe, tone: 'sage', to: '/admin/domains', value: fmtCount(pick(totals, ['domains.total', 'domains', 'domains.verified'])) },
            { label: 'Active subscriptions', icon: CreditCard, tone: 'accent', to: '/admin/subscriptions', value: fmtCount(pick(totals, ['subscriptions.active', 'subscriptions', 'activeSubscriptions'])) },
          ]} />
          <div className="grid gap-6 lg:grid-cols-2">
            <BreakdownChart title="Organisations by plan" subtitle="Free against paid." kind="bar" source={pick(data, ['organizationsByPlan', 'byPlan', 'planCounts'], {})} />
            <BreakdownChart title="Organisations by status" subtitle="Active against suspended." source={pick(data, ['organizationsByStatus', 'byStatus', 'statusCounts'], {})} />
          </div>
          <DetailSections
            data={data}
            exclude={['organizationsByPlan', 'byPlan', 'planCounts', 'organizationsByStatus', 'byStatus', 'statusCounts']}
            linkForList={(key) =>
              /org/i.test(key)
                ? (row) => (row.id ?? row._id ? `/admin/organizations/${row.id ?? row._id}` : null)
                : /user|member|student/i.test(key)
                  ? (row) => (row.id ?? row._id ? `/admin/users/${row.id ?? row._id}` : null)
                  : null
            }
          />
        </QueryGate>
      </div>
    </Screen>
  );
}

export default EverybodyScreen;
