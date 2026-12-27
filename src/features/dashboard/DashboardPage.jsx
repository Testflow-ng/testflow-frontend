import AdSlot from '../advertising/AdSlot.jsx';
import GoAdFreeButton from '../billing/GoAdFreeButton.jsx';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Award, ChartLine, ChevronRight, Flame, GraduationCap, Sparkles } from 'lucide-react';
import { useAuth } from '../auth/useAuth.js';
import { useStats } from '../analytics/useStats.js';
import { useHistory } from '../exam/useHistory.js';
import { useSubjects } from '../subjects/useSubjects.js';
import Avatar from '../../components/ui/Avatar.jsx';
import Screen from '../../components/layout/Screen.jsx';
import { buttonClasses, sheetClasses, sheetRowClasses } from '../../components/ui/index.js';
import { cn } from '../../utils/cn.js';
import { subjectMeta } from '../subjects/subjectMeta.js';
import { deriveReadiness, deriveSubjectEdges } from './readiness.js';
import { scoreFill, scoreLabel, scoreTone } from '../../utils/score.js';

/*
  Editorial readiness ledger: one dominant, honest figure on a ruled panel,
  every other fact ranked beneath it in a compact column. No mascot, no
  decorative cards. Built to be opened several times a day.
*/

const WEEK_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const formatDay = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : null;

const todayLabel = () =>
  new Date()
    .toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
    .toUpperCase();

function DashboardPage() {
  const { user } = useAuth();
  const { data: stats } = useStats();
  const { data: sessions } = useHistory();
  const { data: subjects } = useSubjects();
  const inProgress = sessions?.filter((s) => s.status !== 'submitted') ?? [];
  const recent = sessions?.filter((s) => s.status === 'submitted').slice(0, 3) ?? [];

  const readiness = deriveReadiness(stats, sessions);
  const { weakest, strongest } = deriveSubjectEdges(stats);

  const firstName = user.fullName.split(' ')[0];
  const streakCount = user?.streakCount ?? 0;
  const streakDays = user?.streakDays ?? [];

  return (
    <Screen width="lg" className="flex flex-col lg:max-w-4xl">
      <header className="flex items-start justify-between gap-4 border-b border-border pb-5">
        <div className="min-w-0">
          <p className="tf-kicker text-muted">{todayLabel()} · Student ledger</p>
          <h1 className="mt-2 font-heading text-[2rem] font-extrabold leading-[1.02] tracking-tight text-foreground-strong sm:text-[2.35rem]">
            <span className="block">{readiness.hasData ? 'Where you stand,' : "Let's begin,"}</span>
            <span className="block break-words">{firstName}.</span>
          </h1>
        </div>
        <div className="mt-0.5 flex shrink-0 items-center gap-2.5">
          <GoAdFreeButton />
          <Link to="/profile" aria-label="Your profile" className="tf-pressable rounded-[10px] border border-border bg-surface p-0.5">
            <Avatar name={user.fullName} src={user.avatarUrl} size="sm" />
          </Link>
        </div>
      </header>

      {readiness.hasData ? (
        <ReadinessSheet
          readiness={readiness}
          weakest={weakest}
          strongest={strongest}
          streakCount={streakCount}
          streakDays={streakDays}
        />
      ) : (
        <FirstPaperSheet subjects={subjects} />
      )}

      <Link
        to="/courses"
        className={buttonClasses({
          size: 'lg',
          fullWidth: true,
          className: 'mt-4 sm:w-auto sm:self-start sm:px-7',
        })}
      >
        {readiness.hasData ? 'Start a paper' : 'Browse your courses'}
        <ArrowRight size={17} aria-hidden="true" />
      </Link>

      {inProgress.length > 0 && (
        <Section title="Unfinished">
          <div className={sheetClasses()}>
            {inProgress.map((item) => (
              <Link
                key={item.id}
                to={`/exam/${item.id}`}
                className={sheetRowClasses({ interactive: true, className: 'py-3' })}
              >
                <SubjectMark code={item.subjectCode} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold leading-snug text-foreground-strong">
                    {item.subjectCode}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-muted">
                    {item.answeredCount || 0}/{item.totalQuestions} answered
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-score-mid">Resume</span>
                <ChevronRight size={16} className="-mr-1 shrink-0 text-muted" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </Section>
      )}

      {recent.length > 0 && (
        <Section
          title="Recent papers"
          action={
            <Link to="/history" className="tf-pressable rounded-[6px] py-1 pl-2 text-[12px] font-semibold text-link">
              All papers
            </Link>
          }
        >
          <div className={sheetClasses()}>
            {recent.map((item) => (
              <Link
                key={item.id}
                to={`/exam/${item.id}/result`}
                className={sheetRowClasses({ interactive: true, className: 'py-3' })}
              >
                <SubjectMark code={item.subjectCode} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold leading-snug text-foreground-strong">
                    {item.subjectCode}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-muted">
                    {formatDay(item.submittedAt)} &middot; {item.correctCount}/{item.totalQuestions}
                  </span>
                </span>
                <span className={cn('shrink-0 font-heading text-[19px] font-extrabold tabular-nums', scoreTone(item.score))}>
                  {item.score}%
                </span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <AdSlot placement="dashboard" className="my-8" />

      <Section title="More">
        <div className={sheetClasses()}>
          <MoreRow to="/progress" label="Progress" note="Scores by subject" Icon={ChartLine} />
          <MoreRow to="/achievements" label="Achievements" note="Badges you've earned" Icon={Award} />
          <MoreRow to="/ai-study" label="AI study tools" note="Not ready yet" Icon={Sparkles} muted />
        </div>
      </Section>
    </Screen>
  );
}

function ReadinessSheet({ readiness, weakest, strongest, streakCount, streakDays }) {
  const { score, totalPapers, totalCorrect, totalAnswered, trend } = readiness;

  return (
    <div className="mt-6 overflow-hidden rounded-[16px] border border-[var(--brand-ink)] bg-surface shadow-[6px_6px_0_var(--brand-lavender)]">
      <div className="grid md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        <div className="border-b border-border p-5 sm:p-7 md:border-b-0 md:border-r">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="tf-kicker text-muted">Readiness</h2>
            {trend ? <Trend delta={trend.delta} /> : null}
          </div>

          <p className={cn('mt-4 font-heading text-[4.6rem] font-extrabold leading-[0.86] tracking-[-0.05em] tabular-nums sm:text-[5.4rem]', scoreTone(score))}>
            {score}
            <span className="text-[2rem] tracking-normal">%</span>
          </p>
          <p className={cn('mt-3 text-[13px] font-bold uppercase tracking-[0.08em]', scoreTone(score))}>{scoreLabel(score)}</p>
          <p className="mt-1 font-mono text-[11px] tabular-nums text-muted">
            {totalPapers} {totalPapers === 1 ? 'paper' : 'papers'}
            {totalCorrect !== null && totalAnswered ? (
              <> &middot; {totalCorrect}/{totalAnswered} correct</>
            ) : null}
          </p>
          <ScoreBar score={score} />
        </div>

        <div className="divide-y divide-border">
          {weakest ? <SubjectEdgeRow kind="Weakest" subject={weakest} hint="Practise next" actionable /> : null}
          {strongest ? <SubjectEdgeRow kind="Strongest" subject={strongest} /> : null}
          <StreakRow count={streakCount} days={streakDays} />
        </div>
      </div>
    </div>
  );
}

function ScoreBar({ score }) {
  return (
    <div
      className="mt-5 h-2 w-full overflow-hidden rounded-[3px] bg-surface-strong"
      role="img"
      aria-label={`${score} percent out of 100`}
    >
      <div
        className={cn('h-full rounded-[3px] transition-[width] duration-[var(--duration-lg)] ease-[var(--ease-out)] motion-reduce:transition-none', scoreFill(score))}
        style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
      />
    </div>
  );
}

function Trend({ delta }) {
  const up = delta > 0;
  return (
    <p
      className={cn(
        'flex shrink-0 items-center gap-1 rounded-[6px] px-2 py-1 font-mono text-[11px] font-semibold tabular-nums',
        up ? 'bg-success/10 text-score-good' : 'bg-danger/10 text-score-low',
      )}
    >
      <ArrowUpRight size={14} aria-hidden="true" className={cn('shrink-0', !up && 'rotate-90')} />
      {up ? '+' : ''}{delta} pts
      <span className="sr-only">{up ? 'improvement on' : 'decline from'} your earlier papers</span>
    </p>
  );
}

function SubjectEdgeRow({ kind, subject, hint, actionable }) {
  const papers = subject.attempts ?? subject.exams;
  const paperLabel = papers != null ? `${papers} ${papers === 1 ? 'paper' : 'papers'}` : 'Average score';
  const body = (
    <>
      <span className="w-[5.25rem] shrink-0 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted">
        {kind}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-foreground-strong">{subject.subjectCode}</span>
        <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-muted">
          {hint ?? paperLabel}
        </span>
      </span>
      <span className={cn('shrink-0 font-heading text-[18px] font-extrabold tabular-nums', scoreTone(subject.averageScore))}>
        {subject.averageScore}%
      </span>
      {actionable ? <ChevronRight size={16} className="-mr-1 shrink-0 text-muted" aria-hidden="true" /> : null}
    </>
  );

  if (!actionable) {
    return <div className={sheetRowClasses({ className: 'py-3.5' })}>{body}</div>;
  }

  return (
    <Link
      to="/courses"
      aria-label={`Practise ${subject.subjectCode}, your weakest subject at ${subject.averageScore} percent`}
      className={sheetRowClasses({ interactive: true, className: 'py-3.5' })}
    >
      {body}
    </Link>
  );
}

function StreakRow({ count, days }) {
  return (
    <div className={sheetRowClasses({ className: 'py-3.5' })}>
      <span className="w-[5.25rem] shrink-0 whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted">
        Streak
      </span>
      <span className="mr-auto flex items-center gap-1.5 whitespace-nowrap">
        <Flame size={15} aria-hidden="true" className={count > 0 ? 'shrink-0 text-score-mid' : 'shrink-0 text-muted'} />
        <span className={cn('text-[15px] font-semibold tabular-nums', count > 0 ? 'text-foreground-strong' : 'text-muted')}>
          {count === 0 ? 'None yet' : `${count} ${count === 1 ? 'day' : 'days'}`}
        </span>
      </span>
      <span className="hidden shrink-0 xs:flex" aria-hidden="true">
        {WEEK_DAYS.map((day, i) => (
          <span
            key={i}
            className={cn(
              'flex size-[19px] items-center justify-center rounded-[4px] text-[10px] font-bold',
              days.includes(i) ? 'bg-[var(--brand-lime)] text-[var(--brand-ink)]' : 'text-muted',
            )}
          >
            {day}
          </span>
        ))}
      </span>
    </div>
  );
}

function FirstPaperSheet({ subjects }) {
  const suggestion = subjects?.find((s) => (s.questionCount ?? 0) > 0);

  return (
    <div className="mt-6 overflow-hidden rounded-[16px] border border-[var(--brand-ink)] bg-surface shadow-[6px_6px_0_var(--brand-lavender)]">
      <div className="flex items-start gap-4 p-5 sm:p-7">
        <div className="min-w-0 flex-1">
          <h2 className="tf-kicker text-muted">Readiness</h2>
          <p className="mt-3 font-heading text-[3.8rem] font-extrabold leading-[0.9] tracking-[-0.04em] text-border-strong">
            &mdash;&mdash;
          </p>
          <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-muted">
            Sit one paper and your score lands here, with the subjects you should practise next.
          </p>
        </div>
        <span className="hidden size-14 shrink-0 items-center justify-center rounded-[12px] border border-border bg-[var(--brand-lavender)] text-primary xs:flex">
          <GraduationCap size={26} aria-hidden="true" />
        </span>
      </div>

      {suggestion ? (
        <Link to="/courses" className={sheetRowClasses({ interactive: true, className: 'border-t border-border py-4' })}>
          <SubjectMark code={suggestion.code} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold leading-snug text-foreground-strong">{suggestion.title}</span>
            <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-muted">
              {suggestion.code} &middot; {suggestion.questionCount} questions
            </span>
          </span>
          <span className="shrink-0 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-link">Start</span>
          <ChevronRight size={16} className="-mr-1 shrink-0 text-muted" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

function SubjectMark({ code }) {
  const { Icon, accent } = subjectMeta(code);
  return (
    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-[9px]', accent)} aria-hidden="true">
      <Icon size={16} />
    </span>
  );
}

function Section({ title, action, children }) {
  return (
    <section className="mt-8">
      <div className="mb-2.5 flex min-h-7 items-center justify-between gap-3 px-0.5">
        <h2 className="tf-kicker text-muted">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function MoreRow({ to, label, note, Icon, muted }) {
  return (
    <Link to={to} className={sheetRowClasses({ interactive: true, className: 'py-3' })}>
      {Icon ? (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-surface-strong text-muted">
          <Icon size={15} aria-hidden="true" />
        </span>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-[15px] font-medium', muted ? 'text-muted' : 'text-foreground-strong')}>{label}</span>
        <span className="mt-0.5 block text-[12px] text-muted">{note}</span>
      </span>
      <ChevronRight size={16} className="-mr-1 shrink-0 text-muted" aria-hidden="true" />
    </Link>
  );
}

export default DashboardPage;
