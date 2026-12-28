import { beforeEach, describe, expect, it, vi } from 'vitest';

const headerOf = (config) => config.headers?.get?.('X-CSRF-Token') ?? config.headers?.['X-CSRF-Token'];

const loadClient = async (adapter) => {
  vi.resetModules();
  const { apiClient } = await import('./client.js');
  apiClient.defaults.adapter = adapter;
  return apiClient;
};

describe('apiClient CSRF token handling', () => {
  beforeEach(() => {
    document.cookie = 'tf_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie = 'tfo_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  });

  it('fetches the token from /auth/me when the cookie is not readable on this host', async () => {
    // Production shape: tf_csrf is set by api.testflow.com.ng; JS on
    // www.testflow.com.ng cannot read a host-only cookie from the API host.
    const seen = [];
    const apiClient = await loadClient(async (config) => {
      seen.push({ method: config.method, url: config.url, csrf: headerOf(config) });
      const data = config.url === '/api/auth/me' ? { user: { id: '1' }, csrfToken: 'token-from-me' } : { ok: true };
      return { data, status: 200, statusText: 'OK', headers: {}, config };
    });

    await apiClient.post('/api/admin/questions/bulk-publish', { ids: ['a'] });

    expect(seen).toEqual([
      { method: 'get', url: '/api/auth/me', csrf: undefined },
      { method: 'post', url: '/api/admin/questions/bulk-publish', csrf: 'token-from-me' },
    ]);
  });

  it('retries once with a fresh token after a CSRF_TOKEN rejection', async () => {
    document.cookie = 'tf_csrf=stale-token; path=/';
    const seen = [];
    let posts = 0;
    const apiClient = await loadClient(async (config) => {
      seen.push({ method: config.method, url: config.url, csrf: headerOf(config) });
      if (config.url === '/api/auth/me') {
        return { data: { user: { id: '1' }, csrfToken: 'fresh-token' }, status: 200, statusText: 'OK', headers: {}, config };
      }
      posts += 1;
      if (posts === 1) {
        const error = new Error('Missing or invalid CSRF token.');
        error.config = config;
        error.response = { status: 403, data: { error: { code: 'CSRF_TOKEN', message: 'Missing or invalid CSRF token.' } } };
        throw error;
      }
      return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config };
    });

    const res = await apiClient.post('/api/admin/questions/bulk-publish', { ids: ['a'] });

    expect(res.data).toEqual({ ok: true });
    expect(seen.at(-1)).toEqual({ method: 'post', url: '/api/admin/questions/bulk-publish', csrf: 'fresh-token' });
  });

  it('captures the token from a login response for later unsafe requests', async () => {
    const seen = [];
    const apiClient = await loadClient(async (config) => {
      seen.push({ method: config.method, url: config.url, csrf: headerOf(config) });
      const data = config.url === '/api/auth/login' ? { user: { id: '1' }, csrfToken: 'login-token' } : { ok: true };
      return { data, status: 200, statusText: 'OK', headers: {}, config };
    });

    await apiClient.post('/api/auth/login', { email: 'a@b.c', password: 'x' });
    await apiClient.post('/api/admin/questions/bulk-publish', { ids: ['a'] });

    expect(seen).toEqual([
      { method: 'post', url: '/api/auth/login', csrf: undefined },
      { method: 'post', url: '/api/admin/questions/bulk-publish', csrf: 'login-token' },
    ]);
  });
});
