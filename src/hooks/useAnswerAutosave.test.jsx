import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { answerQueueKey, readAnswerQueue, useAnswerAutosave } from './useAnswerAutosave.js';

const setOnline = (value) => Object.defineProperty(navigator, 'onLine', { value, configurable: true });

beforeEach(() => {
  localStorage.clear();
  setOnline(true);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('useAnswerAutosave', () => {
  it('persists to localStorage first, then clears the queue once the server accepts', async () => {
    let resolveSend;
    const send = vi.fn(() => new Promise((resolve) => { resolveSend = resolve; }));
    const { result } = renderHook(() => useAnswerAutosave({ scope: 'student:s1', send }));

    act(() => result.current.enqueue('0', { questionIndex: 0, selectedOption: 2 }));
    expect(readAnswerQueue('student:s1')).toHaveLength(1);
    expect(result.current.pendingCount).toBe(1);
    expect(result.current.state).toBe('saving');

    await act(async () => { resolveSend({}); });
    await waitFor(() => expect(result.current.state).toBe('saved'));
    expect(result.current.pendingCount).toBe(0);
    expect(localStorage.getItem(answerQueueKey('student:s1'))).toBeNull();
  });

  it('keeps a failed answer queued, reports error, and retries successfully', async () => {
    const send = vi.fn()
      .mockRejectedValueOnce({ status: 0, code: 'NETWORK_ERROR', message: 'offline' })
      .mockResolvedValue({});
    const { result } = renderHook(() => useAnswerAutosave({ scope: 'student:s2', send }));

    act(() => result.current.enqueue('3', { questionIndex: 3, selectedOption: 1 }));
    await waitFor(() => expect(result.current.state).toBe('error'));
    expect(result.current.pendingCount).toBe(1);
    expect(readAnswerQueue('student:s2')[0].payload.selectedOption).toBe(1);

    let drained;
    await act(async () => { drained = await result.current.retry(); });
    expect(drained).toBe(true);
    expect(result.current.state).toBe('saved');
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('holds answers on device while offline and flushes when back online', async () => {
    setOnline(false);
    const send = vi.fn().mockResolvedValue({});
    const { result } = renderHook(() => useAnswerAutosave({ scope: 'tenant:a1', send }));

    act(() => result.current.enqueue('q1', { questionId: 'q1', selectedIndex: 0 }));
    expect(send).not.toHaveBeenCalled();
    expect(result.current.state).toBe('queued');
    expect(readAnswerQueue('tenant:a1')).toHaveLength(1);

    setOnline(true);
    await act(async () => { window.dispatchEvent(new Event('online')); });
    await waitFor(() => expect(result.current.state).toBe('saved'));
    expect(send).toHaveBeenCalledWith({ questionId: 'q1', selectedIndex: 0 });
  });

  it('restores a queue left by a previous mount (tab killed offline) and sends it', async () => {
    localStorage.setItem(
      answerQueueKey('student:s3'),
      JSON.stringify([{ key: '1', payload: { questionIndex: 1, selectedOption: 4 }, updatedAt: 1 }]),
    );
    const send = vi.fn().mockResolvedValue({});
    const { result } = renderHook(() => useAnswerAutosave({ scope: 'student:s3', send }));
    await waitFor(() => expect(result.current.state).toBe('saved'));
    expect(send).toHaveBeenCalledWith({ questionIndex: 1, selectedOption: 4 });
    expect(readAnswerQueue('student:s3')).toHaveLength(0);
  });

  it('dedupes by question: only the latest answer is queued', async () => {
    setOnline(false);
    const send = vi.fn().mockResolvedValue({});
    const { result } = renderHook(() => useAnswerAutosave({ scope: 'student:s4', send }));
    act(() => {
      result.current.enqueue('0', { questionIndex: 0, selectedOption: 1 });
      result.current.enqueue('0', { questionIndex: 0, selectedOption: 3 });
    });
    expect(result.current.pendingCount).toBe(1);
    expect(readAnswerQueue('student:s4')[0].payload.selectedOption).toBe(3);
  });

  it('drops terminal exam-ended errors and notifies instead of retrying forever', async () => {
    const onTerminalError = vi.fn();
    const send = vi.fn().mockRejectedValue({ status: 409, code: 'EXAM_ENDED', message: 'Time is up.' });
    const { result } = renderHook(() => useAnswerAutosave({ scope: 'tenant:a2', send, onTerminalError }));
    act(() => result.current.enqueue('q9', { questionId: 'q9', selectedIndex: 2 }));
    await waitFor(() => expect(onTerminalError).toHaveBeenCalled());
    expect(result.current.pendingCount).toBe(0);
    expect(readAnswerQueue('tenant:a2')).toHaveLength(0);
  });
});
