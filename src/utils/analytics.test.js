import { describe, it, expect, vi, beforeEach } from 'vitest';
import { track, trackPageView, flushEvents, anonymousId } from './analytics.js';

describe('analytics client', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    globalThis.fetch = vi.fn(() => Promise.resolve({ ok: true }));
  });

  it('batches events to /api/events with anonymous and session ids', () => {
    track('library_opened', { surface: 'library' });
    flushEvents();
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const [url, init] = globalThis.fetch.mock.calls[0];
    expect(url).toContain('/api/events');
    const body = JSON.parse(init.body);
    expect(body.events).toHaveLength(1);
    expect(body.events[0].name).toBe('library_opened');
    expect(body.events[0].anonymousId).toBeTruthy();
    expect(body.events[0].sessionId).toBeTruthy();
    expect(init.credentials).toBe('include');
  });

  it('keeps a stable anonymous id per device', () => {
    expect(anonymousId()).toBe(anonymousId());
  });

  it('de-duplicates consecutive page views for the same path', () => {
    trackPageView('/library');
    trackPageView('/library');
    flushEvents();
    const body = JSON.parse(globalThis.fetch.mock.calls.at(-1)[1].body);
    expect(body.events.filter((e) => e.name === 'page_view')).toHaveLength(1);
  });
});
