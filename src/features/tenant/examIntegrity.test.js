import { describe, expect, it } from 'vitest';
import {
  initialIntegrityState,
  integrityReducer,
  isDuplicateBurst,
  loadQueuedEvents,
  normalizeIntegrity,
  remainingWarnings,
  saveQueuedEvents,
  shouldShowStrictRules,
  strictExamRules,
  warningMessage,
  watermarkText,
} from './examIntegrity.js';

describe('normalizeIntegrity', () => {
  it('missing block means no restrictions', () => {
    expect(normalizeIntegrity(undefined)).toEqual({
      strictMode: false, disableCopy: false, maxFocusLoss: null,
      focusLossAction: 'warn', singleAttempt: false, allowRetakes: true,
    });
  });

  it('strict mode disables copy by default and keeps explicit settings', () => {
    const n = normalizeIntegrity({
      strictMode: true, maxFocusLoss: 3, focusLossAction: 'auto_submit',
      singleAttempt: true, allowRetakes: false,
    });
    expect(n).toEqual({
      strictMode: true, disableCopy: true, maxFocusLoss: 3,
      focusLossAction: 'auto_submit', singleAttempt: true, allowRetakes: false,
    });
  });

  it('respects disableCopy:false and rejects a bogus limit/action', () => {
    const n = normalizeIntegrity({ strictMode: true, disableCopy: false, maxFocusLoss: 0, focusLossAction: 'explode' });
    expect(n.disableCopy).toBe(false);
    expect(n.maxFocusLoss).toBe(0);
    expect(n.focusLossAction).toBe('warn');
  });

  it('copy is never blocked outside strict mode', () => {
    expect(normalizeIntegrity({ strictMode: false, disableCopy: true }).disableCopy).toBe(false);
  });
});

describe('dedupe', () => {
  it('collapses bursts inside 2s, allows later events', () => {
    expect(isDuplicateBurst(null, 1000)).toBe(false);
    expect(isDuplicateBurst(1000, 2500)).toBe(true);
    expect(isDuplicateBurst(1000, 3000)).toBe(false);
  });
});

describe('integrityReducer', () => {
  it('only a server verdict moves the count; queueing never does', () => {
    let s = integrityReducer(initialIntegrityState, { type: 'queued', item: { id: '1', type: 'window_blur', offline: true } });
    expect(s.focusLossCount).toBe(0);
    expect(s.queued).toHaveLength(1);
    s = integrityReducer(s, { type: 'server_verdict', response: { focusLossCount: 2, maxFocusLoss: 3, action: 'warning' } });
    expect(s.focusLossCount).toBe(2);
    expect(s.action).toBe('warning');
    s = integrityReducer(s, { type: 'dequeued', id: '1' });
    expect(s.queued).toHaveLength(0);
  });

  it('keeps prior counts when a verdict omits them', () => {
    const s = integrityReducer(
      { ...initialIntegrityState, focusLossCount: 1, maxFocusLoss: 3 },
      { type: 'server_verdict', response: { action: 'none' } },
    );
    expect(s.focusLossCount).toBe(1);
    expect(s.maxFocusLoss).toBe(3);
  });
});

describe('warning copy', () => {
  const auto = normalizeIntegrity({ strictMode: true, maxFocusLoss: 3, focusLossAction: 'auto_submit' });
  it('remaining warnings', () => {
    expect(remainingWarnings({ focusLossCount: 1, maxFocusLoss: 3 })).toBe(2);
    expect(remainingWarnings({ focusLossCount: 5, maxFocusLoss: 3 })).toBe(0);
    expect(remainingWarnings({ focusLossCount: 1, maxFocusLoss: null })).toBeNull();
  });
  it('auto-submit wording counts down', () => {
    expect(warningMessage({ focusLossCount: 1, maxFocusLoss: 3 }, auto)).toContain('3 more times');
    expect(warningMessage({ focusLossCount: 2, maxFocusLoss: 3 }, auto)).toContain('2 more times');
  });
  it('warn-only wording makes no auto-submit promise', () => {
    const warn = normalizeIntegrity({ strictMode: true, maxFocusLoss: 3, focusLossAction: 'warn' });
    expect(warningMessage({ focusLossCount: 1, maxFocusLoss: 3 }, warn)).not.toContain('submitted automatically');
  });
});

describe('rules and watermark', () => {
  it('rules reflect the configured consequences', () => {
    const rules = strictExamRules(normalizeIntegrity({
      strictMode: true, maxFocusLoss: 2, focusLossAction: 'auto_submit', singleAttempt: true,
    })).join(' ');
    expect(rules).toContain('Copying');
    expect(rules).toContain('Leaving again submits your exam automatically');
    expect(rules).toContain('one attempt');
    expect(rules).toContain('watermarked');
  });
  it('rules show on a resumed strict sitting with saved answers', () => {
    const strict = { integrity: { strictMode: true }, focusLossCount: 0, answers: [{ questionId: 'q1', selectedIndex: 0 }] };
    expect(shouldShowStrictRules(strict)).toBe(true);
    expect(shouldShowStrictRules({ ...strict, focusLossCount: 1 })).toBe(false);
    expect(shouldShowStrictRules({ integrity: { strictMode: false }, focusLossCount: 0 })).toBe(false);
    expect(shouldShowStrictRules(null)).toBe(false);
  });
  it('watermark joins what is known', () => {
    expect(watermarkText({ name: 'Ada Obi', email: 'ada@example.com', attemptId: 'a1' }))
      .toBe('Ada Obi · ada@example.com · Attempt a1');
    expect(watermarkText({ attemptId: 'a1' })).toBe('Attempt a1');
  });
});

describe('persisted queue', () => {
  it('round-trips and drops unknown event types', () => {
    const store = new Map();
    const storage = {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k),
    };
    saveQueuedEvents(storage, 'a1', [
      { id: '1', type: 'pagehide', offline: true },
      { id: '2', type: 'teleport', offline: true },
    ]);
    expect(loadQueuedEvents(storage, 'a1')).toEqual([{ id: '1', type: 'pagehide', offline: true }]);
    saveQueuedEvents(storage, 'a1', []);
    expect(loadQueuedEvents(storage, 'a1')).toEqual([]);
    expect(loadQueuedEvents(null, 'a1')).toEqual([]);
  });
});
