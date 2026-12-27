import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { render } from '../../../../test/customRender.jsx';

vi.mock('../../command/api.js', () => ({
  commandApi: {
    overview: vi.fn(), trends: vi.fn(), finance: vi.fn(), transactions: vi.fn(), transactionsCsv: vi.fn(),
    organizations: vi.fn(), organization: vi.fn(), domains: vi.fn(), users: vi.fn(), user: vi.fn(),
    exams: vi.fn(), subscriptions: vi.fn(), activity: vi.fn(), everybody: vi.fn(), system: vi.fn(),
  },
  cleanParams: (p) => p,
}));
vi.mock('../../api.js', () => ({ adminApi: { exportResults: vi.fn() } }));
vi.mock('../../useAdmin.js', () => ({
  useAdminStats: () => ({ data: { stats: { users: { students: 10, growth: { weekPercent: 5 }, activity: {} }, usage: { activeNow: 2, completedSessions: 8, totalSessions: 10, averageScore: 60, topSubject: 'MTH201' }, content: { questions: 5, subjects: 2, levels: {} } }, recentUsers: [] }, isLoading: false, error: null }),
  useActivity: () => ({ data: { logs: [] } }),
  useFeedback: () => ({ data: { counts: { open: 1 } } }),
  useFlags: () => ({ data: { counts: { open: 2 } } }),
  useVerifications: () => ({ data: [{}] }),
  useAdsOverview: () => ({ data: { campaignsByStatus: { pending_review: 0 } } }),
}));
// Recharts needs a real layout box; the wrappers are covered by the UI kit.
vi.mock('../../../../components/data/charts.jsx', () => ({
  BrandBarChart: ({ label, data }) => <div role="img" aria-label={label}>{data.length} bars</div>,
  BrandDonutChart: ({ label, data }) => <div role="img" aria-label={label}>{data.length} slices</div>,
  BrandLineChart: ({ label }) => <div role="img" aria-label={label} />,
  BrandAreaChart: ({ label, data }) => <div role="img" aria-label={label}>{data.length} points</div>,
  BrandMultiLineChart: ({ label, series }) => <div role="img" aria-label={label}>{series.map((s) => s.label).join(', ')}</div>,
  BrandRadarChart: ({ label }) => <div role="img" aria-label={label} />,
}));

import { commandApi } from '../../command/api.js';
import CommandOverviewScreen from './CommandOverviewScreen.jsx';
import OrganizationsScreen, { OrganizationDetailScreen } from './OrganizationsScreen.jsx';
import DomainsScreen from './DomainsScreen.jsx';
import FinanceScreen from './FinanceScreen.jsx';
import ExamsScreen from './ExamsScreen.jsx';
import SubscriptionsScreen from './SubscriptionsScreen.jsx';
import EverybodyScreen from './EverybodyScreen.jsx';
import SystemScreen from './SystemScreen.jsx';
import ActivityCommandScreen from './ActivityCommandScreen.jsx';
import UserDetailScreen, { AllAccounts } from './UserDetailScreen.jsx';

const paged = (items) => ({ items, total: items.length, page: 1, pages: 1, limit: 15 });
// DataTable renders a phone card list and a desktop table, and detail
// sections repeat headline numbers, so most text legitimately appears twice.
const expectText = async (text) => expect((await screen.findAllByText(text)).length).toBeGreaterThan(0);
const expectLink = async (name, href) => {
  const links = await screen.findAllByRole('link', { name });
  expect(links.length).toBeGreaterThan(0);
  expect(links[0]).toHaveAttribute('href', href);
};

beforeEach(() => {
  vi.clearAllMocks();
  window.history.pushState({}, '', '/admin');
  commandApi.overview.mockResolvedValue({
    users: { total: 5476, activeNow: 37 }, organizations: { total: 4 },
    finance: { revenueKobo: 184500000, failedCount: 1 }, subscriptions: { active: 3, pastDue: 1 },
    exams: { completed: 29880 }, domains: { verified: 2, pending: 2 },
  });
  commandApi.trends.mockResolvedValue({ series: [{ date: '2026-12-26', signups: 50, exams: 400, revenueKobo: 900000 }] });
  commandApi.organizations.mockResolvedValue({ ...paged([{ id: 'org1', name: 'Bright Minds Academy', slug: 'bright-minds', plan: 'pro', status: 'active', membersCount: 14, studentsCount: 842, examsCount: 37, createdAt: '2026-10-01T00:00:00.000Z' }]), counts: { total: 1, active: 1 } });
  commandApi.organization.mockResolvedValue({
    organization: { id: 'org1', name: 'Bright Minds Academy', slug: 'bright-minds', plan: 'pro', status: 'active', membersCount: 14, studentsCount: 842 },
    owner: { id: 'u100', fullName: 'Adaeze Okafor', email: 'adaeze@example.com' },
    members: [{ id: 'u100', fullName: 'Adaeze Okafor', email: 'adaeze@example.com', role: 'owner' }],
    domains: [{ id: 'd1', domain: 'exams.brightminds.example', status: 'verified' }],
  });
  commandApi.domains.mockResolvedValue({ ...paged([{ id: 'd1', domain: 'exams.brightminds.example', status: 'verified', sslStatus: 'active', organization: { id: 'org1', name: 'Bright Minds Academy' } }]), counts: { total: 1, verified: 1 }, byStatus: { verified: 1 } });
  commandApi.finance.mockResolvedValue({
    totals: { revenueKobo: 184500000, paidCount: 3214, failedCount: 41, pendingCount: 12, mrrKobo: 3400000 },
    byStream: [{ stream: 'student_pass', revenueKobo: 96400000 }],
    byStatus: { paid: 3214, failed: 41 },
  });
  commandApi.transactions.mockResolvedValue(paged([{ id: 'tx1', reference: 'TFS-884120', stream: 'student_pass', status: 'paid', amountKobo: 50000, payer: { id: 'u1', fullName: 'Chioma Eze', email: 'chioma@example.com' }, createdAt: '2026-12-26T10:00:00.000Z' }]));
  commandApi.transactionsCsv.mockResolvedValue(new Blob(['reference\nTFS-884120'], { type: 'text/csv' }));
  commandApi.exams.mockResolvedValue({
    totals: { totalSessions: 31548, completedSessions: 29880, liveNow: 3, averageScore: 54, organizationExams: 111 },
    byStatus: { submitted: 29880, abandoned: 1668 },
    topSubjects: [{ name: 'GST112', count: 4210 }],
    recent: [{ id: 'sess1', title: 'MTH201 practice', status: 'submitted', score: 78 }],
  });
  commandApi.subscriptions.mockResolvedValue({
    ...paged([{ id: 'sub1', plan: 'studio', status: 'active', amountKobo: 2500000, organization: { id: 'org2', name: 'Lagos Code School' }, currentPeriodEnd: '2027-01-15T00:00:00.000Z' }]),
    totals: { active: 3, pastDue: 1, mrrKobo: 3400000 },
    byPlan: { studio: 1, pro: 3 }, byStatus: { active: 3, past_due: 1 },
  });
  commandApi.users.mockResolvedValue(paged([{ id: 'u1', fullName: 'Chioma Eze', email: 'chioma@example.com', type: 'student', isEmailVerified: true, matricNumber: 'CSC/2024/044' }]));
  commandApi.user.mockResolvedValue({
    user: { id: 'u1', fullName: 'Chioma Eze', email: 'chioma@example.com', type: 'student', isEmailVerified: true, createdAt: '2026-10-01T00:00:00.000Z' },
    counts: { exams: 24, payments: 2 },
    payments: [{ id: 'tx1', reference: 'TFS-884120', status: 'paid', amountKobo: 50000 }],
    exams: [{ id: 'sess1', subject: 'MTH201', status: 'submitted', score: 78 }],
  });
  commandApi.activity.mockResolvedValue(paged([{ id: 'act1', action: 'ORGANIZATION_SUSPENDED', type: 'organization', actor: { id: 'a1', fullName: 'Feranmi Oresajo' }, targetType: 'organization', targetId: 'org3', targetName: 'Sunrise Tutorials', metadata: { reason: 'payment overdue' }, createdAt: '2026-12-26T10:00:00.000Z' }]));
  commandApi.everybody.mockResolvedValue({
    totals: { organizations: 4, users: 32, students: 2573, exams: 111, domains: 4, subscriptions: { active: 3 } },
    organizationsByPlan: { free: 1, pro: 2, studio: 1 },
    organizationsByStatus: { active: 2, suspended: 1 },
  });
  commandApi.system.mockResolvedValue({
    status: 'healthy', version: '2026.12.27', environment: 'production', uptimeSeconds: 90000,
    database: { status: 'connected' },
    checks: [{ name: 'API', status: 'healthy', latencyMs: 42 }],
  });
});

describe('command overview', () => {
  it('renders platform totals, attention queue and trends', async () => {
    render(<CommandOverviewScreen />);
    expect(await screen.findByText('Command overview')).toBeInTheDocument();
    await expectText('5,476');
    expect(screen.getAllByText('Organisations').length).toBeGreaterThan(0);
    expect(screen.getByText('Failed payments')).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'Growth trends' })).toHaveTextContent('Signups');
    expect(commandApi.trends).toHaveBeenCalledWith(30);
  });

  it('still renders classic numbers when command totals fail', async () => {
    commandApi.overview.mockRejectedValue(new Error('boom'));
    render(<CommandOverviewScreen />);
    expect(await screen.findByText(/Command totals are unavailable/)).toBeInTheDocument();
    expect(screen.getAllByText('Users').length).toBeGreaterThan(0);
  });
});

describe('organisations', () => {
  it('lists organisations with drilldown links', async () => {
    render(<OrganizationsScreen />);
    await expectLink(/Bright Minds Academy/, '/admin/organizations/org1');
    expect(screen.getAllByText('842').length).toBeGreaterThan(0);
  });

  it('shows an empty state and an error state', async () => {
    commandApi.organizations.mockResolvedValue(paged([]));
    const { unmount } = render(<OrganizationsScreen />);
    await expectText('No organisations yet.');
    unmount();
    commandApi.organizations.mockRejectedValue(new Error('down'));
    render(<OrganizationsScreen />);
    expect(await screen.findByText(/down/)).toBeInTheDocument();
  });

  it('renders organisation detail with owner drilldown', async () => {
    window.history.pushState({}, '', '/admin/organizations/org1');
    render(<Routes><Route path="/admin/organizations/:id" element={<OrganizationDetailScreen />} /></Routes>);
    expect(await screen.findByRole('heading', { name: 'Bright Minds Academy' })).toBeInTheDocument();
    await expectLink('Adaeze Okafor', '/admin/users/u100');
    expect(commandApi.organization).toHaveBeenCalledWith('org1');
  });
});

describe('finance', () => {
  it('renders totals, transactions and exports CSV with current filters', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:csv');
    URL.revokeObjectURL = vi.fn();
    render(<FinanceScreen />);
    await expectText('TFS-884120');
    expect(screen.getByText('Revenue by stream')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
    await waitFor(() => expect(commandApi.transactionsCsv).toHaveBeenCalled());
  });
});

describe('domains, exams, subscriptions, everybody, system', () => {
  it('renders domains with organisation drilldown', async () => {
    render(<DomainsScreen />);
    await expectText('exams.brightminds.example');
    await expectLink(/Bright Minds Academy/, '/admin/organizations/org1');
  });

  it('renders exam oversight', async () => {
    render(<ExamsScreen />);
    await expectText('31,548');
    expect(screen.getAllByText('MTH201 practice').length).toBeGreaterThan(0);
  });

  it('renders subscriptions', async () => {
    render(<SubscriptionsScreen />);
    await expectLink(/Lagos Code School/, '/admin/organizations/org2');
    expect(screen.getByText('By plan')).toBeInTheDocument();
  });

  it('renders everybody totals', async () => {
    render(<EverybodyScreen />);
    await expectText('2,573');
    expect(screen.getByText('Organisations by plan')).toBeInTheDocument();
  });

  it('renders system health', async () => {
    render(<SystemScreen />);
    await expectText('2026.12.27');
    expect(screen.getAllByText('Health checks').length).toBeGreaterThan(0);
  });
});

describe('users and activity', () => {
  it('lists all accounts with drilldown', async () => {
    render(<AllAccounts />);
    await expectLink(/Chioma Eze/, '/admin/users/u1');
    expect(commandApi.users).toHaveBeenCalledWith(expect.objectContaining({ type: 'all' }));
  });

  it('renders user detail', async () => {
    window.history.pushState({}, '', '/admin/users/u1');
    render(<Routes><Route path="/admin/users/:id" element={<UserDetailScreen />} /></Routes>);
    expect(await screen.findByRole('heading', { name: 'Chioma Eze' })).toBeInTheDocument();
    expect(commandApi.user).toHaveBeenCalledWith('u1');
  });

  it('renders activity with actor and target drilldowns', async () => {
    render(<ActivityCommandScreen />);
    await expectLink(/Feranmi Oresajo/, '/admin/users/a1');
    await expectLink(/Sunrise Tutorials/, '/admin/organizations/org3');
    expect(commandApi.activity).toHaveBeenCalledWith(expect.objectContaining({ page: 1, limit: 20 }));
  });
});
