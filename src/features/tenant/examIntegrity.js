// Pure logic for strict-mode exam integrity, kept apart from the hook so it
// can be unit-tested without a DOM. The server is the authority: it counts
// focus losses and decides warnings / auto-submit. Nothing here counts a
// violation locally, it only decides what to report and what to show.

/** Focus-loss event types the backend accepts. */
export const INTEGRITY_EVENT_TYPES = ['visibility_hidden', 'window_blur', 'pagehide', 'back_navigation'];

/** Bursts (blur + visibilitychange fire together) collapse into one report. */
export const DEDUPE_WINDOW_MS = 2000;

export const COPY_BLOCKED_MESSAGE = 'Copying is disabled during this exam';
export const OFFLINE_MESSAGE = 'Connection lost. Your answers are saved on this device and will sync when you are back online. Leaving the exam window while offline is recorded and reported when you reconnect.';

/**
 * Normalise the `integrity` block from the exam/sitting view. Missing block
 * (older backend, non-strict exam) means no restrictions at all.
 */
export function normalizeIntegrity(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      strictMode: false,
      disableCopy: false,
      maxFocusLoss: null,
      focusLossAction: 'warn',
      singleAttempt: false,
      allowRetakes: true,
    };
  }
  const strictMode = raw.strictMode === true;
  const max = Number(raw.maxFocusLoss);
  return {
    strictMode,
    // Under strict mode copying is off unless the exam explicitly allows it.
    disableCopy: strictMode && raw.disableCopy !== false,
    maxFocusLoss: Number.isFinite(max) && max >= 0 ? Math.floor(max) : null,
    focusLossAction: raw.focusLossAction === 'auto_submit' ? 'auto_submit' : 'warn',
    singleAttempt: raw.singleAttempt === true,
    allowRetakes: raw.allowRetakes !== false,
  };
}

/** True when an event at `now` is part of the same burst as the last report. */
export function isDuplicateBurst(lastReportedAt, now, windowMs = DEDUPE_WINDOW_MS) {
  return lastReportedAt != null && now - lastReportedAt < windowMs;
}

export const initialIntegrityState = {
  focusLossCount: 0,
  maxFocusLoss: null,
  action: 'none', // none | warning | auto_submitted (last server verdict)
  queued: [], // events captured offline, not yet acknowledged by the server
  offline: false,
  copyBlockedAt: null,
};

/**
 * Reducer for hook state. Counts only ever move on a server response
 * (`server_verdict`); queued offline events never raise the count locally,
 * because the server may excuse them (offline grace).
 */
export function integrityReducer(state, event) {
  switch (event.type) {
    case 'server_verdict': {
      const r = event.response ?? {};
      const count = Number(r.focusLossCount);
      const max = Number(r.maxFocusLoss);
      return {
        ...state,
        focusLossCount: Number.isFinite(count) ? count : state.focusLossCount,
        maxFocusLoss: Number.isFinite(max) && max >= 0 ? max : state.maxFocusLoss,
        action: ['warning', 'auto_submitted'].includes(r.action) ? r.action : state.action,
      };
    }
    case 'queued':
      return { ...state, queued: [...state.queued, event.item] };
    case 'dequeued':
      return { ...state, queued: state.queued.filter((q) => q.id !== event.id) };
    case 'queue_restored':
      return { ...state, queued: event.items };
    case 'queue_cleared':
      return { ...state, queued: [] };
    case 'offline_changed':
      return { ...state, offline: event.offline };
    case 'copy_blocked':
      return { ...state, copyBlockedAt: event.at };
    default:
      return state;
  }
}

/** Warnings left before the limit, or null when the limit is unknown. */
export function remainingWarnings({ focusLossCount, maxFocusLoss }) {
  if (maxFocusLoss == null) return null;
  return Math.max(0, maxFocusLoss - focusLossCount);
}

/** Banner copy after the server records a focus loss. */
export function warningMessage({ focusLossCount, maxFocusLoss }, integrity) {
  const left = remainingWarnings({ focusLossCount, maxFocusLoss });
  const base = `You left the exam window. This has been recorded (${focusLossCount}${maxFocusLoss != null ? ` of ${maxFocusLoss}` : ''}).`;
  if (integrity.focusLossAction !== 'auto_submit' || left == null) {
    return `${base} Stay on this tab until you submit.`;
  }
  // maxFocusLoss losses are tolerated; the next one after that submits.
  const leavesUntilSubmit = left + 1;
  return `${base} Leaving ${leavesUntilSubmit} more ${leavesUntilSubmit === 1 ? 'time' : 'times'} will submit your exam automatically.`;
}

/** Rules shown to the candidate before a strict sitting begins. */
export function shouldShowStrictRules(attempt) {
  // Show the rules on any strict sitting that has not recorded a focus loss
  // yet, even when answers were saved before strict mode was switched on
  // (the server escalates a resumed paper; the candidate still needs the
  // rules before continuing under them).
  return normalizeIntegrity(attempt?.integrity).strictMode && !attempt?.focusLossCount;
}

export function strictExamRules(integrity) {
  const rules = ['Stay on this tab and keep this window focused until you submit. Switching tabs or apps is recorded.'];
  if (integrity.disableCopy) rules.push('Copying, right-clicking and dragging text or images are disabled.');
  if (integrity.maxFocusLoss != null) {
    rules.push(
      integrity.focusLossAction === 'auto_submit'
        ? `You may leave the exam window ${integrity.maxFocusLoss} ${integrity.maxFocusLoss === 1 ? 'time' : 'times'} with a warning. Leaving again submits your exam automatically with the answers saved so far.`
        : `Leaving the exam window is recorded and reported to the exam organiser (limit ${integrity.maxFocusLoss}).`,
    );
  }
  if (integrity.singleAttempt || !integrity.allowRetakes) {
    rules.push('You get one attempt. Once submitted, you cannot retake this exam.');
  }
  rules.push('Your name and attempt reference are watermarked on the exam screen.');
  rules.push('If your connection drops, keep answering. Your answers are saved and sync when you reconnect.');
  return rules;
}

/** Diagonal overlay text. A deterrent and a leak tracer, not screenshot-proof. */
export function watermarkText({ name, email, attemptId }) {
  return [name, email, attemptId ? `Attempt ${attemptId}` : null].filter(Boolean).join(' · ');
}

const queueKey = (attemptId) => `tf-exam-integrity-queue:${attemptId}`;

/** Persisted offline queue, so a pagehide/reload cannot drop a report. */
export function loadQueuedEvents(storage, attemptId) {
  try {
    const raw = storage?.getItem(queueKey(attemptId));
    const items = raw ? JSON.parse(raw) : [];
    return Array.isArray(items)
      ? items.filter((i) => INTEGRITY_EVENT_TYPES.includes(i?.type))
      : [];
  } catch {
    return [];
  }
}

export function saveQueuedEvents(storage, attemptId, items) {
  try {
    if (!storage) return;
    if (items.length) storage.setItem(queueKey(attemptId), JSON.stringify(items));
    else storage.removeItem(queueKey(attemptId));
  } catch {
    // Storage full/blocked: the in-memory queue still flushes this session.
  }
}
