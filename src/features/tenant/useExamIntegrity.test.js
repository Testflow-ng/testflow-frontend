import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useExamIntegrity } from './useExamIntegrity.js';

const strictAttempt = (over = {}) => ({
  id: 'attempt-1',
  integrity: {
    strictMode: true, disableCopy: true, maxFocusLoss: 3,
    focusLossAction: 'auto_submit', singleAttempt: true, allowRetakes: false,
    ...over,
  },
});

const setOnline = (value) => Object.defineProperty(navigator, 'onLine', { value, configurable: true });
const setHidden = (value) => Object.defineProperty(document, 'hidden', { value, configurable: true });

beforeEach(() => {
  localStorage.clear();
  setOnline(true);
  setHidden(false);
  window.history.replaceState(null, '', '/');
});
afterEach(() => { vi.restoreAllMocks(); });

describe('useExamIntegrity', () => {
  it('does nothing for a non-strict attempt', async () => {
    const reportEvent = vi.fn();
    const { result } = renderHook(() => useExamIntegrity({ id: 'a1' }, { reportEvent }));
    await act(async () => {
      setHidden(true);
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('blur'));
    });
    expect(reportEvent).not.toHaveBeenCalled();
    expect(result.current.strict).toBe(false);
    expect(result.current.containerProps).toEqual({});
  });

  it('reports visibility loss once per burst and surfaces the server warning', async () => {
    const reportEvent = vi.fn().mockResolvedValue({ focusLossCount: 1, maxFocusLoss: 3, action: 'warning' });
    const { result } = renderHook(() => useExamIntegrity(strictAttempt(), { reportEvent }));
    await act(async () => {
      setHidden(true);
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new Event('blur')); // same burst: deduped
    });
    expect(reportEvent).toHaveBeenCalledTimes(1);
    expect(reportEvent).toHaveBeenCalledWith('attempt-1', { type: 'visibility_hidden', offline: false }, { keepalive: true });
    await waitFor(() => expect(result.current.focusLossCount).toBe(1));
    expect(result.current.remaining).toBe(2);
    expect(result.current.warning).toContain('3 more times');
  });

  it('blocks copy with a notice, unless the exam allows copying', () => {
    const onCopyBlocked = vi.fn();
    const { result } = renderHook(() => useExamIntegrity(strictAttempt(), { reportEvent: vi.fn(), onCopyBlocked }));
    expect(result.current.containerProps.className).toContain('select-none');
    const event = { preventDefault: vi.fn() };
    act(() => result.current.containerProps.onCopy(event));
    act(() => result.current.containerProps.onContextMenu(event));
    expect(event.preventDefault).toHaveBeenCalledTimes(2);
    expect(onCopyBlocked).toHaveBeenCalledTimes(1); // toast throttled
    expect(onCopyBlocked).toHaveBeenCalledWith('Copying is disabled during this exam');

    const allowed = renderHook(() => useExamIntegrity(strictAttempt({ disableCopy: false }), { reportEvent: vi.fn(), onCopyBlocked }));
    const e2 = { preventDefault: vi.fn() };
    act(() => allowed.result.current.containerProps.onCopy(e2));
    expect(e2.preventDefault).not.toHaveBeenCalled();
  });

  it('queues offline events without counting them, flushes with offline:true on reconnect', async () => {
    setOnline(false);
    const reportEvent = vi.fn().mockResolvedValue({ focusLossCount: 0, maxFocusLoss: 3, action: 'none' });
    const { result } = renderHook(() => useExamIntegrity(strictAttempt(), { reportEvent }));
    await act(async () => { window.dispatchEvent(new Event('blur')); });
    expect(reportEvent).not.toHaveBeenCalled();
    expect(result.current.offline).toBe(true);
    expect(result.current.queuedCount).toBe(1);
    expect(result.current.focusLossCount).toBe(0);

    setOnline(true);
    await act(async () => { window.dispatchEvent(new Event('online')); });
    await waitFor(() => expect(result.current.queuedCount).toBe(0));
    expect(reportEvent).toHaveBeenCalledWith('attempt-1', { type: 'window_blur', offline: true }, { keepalive: false });
    expect(result.current.offline).toBe(false);
  });

  it('queues on network failure instead of dropping the report', async () => {
    const reportEvent = vi.fn().mockRejectedValue({ status: 0, code: 'NETWORK_ERROR' });
    const { result } = renderHook(() => useExamIntegrity(strictAttempt(), { reportEvent }));
    await act(async () => { window.dispatchEvent(new Event('blur')); });
    await waitFor(() => expect(result.current.queuedCount).toBe(1));
    expect(JSON.parse(localStorage.getItem('tf-exam-integrity-queue:attempt-1'))[0].offline).toBe(true);
  });

  it('restores a persisted queue (pagehide/reload) and flushes it', async () => {
    localStorage.setItem('tf-exam-integrity-queue:attempt-1', JSON.stringify([
      { id: 'x', type: 'pagehide', at: 1, offline: true },
    ]));
    const reportEvent = vi.fn().mockResolvedValue({ focusLossCount: 1, maxFocusLoss: 3, action: 'warning' });
    const { result } = renderHook(() => useExamIntegrity(strictAttempt(), { reportEvent }));
    await waitFor(() => expect(reportEvent).toHaveBeenCalledWith(
      'attempt-1', { type: 'pagehide', offline: true }, { keepalive: true },
    ));
    await waitFor(() => expect(result.current.queuedCount).toBe(0));
  });

  it('calls onAutoSubmitted once with the result and stops reporting', async () => {
    const onAutoSubmitted = vi.fn();
    const reportEvent = vi.fn().mockResolvedValue({
      focusLossCount: 3, maxFocusLoss: 3, action: 'auto_submitted', result: { scorePercent: 40 },
    });
    renderHook(() => useExamIntegrity(strictAttempt(), { reportEvent, onAutoSubmitted }));
    await act(async () => { window.dispatchEvent(new Event('blur')); });
    await waitFor(() => expect(onAutoSubmitted).toHaveBeenCalledWith(
      { scorePercent: 40 }, expect.objectContaining({ action: 'auto_submitted' }),
    ));
    await act(async () => { window.dispatchEvent(new Event('blur')); });
    expect(reportEvent).toHaveBeenCalledTimes(1);
    expect(onAutoSubmitted).toHaveBeenCalledTimes(1);
  });

  it('reports back navigation and warns on beforeunload', async () => {
    const reportEvent = vi.fn().mockResolvedValue({ focusLossCount: 1, maxFocusLoss: 3, action: 'warning' });
    renderHook(() => useExamIntegrity(strictAttempt(), { reportEvent }));
    await act(async () => { window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(reportEvent).toHaveBeenCalledWith('attempt-1', { type: 'back_navigation', offline: false }, { keepalive: false });
    const unload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
  });

  it('seeds the recorded count for a resumed sitting', async () => {
    const attempt = strictAttempt({ focusLossCount: 2 });
    const { result } = renderHook(() => useExamIntegrity(attempt, { reportEvent: vi.fn() }));
    await waitFor(() => expect(result.current.focusLossCount).toBe(2));
    expect(result.current.remaining).toBe(1);
    expect(result.current.warning).toContain('2 more times');
  });

  it('stays silent while inactive (candidate submitting on purpose)', async () => {
    const reportEvent = vi.fn();
    renderHook(() => useExamIntegrity(strictAttempt(), { reportEvent, active: false }));
    await act(async () => {
      window.dispatchEvent(new Event('blur'));
      window.dispatchEvent(new Event('pagehide'));
    });
    expect(reportEvent).not.toHaveBeenCalled();
  });
});
