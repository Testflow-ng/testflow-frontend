import { afterEach, describe, expect, it, vi } from 'vitest';
import middleware, { courseSlugFromPath, isMainHost } from '../../../middleware.js';

const request = (url, { host = 'www.testflow.com.ng', ua = 'WhatsApp/2.0' } = {}) =>
  new Request(url, { headers: { host, 'user-agent': ua } });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('courseSlugFromPath', () => {
  it('matches public course pages only', () => {
    expect(courseSlugFromPath('/library/mth-101')).toBe('mth-101');
    expect(courseSlugFromPath('/library/MTH101')).toBe('mth101');
    expect(courseSlugFromPath('/library')).toBeNull();
    expect(courseSlugFromPath('/library/bk_mth101/read')).toBeNull();
    expect(courseSlugFromPath('/courses')).toBeNull();
  });

  it('recognises only the main host', () => {
    expect(isMainHost('testflow.com.ng')).toBe(true);
    expect(isMainHost('www.testflow.com.ng')).toBe(true);
    expect(isMainHost('grace.testflow.com.ng')).toBe(false);
    expect(isMainHost('api.testflow.com.ng')).toBe(false);
  });
});

describe('middleware crawler handling', () => {
  it('serves backend OG HTML to crawlers on main-host course pages', async () => {
    const fetchMock = vi.fn(async () => new Response('<html>og</html>', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const res = await middleware(request('https://www.testflow.com.ng/library/mth-101?ref=whatsapp'));
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.testflow.com.ng/api/public/library/courses/mth-101/og.html',
      expect.anything(),
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('og');
  });

  it('lets humans through to the app', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const res = await middleware(
      request('https://www.testflow.com.ng/library/mth-101', { ua: 'Mozilla/5.0 (Linux; Android 14)' }),
    );
    expect(res).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('falls through when the backend has no OG page for the course', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 404 })));
    const res = await middleware(request('https://www.testflow.com.ng/library/zzz-999'));
    expect(res).toBeUndefined();
  });

  it('keeps organisation-host previews working', async () => {
    const fetchMock = vi.fn(async () => new Response('<html>org</html>', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const res = await middleware(
      request('https://grace.testflow.com.ng/', { host: 'grace.testflow.com.ng' }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.testflow.com.ng/api/v1/public/site/page?host=grace.testflow.com.ng',
      expect.anything(),
    );
    expect(res.status).toBe(200);
  });

  it('does not answer the reader route with OG HTML', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const res = await middleware(request('https://www.testflow.com.ng/library/bk_mth101/read'));
    expect(res).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
