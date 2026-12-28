import { CheckCircle2, CloudOff, Loader2, TriangleAlert } from 'lucide-react';

/**
 * Truthful autosave state for an exam paper. "Saved" only appears when the
 * server has accepted every answer; anything still queued on the device says
 * so, with a retry the student can tap.
 */
function SaveStatus({ autosave, className = '' }) {
  const { state, pendingCount, retry } = autosave;
  const base = `inline-flex items-center gap-1.5 text-xs font-semibold ${className}`;

  if (state === 'saved') {
    return (
      <span role="status" className={`${base} text-muted`}>
        <CheckCircle2 size={14} aria-hidden="true" /> Saved
      </span>
    );
  }
  if (state === 'saving') {
    return (
      <span role="status" className={`${base} text-muted`}>
        <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Saving…
      </span>
    );
  }
  if (state === 'queued') {
    return (
      <span role="status" className={`${base} text-score-mid`}>
        <CloudOff size={14} aria-hidden="true" />
        Offline. {pendingCount} answer{pendingCount === 1 ? '' : 's'} kept on this device, will send when you reconnect.
      </span>
    );
  }
  return (
    <span role="alert" className={`${base} text-danger`}>
      <TriangleAlert size={14} aria-hidden="true" />
      {pendingCount} answer{pendingCount === 1 ? '' : 's'} not saved yet.
      <button type="button" onClick={() => retry()} className="font-bold underline underline-offset-2">
        Retry now
      </button>
    </span>
  );
}

export default SaveStatus;
