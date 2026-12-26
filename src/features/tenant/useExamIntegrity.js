import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import { tenantApi } from './tenantApi.js';
import {
  COPY_BLOCKED_MESSAGE,
  initialIntegrityState,
  integrityReducer,
  isDuplicateBurst,
  loadQueuedEvents,
  normalizeIntegrity,
  remainingWarnings,
  saveQueuedEvents,
  warningMessage,
} from './examIntegrity.js';

const isNetworkError = (e) => !e?.status; // normalised client error: 0 = no response

/**
 * Strict-mode integrity for a tenant exam sitting.
 *
 * The server counts focus losses and decides the consequence; this hook only
 * reports events and surfaces its verdict. Honest limits: a web page cannot
 * block OS screenshots, a second device, or devtools. Copy blocking and the
 * watermark are deterrents, focus-loss reporting is the enforcement signal.
 *
 * @param attempt sitting view from startExam; may carry `integrity`
 * @param options.onAutoSubmitted called once with (result, response) when the
 *   server auto-submits; the page navigates to the result
 * @param options.onCopyBlocked called (throttled) when copy is blocked, for a toast
 * @param options.active false once the candidate is leaving on purpose
 *   (submit/auto-submit), so pagehide is not reported against them
 * @param options.reportEvent injectable for tests; defaults to tenantApi
 */
export function useExamIntegrity(attempt, { onAutoSubmitted, onCopyBlocked, active = true, reportEvent } = {}) {
  const attemptId = attempt?.id ?? null;
  const integrity = useMemo(() => normalizeIntegrity(attempt?.integrity), [attempt?.integrity]);
  const strict = Boolean(active && attemptId && integrity.strictMode);

  const [state, dispatch] = useReducer(integrityReducer, undefined, () => ({
    ...initialIntegrityState,
    offline: typeof navigator !== 'undefined' && !navigator.onLine,
    maxFocusLoss: integrity.maxFocusLoss,
    focusLossCount: Number(attempt?.integrity?.focusLossCount ?? attempt?.focusLossCount) || 0,
  }));

  const send = reportEvent ?? tenantApi.reportIntegrityEvent;
  const callbacks = useRef({ onAutoSubmitted, onCopyBlocked, send });
  useEffect(() => { callbacks.current = { onAutoSubmitted, onCopyBlocked, send }; });

  const lastReportAt = useRef(null);
  const lastCopyToastAt = useRef(0);
  const autoSubmitted = useRef(false);
  const flushing = useRef(false);
  const queueRef = useRef(state.queued);
  useEffect(() => { queueRef.current = state.queued; }, [state.queued]);
  const hydratedFor = useRef(null);
  const itemCounter = useRef(0);

  const clearQueue = useCallback(() => {
    dispatch({ type: 'queue_cleared' });
    if (attemptId) saveQueuedEvents(window.localStorage, attemptId, []);
  }, [attemptId]);

  // Send one event; returns true when the server acknowledged it.
  const deliver = useCallback(async (item) => {
    try {
      const keepalive = item.type === 'pagehide' || item.type === 'visibility_hidden';
      const response = await callbacks.current.send(attemptId, { type: item.type, offline: item.offline }, { keepalive });
      dispatch({ type: 'server_verdict', response });
      if (response?.action === 'auto_submitted' && !autoSubmitted.current) {
        autoSubmitted.current = true;
        clearQueue();
        callbacks.current.onAutoSubmitted?.(response.result ?? null, response);
      }
      return true;
    } catch (e) {
      // A server rejection (attempt already ended, etc.) will never succeed
      // on retry, so drop it. No response at all means connectivity: queue.
      return !isNetworkError(e);
    }
  }, [attemptId, clearQueue]);

  const flushQueue = useCallback(async () => {
    if (flushing.current || !attemptId || !navigator.onLine) return;
    flushing.current = true;
    try {
      for (const item of [...queueRef.current]) {
        if (autoSubmitted.current) break;
        if (!(await deliver(item))) break; // still offline: keep the rest queued
        dispatch({ type: 'dequeued', id: item.id });
      }
    } finally {
      flushing.current = false;
    }
  }, [attemptId, deliver]);

  const report = useCallback((type) => {
    if (!strict || autoSubmitted.current) return;
    const now = Date.now();
    if (isDuplicateBurst(lastReportAt.current, now)) return;
    lastReportAt.current = now;
    const item = { id: `${now}-${++itemCounter.current}`, type, at: now, offline: !navigator.onLine };
    if (item.offline) {
      // Offline grace: queue it, show the connection notice, count nothing
      // locally. It is reported with offline:true when connectivity returns
      // and the server decides whether it counts.
      dispatch({ type: 'queued', item });
      if (type === 'pagehide') {
        // The page is going away; React may not flush the persist effect.
        saveQueuedEvents(window.localStorage, attemptId, [...queueRef.current, item]);
      }
      return;
    }
    deliver(item).then((acknowledged) => {
      if (!acknowledged) dispatch({ type: 'queued', item: { ...item, offline: true } });
    });
  }, [strict, deliver, attemptId]);

  // Flush restored/queued events once online (covers hydration after mount).
  useEffect(() => {
    if (strict && state.queued.length && navigator.onLine) flushQueue();
  }, [strict, state.queued.length, flushQueue]);

  // Persist the queue so pagehide/reload cannot drop a report. Declared
  // before hydration so the empty initial queue never wipes stored events.
  useEffect(() => {
    if (attemptId && hydratedFor.current === attemptId) {
      saveQueuedEvents(window.localStorage, attemptId, state.queued);
    }
  }, [attemptId, state.queued]);

  useEffect(() => {
    if (!attemptId || hydratedFor.current === attemptId) return;
    hydratedFor.current = attemptId;
    const items = loadQueuedEvents(window.localStorage, attemptId);
    if (items.length) dispatch({ type: 'queue_restored', items });
    // Resumed sitting: seed the count the server already recorded.
    const recorded = Number(attempt?.integrity?.focusLossCount ?? attempt?.focusLossCount);
    if (recorded > 0) {
      dispatch({ type: 'server_verdict', response: { focusLossCount: recorded, maxFocusLoss: integrity.maxFocusLoss, action: 'warning' } });
    }
  }, [attemptId, attempt, integrity.maxFocusLoss]);

  // Connectivity: drives the offline notice and flushes the queue on return.
  useEffect(() => {
    if (!active || !attemptId) return undefined;
    const sync = () => {
      dispatch({ type: 'offline_changed', offline: !navigator.onLine });
      if (navigator.onLine && integrity.strictMode) flushQueue();
    };
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, [active, attemptId, integrity.strictMode, flushQueue]);

  // Focus-loss + navigation guards, strict sittings only.
  useEffect(() => {
    if (!strict) return undefined;
    const onVisibility = () => { if (document.hidden) report('visibility_hidden'); };
    const onBlur = () => report('window_blur');
    const onPageHide = () => report('pagehide');
    const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ''; };
    const onPopState = () => {
      report('back_navigation');
      // Stay in the exam: re-arm the guard entry the back press consumed.
      window.history.pushState({ tfExamGuard: attemptId }, '', window.location.href);
    };
    if (window.history.state?.tfExamGuard !== attemptId) {
      window.history.pushState({ tfExamGuard: attemptId }, '', window.location.href);
    }
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('popstate', onPopState);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('popstate', onPopState);
    };
  }, [strict, attemptId, report]);

  const blockCopy = useCallback((e) => {
    if (!strict || !integrity.disableCopy) return;
    e.preventDefault();
    const now = Date.now();
    dispatch({ type: 'copy_blocked', at: now });
    if (now - lastCopyToastAt.current > 2000) {
      lastCopyToastAt.current = now;
      callbacks.current.onCopyBlocked?.(COPY_BLOCKED_MESSAGE);
    }
  }, [strict, integrity.disableCopy]);

  const containerProps = strict
    ? {
        onContextMenu: blockCopy,
        onCopy: blockCopy,
        onCut: blockCopy,
        onDragStart: blockCopy,
        className: 'select-none',
        style: { userSelect: 'none', WebkitUserSelect: 'none' },
      }
    : {};

  const counts = {
    focusLossCount: state.focusLossCount,
    maxFocusLoss: state.maxFocusLoss ?? integrity.maxFocusLoss,
  };

  return {
    integrity,
    strict,
    containerProps,
    focusLossCount: counts.focusLossCount,
    maxFocusLoss: counts.maxFocusLoss,
    remaining: remainingWarnings(counts),
    warning: state.focusLossCount > 0 ? warningMessage(counts, integrity) : null,
    offline: state.offline,
    queuedCount: state.queued.length,
    copyBlockedAt: state.copyBlockedAt,
    clearQueue,
  };
}
