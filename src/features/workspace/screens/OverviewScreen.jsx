import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Check,
  ChevronRight,
  Circle,
  CreditCard,
  FileQuestion,
  ListChecks,
  Plus,
  Share2,
  Users,
  Wallet,
} from 'lucide-react';
import { Banner, Button, Card, ProgressBar, Reveal, Skeleton, StatusBadge } from '../../../components/ui/index.js';
import StatCard from '../../../components/data/StatCard.jsx';
import Screen, { PageHeader } from '../../../components/layout/Screen.jsx';
import { ICON } from '../../../components/ui/iconProps.js';
import { cn } from '../../../utils/cn.js';
import { formatMoney } from '../../../utils/money.js';
import { useOrg } from '../OrgContext.js';
import { useDomains, useEarnings, useExams, useSite, useStudents, useSubscription } from '../useWorkspace.js';

const HOW = [
  { icon: FileQuestion, title: 'Create an exam', text: 'Give it a name. Anytime, or a Live CBT on Studio.', to: '/workspace/exams' },
  { icon: Check, title: 'Add questions', text: 'Type them, import a file, or add pictures.', to: '/workspace/exams' },
  { icon: Share2, title: 'Make it live and share', text: 'Send the link. Free, or charge a fee.', to: '/workspace/exams' },
  { icon: Users, title: 'See the results', text: 'Scores for every student, in one place.', to: '/workspace/students' },
];

const PLAN_STATUS_LABEL = {
  active: 'Active',
  pending: 'Payment pending',
  past_due: 'Past due',
  expired: 'Expired',
  cancelled: 'Cancelled',
};

const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

const examTime = (exam) => {
  const value = new Date(exam.updatedAt ?? exam.createdAt ?? 0).getTime();
  return Number.isNaN(value) ? 0 : value;
};

function OverviewScreen() {
  const { org } = useOrg();
  const siteQuery = useSite();
  const examsQuery = useExams();
  const studentsQuery = useStudents({ limit: 1 });
  const earningsQuery = useEarnings();
  const domainsQuery = useDomains();
  const subscriptionQuery = useSubscription();

  const site = siteQuery.data;
  const exams = examsQuery.data ?? [];
  const students = studentsQuery.data;
  const earnings = earningsQuery.data;
  const domains = domainsQuery.data ?? [];
  const sub = subscriptionQuery.data;

  const published = exams.filter((exam) => exam.status === 'published').length;
  const drafts = exams.filter((exam) => exam.status === 'draft').length;
  const recentExams = [...exams].sort((a, b) => examTime(b) - examTime(a)).slice(0, 3);
  const loadingMetrics = examsQuery.isLoading || studentsQuery.isLoading || earningsQuery.isLoading;
  const failedParts = [
    examsQuery.error && 'exams',
    studentsQuery.error && 'students',
    earningsQuery.error && 'earnings',
    subscriptionQuery.error && 'plan',
  ].filter(Boolean);

  const steps = [
    { done: Boolean(site?.brand?.logoUrl), label: 'Add your name and logo', to: '/workspace/domains' },
    { done: exams.length > 0, label: 'Create your first exam', to: '/workspace/exams' },
    { done: (students?.total ?? 0) > 0, label: 'Invite your students', to: '/workspace/students' },
    { done: org.payout?.status === 'active', label: 'Add your payout account', to: '/workspace/payments' },
    { done: domains.some((d) => d.type === 'custom' && d.status === 'active') || domains.length > 0, label: 'Choose your web address', to: '/workspace/domains' },
  ];
  const doneCount = steps.filter((step) => step.done).length;
  const allDone = doneCount === steps.length;

  const retryFailed = () => {
    if (examsQuery.error) examsQuery.refetch();
    if (studentsQuery.error) studentsQuery.refetch();
    if (earningsQuery.error) earningsQuery.refetch();
    if (subscriptionQuery.error) subscriptionQuery.refetch();
  };

  return (
    <Screen width="full">
      <PageHeader
        title={`Welcome, ${org.name}`}
        subtitle="Your students, exams, earnings and plan at a glance."
        action={<Link to="/workspace/exams" className="w-full sm:w-auto"><Button size="lg" className="w-full sm:w-auto" leadingIcon={<Plus {...ICON} />}>Create an exam</Button></Link>}
      />

      <div className="mt-6 space-y-6 sm:mt-8 sm:space-y-8">
        {failedParts.length > 0 ? (
          <Banner
            variant="warning"
            title="Some workspace data could not be loaded."
            action={<Button size="sm" variant="outline" onClick={retryFailed}>Try again</Button>}
          >
            Could not load: {failedParts.join(', ')}. The rest of your workspace is still available.
          </Banner>
        ) : null}

        {loadingMetrics ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-32 rounded-[14px]" />)}
          </div>
        ) : (
          <Reveal>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <StatCard
                className="p-4 sm:p-5"
                label="Students"
                value={students?.total ?? 0}
                icon={Users}
                tone="primary"
                trendLabel="Joined your site"
              />
              <StatCard
                className="p-4 sm:p-5"
                label="Exams"
                value={exams.length}
                icon={ListChecks}
                tone="sage"
                trendLabel={`${published} published · ${drafts} draft`}
              />
              <StatCard
                className="p-4 sm:p-5"
                label="Live exams"
                value={published}
                icon={Share2}
                tone="accent"
                trendLabel="Visible to students"
              />
              <StatCard
                className="p-4 sm:p-5"
                label="Earnings · 30 days"
                value={formatMoney(earnings?.totals?.last30d ?? 0)}
                icon={Wallet}
                tone="accent"
              />
            </div>
          </Reveal>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <PlanSummary sub={sub} loading={subscriptionQuery.isLoading} error={subscriptionQuery.error} />

          <Card padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-bold text-foreground-strong">Recent exams</h2>
                <p className="text-sm text-muted">The latest exams in this workspace.</p>
              </div>
              <Link to="/workspace/exams" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                All exams <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
            {examsQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            ) : recentExams.length ? (
              <ul className="divide-y divide-border overflow-hidden rounded-[12px] border border-border">
                {recentExams.map((exam) => (
                  <li key={exam.id}>
                    <Link
                      to={`/workspace/exams/${exam.id}`}
                      className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-strong/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-lavender)] text-primary">
                        <FileQuestion size={17} strokeWidth={1.6} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-foreground-strong">{exam.title}</span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {exam.questionCount ?? 0} questions · {exam.durationMinutes} min · {exam.mode === 'live' ? 'Live CBT' : 'Anytime'}
                        </span>
                      </span>
                      <StatusBadge status={exam.status === 'published' ? 'published' : 'draft'} />
                      <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-[12px] border border-dashed border-border p-5 text-sm text-muted">
                No exams yet. Create your first exam, add questions, then share the link with your students.
              </div>
            )}
          </Card>
        </div>

        {!allDone && (
          <Reveal delay={0.04}>
            <Card padding="lg" className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-6">
              <div>
                <div className="flex items-baseline justify-between gap-3 lg:block">
                  <h2 className="font-heading text-lg font-bold text-foreground-strong">Get set up</h2>
                  <p className="text-sm text-muted lg:mt-1">{doneCount} of {steps.length} done</p>
                </div>
                <ProgressBar className="mt-3 lg:mt-4" value={doneCount} max={steps.length} tone="accent" />
              </div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {steps.map((step) => (
                  <li key={step.label}>
                    <Link to={step.to} className="flex min-h-12 items-center gap-3 rounded-[12px] border border-border p-3 text-sm hover:bg-surface-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full', step.done ? 'bg-success text-white' : 'border border-border-strong text-muted')}>{step.done ? <Check size={14} aria-hidden="true" /> : <Circle size={10} aria-hidden="true" />}</span>
                      <span className={step.done ? 'text-muted line-through' : 'font-medium text-foreground-strong'}>{step.label}</span>
                      {!step.done && <ArrowRight size={14} className="ml-auto shrink-0 text-muted" aria-hidden="true" />}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
        )}

        {!examsQuery.isLoading && exams.length === 0 && (
          <Reveal delay={0.08}>
            <section aria-labelledby="how">
              <h2 id="how" className="mb-3 font-heading text-base font-bold text-foreground-strong">How it works</h2>
              <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {HOW.map(({ icon: Icon, title, text, to }, index) => (
                  <li key={title}>
                    <Link to={to} className="tf-pressable flex h-full gap-3 rounded-[14px] border border-border bg-surface p-4 hover:bg-surface-strong/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-lavender)] text-primary"><Icon size={18} strokeWidth={1.5} aria-hidden="true" /></span>
                      <span>
                        <span className="block font-semibold text-foreground-strong">{index + 1}. {title}</span>
                        <span className="block text-sm text-muted">{text}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          </Reveal>
        )}
      </div>
    </Screen>
  );
}

function PlanSummary({ sub, loading, error }) {
  if (loading) return <Card padding="lg"><Skeleton className="h-48 w-full rounded-xl" /></Card>;
  if (error || !sub) {
    return (
      <Card padding="lg" className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--brand-lavender)] text-primary"><CreditCard size={18} strokeWidth={1.6} aria-hidden="true" /></span>
          <h2 className="font-heading text-lg font-bold text-foreground-strong">Your plan</h2>
        </div>
        <p className="text-sm text-muted">
          Could not load your subscription right now. Your plan is still enforced by the server.
        </p>
        <Link to="/workspace/billing"><Button variant="outline" size="sm">Open plan page</Button></Link>
      </Card>
    );
  }

  const planName = sub.planName ?? (sub.planKey === 'free' ? 'Free' : sub.planKey);
  const trial = Boolean(sub.trial?.active);
  const trialDays = sub.trial?.daysLeft;
  const statusKey = sub.status ?? 'active';
  const periodEnd = formatDate(sub.currentPeriodEnd);
  const trialEnd = formatDate(sub.trial?.endsAt);
  const restricted = ['expired', 'past_due', 'cancelled'].includes(statusKey);

  return (
    <Card padding="lg" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--brand-lavender)] text-primary">
            <CreditCard size={18} strokeWidth={1.6} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground-strong">Your plan</h2>
            <p className="text-sm text-muted">{planName}</p>
          </div>
        </div>
        {trial ? (
          <StatusBadge status="pending" label={trialDays != null ? `Free trial · ${trialDays}d left` : 'Free trial'} />
        ) : (
          <StatusBadge status={statusKey} label={PLAN_STATUS_LABEL[statusKey] ?? statusKey} />
        )}
      </div>

      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt className="text-muted">Price</dt>
          <dd className="mt-0.5 font-semibold text-foreground-strong">
            {sub.priceMinor ? <>{formatMoney(sub.priceMinor, sub.currency ?? 'NGN')}<span className="font-normal text-muted"> / {sub.interval ?? 'month'}</span></> : 'Free'}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Students see</dt>
          <dd className="mt-0.5 font-semibold text-foreground-strong">{sub.adsEnabled === false ? 'No ads' : 'Ads may show'}</dd>
        </div>
        <div>
          <dt className="text-muted">{trial ? 'Trial ends' : sub.planKey === 'free' ? 'Period' : 'Current period ends'}</dt>
          <dd className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-foreground-strong">
            <CalendarClock size={14} className="text-muted" aria-hidden="true" />
            {trial ? trialEnd ?? 'Not set' : sub.planKey === 'free' ? 'Never expires' : periodEnd ?? 'Not set'}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Scheduled change</dt>
          <dd className="mt-0.5 font-semibold text-foreground-strong">{sub.pendingPlanName ? `Switch to ${sub.pendingPlanName}` : 'None'}</dd>
        </div>
      </dl>

      {restricted ? (
        <p className="rounded-xl bg-warning/10 px-3 py-2 text-sm text-foreground-strong">
          This plan is {PLAN_STATUS_LABEL[statusKey]?.toLowerCase() ?? statusKey}. Renew from the plan page to unlock new exams for students.
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Link to="/workspace/billing">
          <Button variant={sub.planKey === 'free' || trial ? 'primary' : 'outline'} size="sm">
            {sub.planKey === 'free' || trial ? 'Choose a plan' : 'Manage plan'}
          </Button>
        </Link>
        <Link to="/workspace/domains">
          <Button variant="ghost" size="sm">Web address</Button>
        </Link>
      </div>
    </Card>
  );
}

export default OverviewScreen;
