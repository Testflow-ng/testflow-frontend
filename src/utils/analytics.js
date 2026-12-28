/**
 * Product analytics client: batches allow-listed events to POST /api/events.
 * Ids only, no PII. Anonymous id persists per device so the funnel can join
 * guest page views to later activity; the server attaches the user id from
 * the session cookie, never from this payload.
 */
const ANON_KEY = 'tf_anon_id';
const SESSION_KEY = 'tf_session_id';
const MAX_QUEUE = 50;
const FLUSH_MS = 3000;

let queue = [];
let timer = null;
let lastPageView = null;

const randomId = () =>
  globalThis.crypto?.randomUUID?.().replace(/-/g, '') ??
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;

const storedId = (storage, key) => {
  try {
    let value = storage.getItem(key);
    if (!value) {
      value = randomId();
      storage.setItem(key, value);
    }
    return value;
  } catch {
    return randomId();
  }
};

export const anonymousId = () =>
  typeof window === 'undefined' ? 'server' : storedId(window.localStorage, ANON_KEY);

export const sessionId = () =>
  typeof window === 'undefined' ? 'server' : storedId(window.sessionStorage, SESSION_KEY);

const apiBase = () => {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');
  const isLocal = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (!isLocal && typeof window !== 'undefined' && (!raw || raw.includes('localhost'))) {
    return 'https://api.testflow.com.ng';
  }
  return raw || (import.meta.env.PROD ? 'https://api.testflow.com.ng' : 'http://localhost:5001');
};

const readCookie = (name) => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
};

export const flushEvents = () => {
  if (!queue.length || typeof window === 'undefined') return;
  const events = queue.splice(0, queue.length);
  const csrf = readCookie('tf_csrf') || readCookie('tfo_csrf');
  fetch(`${apiBase()}/api/events`, {
    method: 'POST',
    credentials: 'include',
    keepalive: true,
    headers: {
      'Content-Type': 'application/json',
      ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
    },
    body: JSON.stringify({ events }),
  }).catch(() => {
    // Analytics must never surface an error to the student.
  });
};

const scheduleFlush = () => {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    flushEvents();
  }, FLUSH_MS);
};

/** Queue one event. Properties must be small scalars with no PII. */
export const track = (name, properties = {}) => {
  if (typeof window === 'undefined') return;
  if (queue.length >= MAX_QUEUE) queue.shift();
  queue.push({
    name,
    anonymousId: anonymousId(),
    sessionId: sessionId(),
    path: window.location.pathname,
    properties,
  });
  if (queue.length >= 10) flushEvents();
  else scheduleFlush();
};

/** Page view, de-duplicated for the same path (StrictMode double effects). */
export const trackPageView = (path) => {
  const pathname = path || (typeof window !== 'undefined' ? window.location.pathname : '/');
  if (lastPageView === pathname) return;
  lastPageView = pathname;
  track('page_view', { surface: pathname.split('/')[1] || 'home' });
};

let errorTrackingInstalled = false;
let lastErrorAt = 0;

/**
 * Report uncaught errors and unhandled rejections as client_error events.
 * Throttled so an error loop cannot flood ingestion. Message is truncated
 * server-side too; no stack or user data is sent.
 */
export const installErrorTracking = () => {
  if (errorTrackingInstalled || typeof window === 'undefined') return;
  errorTrackingInstalled = true;
  const report = (errorName, message) => {
    const now = Date.now();
    if (now - lastErrorAt < 5000) return;
    lastErrorAt = now;
    track('client_error', {
      errorName: String(errorName || 'Error').slice(0, 60),
      message: String(message || 'Client error').slice(0, 200),
    });
    flushEvents();
  };
  window.addEventListener('error', (event) => {
    report(event.error?.name, event.error?.message || event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    report(reason?.name || 'UnhandledRejection', reason?.message || String(reason));
  });
  window.addEventListener('pagehide', flushEvents);
};
