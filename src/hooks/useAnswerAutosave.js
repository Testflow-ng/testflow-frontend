import { useCallback, useEffect, useRef, useState } from 'react';
import { useOnlineStatus } from './useOnlineStatus.js';

/**
 * Durable per-answer autosave for exam pages.
 *
 * Every answer change is written to localStorage first, keyed by the sitting
 * (scope), then sent. A failed send stays in the queue: it is retried with
 * backoff, again the moment the browser comes back online, and on demand via
 * `retry()`. Nothing is reported as saved until the server has accepted it,
 * so the UI can tell the truth about save state on a flaky connection.
 *
 * Entries are deduped by key (one per question) and the latest payload wins,
 * so callers must enqueue the full answer state for that question, not a
 * partial patch.
 */

const TERMINAL_CODES = new Set(['EXAM_ENDED', 'ATTEMPT_CLOSED', 'SESSION_CLOSED']);
const RETRY_DELAYS_MS = [2000, 5000, 10000, 30000];

export const answerQueueKey = (scope) => `tf:answer-queue:${scope}`;

/** Queued entries for a sitting, oldest first. Safe to call before mount. */
export function readAnswerQueue(scope) {
  if (!scope || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(answerQueueKey(scope));
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry) => entry && typeof entry.key === 'string' && entry.payload && typeof entry.payload === 'object',
    );
  } catch {
    return [];
  }
}

export function clearAnswerQueue(scope) {
  if (!scope || typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(answerQueueKey(scope));
  } catch {
    // Storage can be unavailable (private mode quotas); the in-memory queue still works.
  }
}

export function useAnswerAutosave({ scope, send, onTerminalError }) {
  const online = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [state, setState] = useState('saved'); // saved | saving | queued | error
  const [lastError, setLastError] = useState(null);

  const queueRef = useRef(null); // Map<key, {key, payload, updatedAt}>
  const scopeRef = useRef(null);
  const flushingRef = useRef(null);
  const retryTimerRef = useRef(null);
  const failuresRef = useRef(0);
  const sendRef = useRef(send);
  const terminalRef = useRef(onTerminalError);
  const flushRef = useRef(null);
  useEffect(() => { sendRef.current = send; }, [send]);
  useEffect(() => { terminalRef.current = onTerminalError; }, [onTerminalError]);

  const persist = useCallback(() => {
    if (!scopeRef.current || typeof localStorage === 'undefined') return;
    try {
      const entries = [...queueRef.current.values()];
      if (entries.length) localStorage.setItem(answerQueueKey(scopeRef.current), JSON.stringify(entries));
      else localStorage.removeItem(answerQueueKey(scopeRef.current));
    } catch {
      // See clearAnswerQueue: in-memory queue remains the fallback.
    }
  }, []);

  const syncState = useCallback((nextState) => {
    const count = queueRef.current?.size ?? 0;
    setPendingCount(count);
    if (nextState) setState(nextState);
    else if (count === 0) setState('saved');
  }, []);

  const scheduleRetry = useCallback(() => {
    window.clearTimeout(retryTimerRef.current);
    const delay = RETRY_DELAYS_MS[Math.min(failuresRef.current, RETRY_DELAYS_MS.length - 1)];
    retryTimerRef.current = window.setTimeout(() => {
      // flush is stable via flushRef below; defined before first timer fires.
      flushRef.current?.();
    }, delay);
  }, []);

  const flush = useCallback(() => {
    if (flushingRef.current) return flushingRef.current;
    if (!queueRef.current || queueRef.current.size === 0) {
      syncState('saved');
      return Promise.resolve(true);
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setState('queued');
      syncState('queued');
      return Promise.resolve(false);
    }

    const run = (async () => {
      setState('saving');
      let failed = false;
      // Loop: answers changed while a batch was in flight are sent in the next pass.
      while (queueRef.current.size > 0 && !failed) {
        const batch = [...queueRef.current.values()];
        const results = await Promise.allSettled(batch.map((entry) => sendRef.current(entry.payload)));
        results.forEach((result, i) => {
          const entry = batch[i];
          const current = queueRef.current.get(entry.key);
          if (result.status === 'fulfilled') {
            // Only drop it if nobody answered that question again mid-flight.
            if (current && current.updatedAt === entry.updatedAt) queueRef.current.delete(entry.key);
            return;
          }
          const error = result.reason;
          if (TERMINAL_CODES.has(error?.code)) {
            if (current && current.updatedAt === entry.updatedAt) queueRef.current.delete(entry.key);
            terminalRef.current?.(error);
            return;
          }
          failed = true;
          setLastError(error ?? null);
        });
        persist();
        syncState();
      }

      if (queueRef.current.size === 0) {
        failuresRef.current = 0;
        setLastError(null);
        syncState('saved');
        return true;
      }
      failuresRef.current += 1;
      syncState('error');
      scheduleRetry();
      return false;
    })();

    flushingRef.current = run.finally(() => {
      flushingRef.current = null;
    });
    return flushingRef.current;
  }, [persist, scheduleRetry, syncState]);

  useEffect(() => { flushRef.current = flush; }, [flush]);

  // Load (or reload, when the sitting id arrives after mount) the stored queue.
  useEffect(() => {
    if (!scope || scopeRef.current === scope) return;
    scopeRef.current = scope;
    queueRef.current = new Map(readAnswerQueue(scope).map((entry) => [entry.key, entry]));
    failuresRef.current = 0;
    setLastError(null);
    syncState(queueRef.current.size ? 'queued' : 'saved');
    if (queueRef.current.size) flushRef.current();
  }, [scope, syncState]);

  useEffect(() => {
    if (online && queueRef.current?.size) flushRef.current();
  }, [online]);

  useEffect(() => () => window.clearTimeout(retryTimerRef.current), []);

  const enqueue = useCallback(
    (key, payload) => {
      if (!queueRef.current) queueRef.current = new Map();
      queueRef.current.set(String(key), { key: String(key), payload, updatedAt: Date.now() });
      persist();
      syncState(typeof navigator !== 'undefined' && !navigator.onLine ? 'queued' : 'saving');
      flushRef.current();
    },
    [persist, syncState],
  );

  const clear = useCallback(() => {
    queueRef.current = new Map();
    failuresRef.current = 0;
    setLastError(null);
    window.clearTimeout(retryTimerRef.current);
    if (scopeRef.current) clearAnswerQueue(scopeRef.current);
    syncState('saved');
  }, [syncState]);

  return {
    /** saved | saving | queued (offline, held on device) | error (send failed, will retry) */
    state: pendingCount === 0 ? 'saved' : state === 'saved' ? 'queued' : state,
    pendingCount,
    lastError,
    online,
    enqueue,
    /** Attempt to drain the queue now. Resolves true only when everything is saved. */
    flush,
    retry: flush,
    clear,
  };
}
