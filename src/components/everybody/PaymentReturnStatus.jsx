import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import Spinner from '../ui/Spinner.jsx';
import Button from '../ui/Button.jsx';
import KeyValueList from '../ui/KeyValueList.jsx';

const COPY = {
  verifying: { title: 'Confirming your payment', body: 'This usually takes a few seconds. Please keep this page open.' },
  paid: { title: 'Payment received', body: 'Your plan is active. Welcome aboard.' },
  pending: { title: 'Still confirming', body: 'The bank is taking a little longer. You will be emailed when it is done, and you can check again below.' },
  failed: { title: 'Payment did not go through', body: 'You were not charged. You can try again with the same or another card.' },
};

const ICONS = { paid: CheckCircle2, pending: Clock, failed: XCircle };
const TONES = {
  paid: 'border-success/30 bg-success/10 text-score-good',
  pending: 'border-warning/30 bg-warning/10 text-score-mid',
  failed: 'border-danger/30 bg-danger/10 text-score-low',
  verifying: 'border-border bg-surface-strong text-muted',
};

/** Callback screen after the payment provider. Server status only — never inferred from the URL. */
function PaymentReturnStatus({ state, details = [], continueTo = '/', onRetry, onCheckAgain }) {
  const c = COPY[state] ?? COPY.verifying;
  const Icon = ICONS[state] ?? Clock;
  return (
    <section aria-live="polite" className="mx-auto flex max-w-[28rem] flex-col items-center gap-3 py-12 text-center">
      {state === 'verifying' ? (
        <span className="flex size-14 items-center justify-center rounded-[14px] border border-border bg-surface-strong">
          <Spinner size="lg" className="text-primary" label="Confirming payment" />
        </span>
      ) : (
        <span className={`flex size-14 items-center justify-center rounded-[14px] border ${TONES[state] ?? TONES.verifying}`}>
          <Icon size={28} aria-hidden="true" />
        </span>
      )}
      <h1 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-foreground-strong">{c.title}</h1>
      <p className="text-[15px] leading-relaxed text-muted">{c.body}</p>
      {details.length > 0 && <KeyValueList className="mt-3 w-full text-left" items={details} />}
      <div className="mt-4 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
        {state === 'paid' && <Link to={continueTo} className="inline-flex h-12 items-center justify-center rounded-[10px] border border-primary bg-primary px-6 font-semibold text-primary-foreground shadow-[2px_2px_0_var(--brand-ink)] hover:bg-primary-hover">Go to your dashboard</Link>}
        {state === 'pending' && <Button onClick={onCheckAgain}>Check again</Button>}
        {state === 'failed' && <Button onClick={onRetry}>Try again</Button>}
        {(state === 'pending' || state === 'failed') && <Link to={continueTo} className="inline-flex h-12 items-center justify-center rounded-[10px] px-6 font-semibold text-muted hover:bg-surface-strong">Back to billing</Link>}
      </div>
    </section>
  );
}

export default PaymentReturnStatus;
