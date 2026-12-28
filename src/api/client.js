import { deviceFingerprint } from '../utils/deviceFingerprint.js';
import axios from 'axios';

// The API origin is configured at build time, with an automatic fallback to
// the production gateway (https://api.testflow.com.ng) when running on a live host.
const isBrowserLocal = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '');

const baseURL = (!isBrowserLocal && typeof window !== 'undefined' && (!rawApiUrl || rawApiUrl.includes('localhost')))
  ? 'https://api.testflow.com.ng'
  : (rawApiUrl || (import.meta.env.PROD ? 'https://api.testflow.com.ng' : 'http://localhost:5001'));


/**
 * Shared Axios instance for the TestFlow API.
 * - withCredentials so httpOnly auth cookies flow to the server.
 * - On a 401, transparently attempts a single token refresh (de-duplicated
 *   across concurrent requests) and retries the original request once.
 * - Rejects with a normalized error shape `{ status, code, message, data }`.
 */
const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// The identity service issues a readable `tf_csrf` cookie; unsafe requests must echo it in X-CSRF-Token.
// Local design work: answer API calls from sample data (src/dev/mockData.js) instead of a backend.
//
// The sampler is a dynamic import, so put it on the request itself before it is
// dispatched. Without this the app's opening queries race the import, resolve
// their adapter early, and go out to the real backend .which is usually not
// running during design work.
let mockReady;
if (import.meta.env.DEV && import.meta.env.VITE_DEV_BYPASS_AUTH === 'true') {
  mockReady = import('../dev/mockApi.js')
    .then(({ mockAdapter }) => {
      apiClient.defaults.adapter = mockAdapter;
      return mockAdapter;
    })
    .catch((error) => {
      console.error('Could not load the sample API; requests will go to the real backend.', error);
      return undefined;
    });
}

const readCookie = (name) => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
};

// The CSRF cookie is set by the API host (api.testflow.com.ng). Unless
// COOKIE_DOMAIN shares it across subdomains, JS on www/tenant hosts cannot
// read it, so echoing the cookie alone sends no token and every unsafe
// cookie-authenticated request fails CSRF enforcement. The auth endpoints
// also return the token in the body; keep it in memory (never persisted)
// and fall back to fetching it from the session's /me endpoint.
const csrfTokens = { platform: null, tenant: null };
const csrfFetches = { platform: null, tenant: null };

const headerValue = (headers, name) => headers?.get?.(name) ?? headers?.[name];
const setHeader = (config, name, value) => {
  if (typeof config.headers?.set === 'function') config.headers.set(name, value);
  else config.headers[name] = value;
};
const isTenantRequest = (config) =>
  Boolean(headerValue(config?.headers, 'X-Tenant-Host')) || (config?.url ?? '').includes('/api/v1/public/');
const csrfScope = (config) => (isTenantRequest(config) ? 'tenant' : 'platform');
const cookieToken = (scope) => readCookie(scope === 'tenant' ? 'tfo_csrf' : 'tf_csrf');

// Pre-session endpoints the backend exempts from the token check; fetching
// /me before them would only add a guaranteed 401.
const CSRF_EXEMPT = [
  '/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password',
  '/api/auth/verify-email', '/api/auth/resend-verification', '/api/auth/oauth/token',
  '/api/auth/refresh', '/api/ads/auth/login', '/api/ads/auth/register',
  '/api/v1/public/auth/login', '/api/v1/public/auth/register',
  '/api/v1/public/auth/google/complete', '/api/v1/public/auth/testflow/complete',
  '/api/v1/public/auth/refresh',
];
const isCsrfExempt = (url = '') => CSRF_EXEMPT.some((path) => url.split('?')[0].endsWith(path));

const captureCsrfToken = (response) => {
  const token = response?.data?.csrfToken;
  if (typeof token === 'string' && token) csrfTokens[csrfScope(response.config)] = token;
  return token;
};

/** Current in-memory/cookie token for a scope, for non-axios callers (analytics). */
export const currentCsrfToken = (scope = 'platform') => csrfTokens[scope] ?? cookieToken(scope);

const fetchCsrfToken = (config) => {
  const scope = csrfScope(config);
  if (!csrfFetches[scope]) {
    const tenantHost = headerValue(config?.headers, 'X-Tenant-Host');
    const request = scope === 'tenant'
      ? apiClient.get('/api/v1/public/auth/me', tenantHost ? { headers: { 'X-Tenant-Host': tenantHost } } : undefined)
      : apiClient.get('/api/auth/me');
    csrfFetches[scope] = request
      .then((res) => captureCsrfToken(res) ?? csrfTokens[scope])
      .catch(() => null)
      .finally(() => { csrfFetches[scope] = null; });
  }
  return csrfFetches[scope];
};

apiClient.interceptors.request.use(async (config) => {
  if (mockReady) {
    const adapter = await mockReady;
    if (adapter) config.adapter = adapter;
  }
  if (['post', 'put', 'patch', 'delete'].includes((config.method ?? 'get').toLowerCase())) {
    if (!headerValue(config.headers, 'X-CSRF-Token')) {
      const scope = csrfScope(config);
      let token = csrfTokens[scope] ?? cookieToken(scope);
      if (!token && !isCsrfExempt(config.url)) token = await fetchCsrfToken(config);
      if (token) setHeader(config, 'X-CSRF-Token', token);
    }
  }
  if ((config.method ?? 'get').toLowerCase() === 'post' && /\/organizations\/?$/.test(config.url ?? '')) {
    const fp = await deviceFingerprint();
    if (fp) config.headers['X-Device-Fp'] = fp;
  }
  return config;
});

const normalizeError = (error) => ({
  status: error.response?.status ?? 0,
  code: error.response?.data?.error?.code ?? 'NETWORK_ERROR',
  message:
    error.response?.data?.error?.message ??
    error.message ??
    'Something went wrong. Please try again.',
  data: error.response?.data ?? null,
});

// Endpoints that must never trigger the refresh-and-retry loop.
const isAuthFlowUrl = (url = '') =>
  url.includes('/public/auth/refresh') ||
  url.includes('/public/auth/login') ||
  url.includes('/public/auth/register') ||
  url.includes('/public/auth/google/complete') ||
  url.includes('/public/auth/testflow/complete') ||
  url.includes('/api/auth/refresh') ||
  url.includes('/api/auth/login') ||
  url.includes('/api/auth/register') ||
  url.includes('/api/auth/forgot-password') ||
  url.includes('/api/auth/reset-password');

let refreshPromise = null;

const clearCsrfHeader = (config) => {
  if (typeof config.headers?.delete === 'function') config.headers.delete('X-CSRF-Token');
  else if (config.headers) delete config.headers['X-CSRF-Token'];
};

apiClient.interceptors.response.use(
  (response) => {
    captureCsrfToken(response);
    return response;
  },
  async (error) => {
    const original = error.config;
    const status = error.response?.status;

    // A CSRF rejection means the handler never ran, so one retry is safe:
    // fetch the session's current token (the cookie may be unreadable on
    // this host, cleared, or rotated by a refresh in another tab) and resend.
    if (status === 403 && error.response?.data?.error?.code === 'CSRF_TOKEN' && original && !original._csrfRetry) {
      original._csrfRetry = true;
      csrfTokens[csrfScope(original)] = null;
      const token = await fetchCsrfToken(original);
      if (token) {
        setHeader(original, 'X-CSRF-Token', token);
        return apiClient(original);
      }
    }

    if (status === 401 && original && !original._retry && !isAuthFlowUrl(original.url)) {
      original._retry = true;
      try {
        // Single-flight: create the refresh once and clear it only when it
        // settles (inside its own finally), so late-joining requests dedupe
        // onto the same in-flight refresh instead of starting a new one.
        // An organisation site renews its own session, never Testflow's.
        const tenantHost = original.headers?.['X-Tenant-Host'] ?? original.headers?.get?.('X-Tenant-Host');
        if (tenantHost) {
          const csrf = readCookie('tfo_csrf');
          await apiClient.post('/api/v1/public/auth/refresh', {}, { headers: { 'X-Tenant-Host': tenantHost, ...(csrf ? { 'X-CSRF-Token': csrf } : {}) } });
          clearCsrfHeader(original); // refresh rotated the token
          return apiClient(original);
        }
        if (!refreshPromise) {
          refreshPromise = apiClient.post('/api/auth/refresh').finally(() => {
            refreshPromise = null;
          });
        }
        await refreshPromise;
        clearCsrfHeader(original); // refresh rotated the token
        return apiClient(original);
      } catch {
        // Refresh failed (expired session or backend down) .fall through to
        // the normalized rejection below so the caller can redirect to login.
      }
    }

    return Promise.reject(normalizeError(error));
  },
);

export { apiClient as api, apiClient };
export default apiClient;
