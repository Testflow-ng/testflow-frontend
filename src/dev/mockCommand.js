// DEV ONLY: sample data for the admin command centre (`/api/admin/command/*`),
// served by mockApi.js while VITE_DEV_BYPASS_AUTH=true. Shapes mirror the
// backend contract, including the `{ data }` envelope. Never imported by
// production screens.
const ago = (h) => new Date(Date.now() - h * 3600000).toISOString();
const day = (d) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);

const organizations = [
  { id: 'org1', name: 'Bright Minds Academy', slug: 'bright-minds', plan: 'pro', status: 'active', owner: { id: 'u100', fullName: 'Adaeze Okafor', email: 'adaeze@brightminds.example' }, membersCount: 14, studentsCount: 842, examsCount: 37, createdAt: ago(24 * 90) },
  { id: 'org2', name: 'Lagos Code School', slug: 'lagos-code', plan: 'studio', status: 'active', owner: { id: 'u101', fullName: 'Tunde Bello', email: 'tunde@lagoscode.example' }, membersCount: 9, studentsCount: 1204, examsCount: 58, createdAt: ago(24 * 140) },
  { id: 'org3', name: 'Sunrise Tutorials', slug: 'sunrise', plan: 'free', status: 'suspended', owner: { id: 'u102', fullName: 'Kemi Adeyemi', email: 'kemi@sunrise.example' }, membersCount: 3, studentsCount: 96, examsCount: 4, createdAt: ago(24 * 30) },
  { id: 'org4', name: 'Northern Star College', slug: 'northern-star', plan: 'pro', status: 'trialing', owner: { id: 'u103', fullName: 'Ibrahim Musa', email: 'ibrahim@northernstar.example' }, membersCount: 6, studentsCount: 431, examsCount: 12, createdAt: ago(24 * 9) },
];

const domains = [
  { id: 'd1', domain: 'exams.brightminds.example', status: 'verified', sslStatus: 'active', organization: { id: 'org1', name: 'Bright Minds Academy' }, verifiedAt: ago(24 * 80), createdAt: ago(24 * 82) },
  { id: 'd2', domain: 'cbt.lagoscode.example', status: 'verified', sslStatus: 'active', organization: { id: 'org2', name: 'Lagos Code School' }, verifiedAt: ago(24 * 120), createdAt: ago(24 * 121) },
  { id: 'd3', domain: 'tests.sunrise.example', status: 'dns_pending', sslStatus: 'ssl_pending', organization: { id: 'org3', name: 'Sunrise Tutorials' }, verifiedAt: null, createdAt: ago(30) },
  { id: 'd4', domain: 'portal.northernstar.example', status: 'pending', sslStatus: 'ssl_pending', organization: { id: 'org4', name: 'Northern Star College' }, verifiedAt: null, createdAt: ago(5) },
];

const users = [
  { id: 'u100', fullName: 'Adaeze Okafor', email: 'adaeze@brightminds.example', type: 'organizer', role: 'student', isEmailVerified: true, lastLoginAt: ago(2), createdAt: ago(24 * 95) },
  { id: 'u1', fullName: 'Chioma Eze', email: 'chioma@oauife.edu.ng', type: 'student', role: 'student', matricNumber: 'CSC/2024/044', isEmailVerified: true, lastLoginAt: ago(1), createdAt: ago(24 * 60) },
  { id: 'u2', fullName: 'Tunde Bello', email: 'tunde@oauife.edu.ng', type: 'student', role: 'student', matricNumber: 'CSC/2024/118', isEmailVerified: true, lastLoginAt: ago(5), createdAt: ago(24 * 55) },
  { id: 'a1', fullName: 'Feranmi Oresajo', email: 'feranmi@testflow.example', type: 'super_admin', role: 'super_admin', isEmailVerified: true, lastLoginAt: ago(0.5), createdAt: ago(24 * 300) },
  { id: 'u9', fullName: 'Segun Ade', email: 'segun@oauife.edu.ng', type: 'student', role: 'student', matricNumber: 'ENG/2024/007', isEmailVerified: false, lastLoginAt: null, createdAt: ago(24 * 3) },
];

const transactions = [
  { id: 'tx1', reference: 'TFS-884120', stream: 'student_pass', status: 'paid', amountKobo: 50000, currency: 'NGN', payer: { id: 'u1', fullName: 'Chioma Eze', email: 'chioma@oauife.edu.ng' }, createdAt: ago(3), paidAt: ago(3) },
  { id: 'tx2', reference: 'TFO-2210', stream: 'organization_subscription', status: 'paid', amountKobo: 2500000, currency: 'NGN', organization: { id: 'org2', name: 'Lagos Code School' }, createdAt: ago(26), paidAt: ago(26) },
  { id: 'tx3', reference: 'TFS-884155', stream: 'student_pass', status: 'failed', amountKobo: 50000, currency: 'NGN', payer: { id: 'u2', fullName: 'Tunde Bello', email: 'tunde@oauife.edu.ng' }, createdAt: ago(8), paidAt: null },
  { id: 'tx4', reference: 'TFA-991', stream: 'ads', status: 'paid', amountKobo: 700000, currency: 'NGN', payer: { fullName: 'Campus Laptops', email: 'ads@campuslaptops.example' }, createdAt: ago(50), paidAt: ago(50) },
  { id: 'tx5', reference: 'TFE-5521', stream: 'exam_fee', status: 'pending', amountKobo: 150000, currency: 'NGN', organization: { id: 'org1', name: 'Bright Minds Academy' }, createdAt: ago(1), paidAt: null },
  { id: 'tx6', reference: 'TFS-883900', stream: 'student_pass', status: 'refunded', amountKobo: 150000, currency: 'NGN', payer: { id: 'u9', fullName: 'Segun Ade', email: 'segun@oauife.edu.ng' }, createdAt: ago(24 * 4), paidAt: ago(24 * 4) },
];

const subscriptions = [
  { id: 'sub1', plan: 'studio', status: 'active', amountKobo: 2500000, organization: { id: 'org2', name: 'Lagos Code School' }, currentPeriodEnd: ago(-24 * 18), createdAt: ago(24 * 140) },
  { id: 'sub2', plan: 'pro', status: 'active', amountKobo: 900000, organization: { id: 'org1', name: 'Bright Minds Academy' }, currentPeriodEnd: ago(-24 * 6), createdAt: ago(24 * 90) },
  { id: 'sub3', plan: 'pass_30d', status: 'active', amountKobo: 50000, user: { id: 'u1', fullName: 'Chioma Eze', email: 'chioma@oauife.edu.ng' }, currentPeriodEnd: ago(-24 * 21), createdAt: ago(24 * 9) },
  { id: 'sub4', plan: 'pro', status: 'past_due', amountKobo: 900000, organization: { id: 'org3', name: 'Sunrise Tutorials' }, currentPeriodEnd: ago(24 * 2), createdAt: ago(24 * 30) },
  { id: 'sub5', plan: 'pro', status: 'trialing', amountKobo: 900000, organization: { id: 'org4', name: 'Northern Star College' }, currentPeriodEnd: ago(-24 * 5), createdAt: ago(24 * 9) },
];

const activity = [
  { id: 'act1', action: 'ORGANIZATION_SUSPENDED', type: 'organization', actor: { id: 'a1', fullName: 'Feranmi Oresajo' }, targetType: 'organization', targetId: 'org3', targetName: 'Sunrise Tutorials', metadata: { reason: 'payment overdue' }, createdAt: ago(2) },
  { id: 'act2', action: 'PAYMENT_PAID', type: 'payment', actor: { id: 'u1', fullName: 'Chioma Eze' }, targetType: 'transaction', targetId: 'tx1', metadata: { reference: 'TFS-884120', amountKobo: 50000 }, createdAt: ago(3) },
  { id: 'act3', action: 'DOMAIN_VERIFIED', type: 'domain', actor: null, targetType: 'domain', targetId: 'd1', targetName: 'exams.brightminds.example', metadata: {}, createdAt: ago(24 * 3) },
  { id: 'act4', action: 'ENTITLEMENT_GRANT', type: 'admin', actor: { id: 'a1', fullName: 'Feranmi Oresajo' }, targetType: 'user', targetId: 'u2', targetName: 'Tunde Bello', metadata: { key: 'ad_free', days: 30 }, createdAt: ago(24 * 5) },
];

const page = (items, params) => {
  const limit = Number(params.limit ?? 15);
  const pg = Number(params.page ?? 1);
  return { items: items.slice((pg - 1) * limit, pg * limit), total: items.length, page: pg, limit, pages: Math.max(1, Math.ceil(items.length / limit)) };
};
const matches = (row, q, fields) => !q || fields.map((f) => String(f(row) ?? '')).join(' ').toLowerCase().includes(String(q).toLowerCase());
const wrap = (data) => ({ data });

export function commandRoute(method, path, _body, config = {}) {
  if (method !== 'GET') return undefined;
  const params = config.params ?? {};
  const base = '/api/admin/command';

  if (path === `${base}/overview`) {
    return wrap({
      users: { total: 5476, students: 5201, activeNow: 37 },
      organizations: { total: organizations.length, active: 2 },
      finance: { revenueKobo: 184500000, mrrKobo: 3400000, failedCount: 1 },
      subscriptions: { active: 3, pastDue: 1 },
      exams: { total: 31548, completed: 29880 },
      domains: { total: domains.length, verified: 2, pending: 2 },
      generatedAt: new Date().toISOString(),
    });
  }
  if (path === `${base}/trends`) {
    const days = Math.min(90, Math.max(1, Number(params.days ?? 30)));
    return wrap({
      days,
      series: Array.from({ length: days }, (_, i) => ({
        date: day(days - 1 - i),
        signups: 40 + ((i * 13) % 55),
        exams: 300 + ((i * 47) % 420),
        organizations: i % 9 === 0 ? 1 : 0,
        revenueKobo: 900000 + ((i * 31) % 70) * 25000,
      })),
    });
  }
  if (path === `${base}/finance`) {
    return wrap({
      totals: { revenueKobo: 184500000, paidCount: 3214, failedCount: 41, pendingCount: 12, refundedKobo: 450000, mrrKobo: 3400000 },
      byStream: [
        { stream: 'student_pass', revenueKobo: 96400000, count: 1928 },
        { stream: 'organization_subscription', revenueKobo: 61200000, count: 86 },
        { stream: 'ads', revenueKobo: 18900000, count: 54 },
        { stream: 'exam_fee', revenueKobo: 8000000, count: 1146 },
      ],
      byStatus: { paid: 3214, failed: 41, pending: 12, refunded: 3 },
    });
  }
  if (path === `${base}/finance/transactions.csv`) {
    const rows = transactions.filter((t) =>
      matches(t, params.q, [(r) => r.reference, (r) => r.payer?.email, (r) => r.organization?.name]) &&
      (!params.stream || t.stream === params.stream) &&
      (!params.status || t.status === params.status));
    const csv = ['reference,stream,status,amountKobo,createdAt', ...rows.map((t) => [t.reference, t.stream, t.status, t.amountKobo, t.createdAt].join(','))].join('\n');
    return new Blob([csv], { type: 'text/csv' });
  }
  if (path === `${base}/finance/transactions`) {
    const rows = transactions.filter((t) =>
      matches(t, params.q, [(r) => r.reference, (r) => r.payer?.email, (r) => r.payer?.fullName, (r) => r.organization?.name]) &&
      (!params.stream || t.stream === params.stream) &&
      (!params.status || t.status === params.status));
    return wrap(page(rows, params));
  }
  if (path === `${base}/organizations`) {
    const rows = organizations.filter((o) =>
      matches(o, params.q, [(r) => r.name, (r) => r.slug, (r) => r.owner?.email]) &&
      (!params.status || o.status === params.status) &&
      (!params.plan || o.plan === params.plan));
    return wrap({ ...page(rows, params), counts: { total: organizations.length, active: 2, suspended: 1, paid: 2 } });
  }
  const orgMatch = path.match(new RegExp(`^${base}/organizations/([^/]+)$`));
  if (orgMatch) {
    const org = organizations.find((o) => o.id === orgMatch[1]);
    if (!org) return wrap({ organization: null });
    return wrap({
      organization: org,
      owner: org.owner,
      subscription: subscriptions.find((s) => s.organization?.id === org.id) ?? null,
      members: users.slice(0, 3).map((u) => ({ id: u.id, fullName: u.fullName, email: u.email, role: 'member' })),
      domains: domains.filter((d) => d.organization.id === org.id),
      exams: [{ id: 'ex1', title: 'Midterm CBT', status: 'published', attempts: 412, createdAt: ago(24 * 12) }],
      payments: transactions.filter((t) => t.organization?.id === org.id),
      usage: { storageMb: 128, questions: 940, attemptsThisMonth: 2210 },
    });
  }
  if (path === `${base}/domains`) {
    const rows = domains.filter((d) =>
      matches(d, params.q, [(r) => r.domain, (r) => r.organization?.name]) &&
      (!params.status || d.status === params.status));
    return wrap({ ...page(rows, params), counts: { total: domains.length, verified: 2, pending: 2, failed: 0 }, byStatus: { verified: 2, dns_pending: 1, pending: 1 } });
  }
  if (path === `${base}/users`) {
    const rows = users.filter((u) =>
      matches(u, params.q, [(r) => r.fullName, (r) => r.email, (r) => r.matricNumber]) &&
      (!params.type || u.type === params.type || u.role === params.type));
    return wrap(page(rows, params));
  }
  const userMatch = path.match(new RegExp(`^${base}/users/([^/]+)$`));
  if (userMatch) {
    const user = users.find((u) => u.id === userMatch[1]) ?? users[1];
    return wrap({
      user,
      counts: { exams: 24, payments: 2, organizations: 1 },
      entitlements: [{ id: 'ent1', key: 'ad_free', status: 'active', expiresAt: ago(-24 * 21) }],
      payments: transactions.filter((t) => t.payer?.id === user.id),
      exams: [{ id: 'sess1', subject: 'MTH201', status: 'submitted', score: 78, createdAt: ago(26) }],
      organizations: organizations.filter((o) => o.owner.id === user.id),
      activity: activity.filter((a) => a.actor?.id === user.id || a.targetId === user.id),
    });
  }
  if (path === `${base}/exams`) {
    return wrap({
      totals: { totalSessions: 31548, completedSessions: 29880, liveNow: 3, averageScore: 54, organizationExams: 111, abandoned: 1668 },
      byStatus: { submitted: 29880, in_progress: 3, abandoned: 1668 },
      topSubjects: [
        { name: 'GST112', count: 4210 }, { name: 'MTH201', count: 3105 },
        { name: 'CSC201', count: 2874 }, { name: 'PHY101', count: 2402 },
      ],
      live: [{ id: 'live1', title: 'MTH201 revision room', status: 'live', participants: 48, startedAt: ago(0.4) }],
      recent: [
        { id: 'sess1', title: 'MTH201 practice', status: 'submitted', score: 78, student: 'Chioma Eze', createdAt: ago(2) },
        { id: 'ex1', title: 'Midterm CBT', status: 'published', organizationId: 'org1', attempts: 412, createdAt: ago(24 * 12) },
      ],
    });
  }
  if (path === `${base}/subscriptions`) {
    const rows = subscriptions.filter((s) =>
      matches(s, params.q, [(r) => r.organization?.name, (r) => r.user?.fullName, (r) => r.plan]) &&
      (!params.status || s.status === params.status));
    return wrap({
      ...page(rows, params),
      totals: { active: 3, pastDue: 1, trialing: 1, cancelled: 0, mrrKobo: 3400000 },
      byPlan: { studio: 1, pro: 3, pass_30d: 1 },
      byStatus: { active: 3, past_due: 1, trialing: 1 },
      expiring: subscriptions.filter((s) => s.status === 'active').slice(0, 2),
    });
  }
  if (path === `${base}/activity`) {
    const rows = activity.filter((a) =>
      matches(a, params.q, [(r) => r.action, (r) => r.actor?.fullName, (r) => r.targetName]) &&
      (!params.type || a.type === params.type));
    return wrap(page(rows, params));
  }
  if (path === `${base}/everybody`) {
    return wrap({
      totals: { organizations: organizations.length, users: 32, students: 2573, exams: 111, domains: domains.length, subscriptions: { active: 3 } },
      organizationsByPlan: { free: 1, pro: 2, studio: 1 },
      organizationsByStatus: { active: 2, suspended: 1, trialing: 1 },
      recentOrganizations: organizations,
    });
  }
  if (path === `${base}/system`) {
    return wrap({
      status: 'healthy',
      version: '2026.12.27',
      environment: 'production',
      uptimeSeconds: 86400 * 6 + 3600 * 4,
      database: { status: 'connected', collections: 42 },
      queues: { pending: 2, failed: 0 },
      checks: [
        { name: 'API', status: 'healthy', latencyMs: 42 },
        { name: 'Database', status: 'healthy', latencyMs: 8 },
        { name: 'Payments webhook', status: 'healthy', latencyMs: 120 },
        { name: 'Email', status: 'degraded', latencyMs: 940 },
      ],
      jobs: [
        { name: 'retention-sweep', status: 'scheduled', lastRunAt: ago(20) },
        { name: 'subscription-renewals', status: 'scheduled', lastRunAt: ago(3) },
      ],
      storage: { usedMb: 1840, limitMb: 10240 },
    });
  }
  return undefined;
}

export const COMMAND_PREFIXES = ['/api/admin/command'];
