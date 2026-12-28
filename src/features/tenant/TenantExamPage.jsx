import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CreditCard, Lock } from 'lucide-react';
import { Banner, Button, Card, Field, Input, ProgressBar, Spinner, useToast } from '../../components/ui/index.js';
import OptionRow from '../../components/exam/OptionRow.jsx';
import QuestionCard from '../../components/exam/QuestionCard.jsx';
import { formatMoney } from '../../utils/money.js';
import TenantShell from './TenantShell.jsx';
import { useTenant } from './TenantContext.js';
import { tenantApi } from './tenantApi.js';
import { OFFLINE_MESSAGE, shouldShowStrictRules } from './examIntegrity.js';
import { useExamIntegrity } from './useExamIntegrity.js';
import { ExamWatermark, StrictExamRules } from './ExamIntegrity.jsx';
import SaveStatus from '../../components/exam/SaveStatus.jsx';
import { readAnswerQueue, useAnswerAutosave } from '../../hooks/useAnswerAutosave.js';

const LETTERS = 'ABCDEF';
const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** Start (or resume) an exam, pay for it first when it is priced, sit it, and go to the result. */
function TenantExamPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { hostname, user } = useTenant();
  const toast = useToast();
  const [phase, setPhase] = useState('starting'); // starting | pay | code | rules | sitting | error
  const [info, setInfo] = useState(null); // payment details or an error message
  const [code, setCode] = useState('');
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false); // submitting on purpose: integrity guards off
  const [dismissedWarningFor, setDismissedWarningFor] = useState(0);
  const submitted = useRef(false);
  const fetchedAt = useRef(0);

  const start = useCallback(async (accessCode) => {
    try {
      const a = await tenantApi.startExam(id, accessCode ? { accessCode } : {});
      fetchedAt.current = Date.now();
      setAttempt(a);
      const merged = Object.fromEntries((a.answers ?? []).map((row) => [row.questionId, row.selectedIndex]));
      // Answers queued on this device are newer than the server copy.
      for (const entry of readAnswerQueue(`tenant:${hostname}:${a.id}`)) {
        if (entry.payload.questionId) merged[entry.payload.questionId] = entry.payload.selectedIndex;
      }
      setAnswers(merged);
      setLeft(a.remainingSeconds);
      // Strict exam: show the rules before any question, including a paper
      // resumed after strict mode was switched on. A sitting that already
      // recorded a focus loss goes straight back in.
      setPhase(shouldShowStrictRules(a) ? 'rules' : 'sitting');
    } catch (e) {
      const c = e.code;
      if (c === 'PAYMENT_REQUIRED') { setInfo(e.data?.error?.details ?? {}); setPhase('pay'); }
      else if (c === 'INVALID_ACCESS_CODE') { setInfo(code ? 'That code is not correct.' : null); setPhase('code'); }
      else if (c === 'ATTEMPTS_EXHAUSTED') { setInfo(e.message || 'You have already submitted this exam.'); setPhase('completed'); }
      else if (c === 'EXAM_NOT_STARTED') { setInfo(e.message || 'This exam has not started yet.'); setPhase('error'); }
      else if (c === 'EXAM_CLOSED') { setInfo(e.message || 'This exam is closed.'); setPhase('error'); }
      else { setInfo(e.message || 'Could not start this exam.'); setPhase('error'); }
    }
  }, [id, code, hostname]);

  // Starting is a request, so its state changes happen after the response, not inside this effect.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { start(); }, []);

  const onAutoSubmitted = useCallback(() => {
    if (!attempt) return;
    submitted.current = true;
    setLeaving(true);
    qc.invalidateQueries({ queryKey: ['tenant', hostname] });
    toast.warning('Exam submitted automatically', 'You left the exam window too many times, so your saved answers were submitted.');
    navigate(`/results/${attempt.id}`, { replace: true });
  }, [attempt, hostname, navigate, qc, toast]);

  const integrity = useExamIntegrity(attempt, {
    active: phase === 'sitting' && !leaving,
    onAutoSubmitted,
    onCopyBlocked: (message) => toast.warning(message),
  });

  const finishRef = useRef(null);
  const autosave = useAnswerAutosave({
    scope: attempt ? `tenant:${hostname}:${attempt.id}` : null,
    send: useCallback(
      (payload) => tenantApi.saveAnswer(attempt?.id, payload),
      [attempt?.id],
    ),
    onTerminalError: useCallback(() => {
      // Time up or already submitted server-side: go to the real result.
      finishRef.current?.();
    }, []),
  });

  const finish = useCallback(async () => {
    if (submitted.current || !attempt) return;
    submitted.current = true;
    setBusy(true);
    setLeaving(true);
    try {
      // Queued answers must land before scoring; if they cannot, stay here.
      const drained = await autosave.flush();
      if (!drained) {
        submitted.current = false;
        setBusy(false);
        setLeaving(false);
        setInfo('Some answers have not saved yet, so the exam was not submitted. Check your connection, then tap Submit exam again.');
        return;
      }
      await tenantApi.submit(attempt.id);
      autosave.clear();
      integrity.clearQueue();
      qc.invalidateQueries({ queryKey: ['tenant', hostname] });
      navigate(`/results/${attempt.id}`, { replace: true });
    } catch (e) {
      if (e.code === 'ATTEMPT_CLOSED' || e.code === 'EXAM_ENDED') {
        autosave.clear();
        integrity.clearQueue();
        qc.invalidateQueries({ queryKey: ['tenant', hostname] });
        navigate(`/results/${attempt.id}`, { replace: true });
        return;
      }
      // Stay on the paper with answers intact and let them retry.
      submitted.current = false;
      setBusy(false);
      setLeaving(false);
      setInfo(e.message || 'Could not submit. Your answers are still here. Try again.');
    }
  }, [attempt, hostname, navigate, qc, integrity, autosave]);

  // The server owns the clock; this only counts down what it said was left, and submits at zero.
  useEffect(() => { finishRef.current = finish; }, [finish]);
  useEffect(() => {
    if (phase !== 'sitting') return undefined;
    const t = setInterval(() => {
      setLeft((n) => {
        if (n <= 1) { clearInterval(t); setTimeout(() => finishRef.current(), 0); return 0; }
        return n - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  const choose = (qid, index) => {
    setAnswers((a) => ({ ...a, [qid]: index }));
    // Queued on device first, retried until the server accepts it.
    autosave.enqueue(String(qid), { questionId: qid, selectedIndex: index });
  };

  const pay = async () => {
    setBusy(true);
    try {
      const out = await tenantApi.checkout(id, `${id}-${Date.now()}`);
      if (out.alreadyPaid || out.access) { setBusy(false); setPhase('starting'); start(); return; }
      window.location.assign(out.authorizationUrl);
    } catch (e) {
      setInfo(e.message || 'Could not start the payment.');
      setBusy(false);
    }
  };

  if (phase === 'starting') return <TenantShell><div className="flex justify-center py-20"><Spinner size="xl" className="text-primary" /></div></TenantShell>;
  if (phase === 'completed') {
    return (
      <TenantShell back="/">
        <Card padding="lg" className="mx-auto max-w-[28rem] space-y-4 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success/10 text-score-good">
            <CheckCircle2 size={28} strokeWidth={2.2} aria-hidden="true" />
          </span>
          <h1 className="font-heading text-2xl font-extrabold text-foreground-strong">Exam Completed</h1>
          <p className="text-sm leading-relaxed text-muted">
            Your answers have been submitted and recorded. You have completed your session for this CBT exam.
          </p>
          <div className="pt-2 flex flex-col gap-2.5">
            <Button size="lg" className="w-full" onClick={() => navigate('/results')}>
              View My Results
            </Button>
            <Button variant="ghost" size="lg" className="w-full" onClick={() => navigate('/')}>
              Back to Exam Portal
            </Button>
          </div>
        </Card>
      </TenantShell>
    );
  }
  if (phase === 'error') return <TenantShell back="/"><Banner variant="danger">{info}</Banner></TenantShell>;

  if (phase === 'pay') {
    return (
      <TenantShell back="/">
        <Card padding="lg" className="mx-auto max-w-[28rem] space-y-4 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><CreditCard size={22} strokeWidth={1.5} aria-hidden="true" /></span>
          <h1 className="font-heading text-xl font-extrabold text-foreground-strong">Pay to start this exam</h1>
          <p className="text-sm text-muted">One payment gives you access. Your card details go to the payment provider, never to this site.</p>
          <p className="font-heading text-3xl font-extrabold text-foreground-strong">{formatMoney(info?.priceMinor ?? 0)}</p>
          <Button size="lg" className="w-full" loading={busy} onClick={pay}>Pay {formatMoney(info?.priceMinor ?? 0)}</Button>
        </Card>
      </TenantShell>
    );
  }

  if (phase === 'code') {
    return (
      <TenantShell back="/">
        <Card padding="lg" className="mx-auto max-w-[28rem] space-y-4">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Lock size={22} strokeWidth={1.5} aria-hidden="true" /></span>
          <h1 className="font-heading text-xl font-extrabold text-foreground-strong">Enter the access code</h1>
          {info && <Banner variant="danger">{info}</Banner>}
          <Field label="Access code"><Input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" /></Field>
          <Button size="lg" className="w-full" disabled={!code.trim()} onClick={() => { setPhase('starting'); start(code.trim()); }}>Start exam</Button>
        </Card>
      </TenantShell>
    );
  }

  if (phase === 'rules') {
    return (
      <TenantShell>
        <StrictExamRules integrity={integrity.integrity} examTitle={attempt.examTitle}>
          <p className="text-xs text-muted">Your exam timer has already started, so begin when you have read the rules.</p>
          <Button
            size="lg"
            className="w-full"
            onClick={() => {
              // The server clock ran while the rules were read; reflect that.
              setLeft(Math.max(0, attempt.remainingSeconds - Math.floor((Date.now() - fetchedAt.current) / 1000)));
              setPhase('sitting');
            }}
          >
            I understand, begin exam
          </Button>
        </StrictExamRules>
      </TenantShell>
    );
  }

  const q = attempt.questions[current];
  const answered = Object.keys(answers).length;
  return (
    <TenantShell>
      {integrity.strict && <ExamWatermark name={user?.fullName} email={user?.email} attemptId={attempt.id} />}
      <div {...integrity.containerProps}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="truncate font-heading text-lg font-extrabold text-foreground-strong">{attempt.examTitle}</h1>
        <span className={`rounded-full px-3 py-1 font-mono text-sm font-bold ${left < 60 ? 'bg-danger/10 text-danger' : 'bg-surface-strong text-foreground-strong'}`} role="timer" aria-label="Time left">{clock(left)}</span>
      </div>
      <div className="mb-2 flex justify-end"><SaveStatus autosave={autosave} /></div>
      <ProgressBar value={answered} max={attempt.totalQuestions} size="sm" tone="accent" className="mb-5" />
      {integrity.offline && <Banner variant="warning" className="mb-4">{OFFLINE_MESSAGE}</Banner>}
      {integrity.warning && dismissedWarningFor !== integrity.focusLossCount && (
        <Banner variant="warning" className="mb-4" onDismiss={() => setDismissedWarningFor(integrity.focusLossCount)}>
          {integrity.warning}
        </Banner>
      )}
      {info && <Banner variant="danger" className="mb-4">{info}</Banner>}
      <QuestionCard number={current + 1} total={attempt.totalQuestions} stem={q.stem}>
        {q.stemImageUrl && <img src={q.stemImageUrl} alt="Picture for this question" className="h-auto max-h-72 w-auto max-w-full rounded-xl object-contain" />}
        {q.options.map((o, j) => (
          <OptionRow key={j} name={`q${q.id}`} label={LETTERS[j]} image={q.optionImages?.[j]} state={answers[q.id] === j ? 'selected' : 'idle'} onSelect={() => choose(q.id, j)}>{o}</OptionRow>
        ))}
      </QuestionCard>
      <div className="mt-5 flex items-center justify-between gap-3">
        <Button variant="outline" disabled={current === 0} onClick={() => setCurrent((c) => c - 1)}>Previous</Button>
        {current < attempt.totalQuestions - 1
          ? <Button onClick={() => setCurrent((c) => c + 1)}>Next</Button>
          : <Button loading={busy} onClick={finish}>Submit exam</Button>}
      </div>
      <p className="mt-4 text-center text-xs text-muted">{answered} of {attempt.totalQuestions} answered</p>
      </div>
    </TenantShell>
  );
}

export default TenantExamPage;
