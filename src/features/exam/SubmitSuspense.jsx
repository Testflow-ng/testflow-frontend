import Spinner from '../../components/ui/Spinner.jsx';

/** The wait between submitting and seeing the score. Server-authoritative, non-dismissible. */
function SubmitSuspense({ phase = 'marking' }) {
  const copy = {
    marking: 'Marking your paper',
    tallying: 'Adding up the score',
    ready: 'Here it comes',
  }[phase];

  return (
    <div role="status" aria-live="polite" className="fixed inset-0 z-[700] flex flex-col items-center justify-center gap-6 bg-background">
      <span className="flex size-16 items-center justify-center rounded-[14px] border border-border bg-[var(--brand-lavender)]">
        <Spinner size="lg" className="text-primary" />
      </span>
      <div className="text-center">
        <p className="font-heading text-[1.375rem] font-extrabold tracking-tight text-foreground-strong">{copy}</p>
        <p className="mt-1.5 text-[13px] text-muted">One moment.</p>
      </div>
    </div>
  );
}

export default SubmitSuspense;
