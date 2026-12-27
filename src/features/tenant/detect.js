// Is this page being served on an organisation's own address (grace.testflow.com.ng or their domain)?
// If so the whole app is that organisation's site, not Testflow.
const PLATFORM_HOSTS = new Set(['localhost', '127.0.0.1', 'testflow.com.ng', 'www.testflow.com.ng']);
const RESERVED = new Set(['www', 'api', 'ads', 'app', 'admin', 'docs', 'mail', 'staging']);
const KEY = 'tf_dev_tenant';

/*
  Hosts that are never an organisation's address:
  - `.vercel.app` previews,
  - `.e2b.app` sandbox/design previews (the proxy that serves `5173-<id>.e2b.app`),
  - `.localhost` (some browsers and tools rewrite IPv4 loopback to it).

  Without the preview hosts, opening the app from a preview URL was read as a tenant
  site: Providers mounted TenantApp and the preview showed a demo organisation's portal
  instead of Testflow. A preview can still ask for a tenant explicitly with `?tenant=grace`.
*/
const PLATFORM_SUFFIXES = ['.vercel.app', '.e2b.app', '.localhost'];

/** True when a hostname is the platform itself (or a preview of it), never an organisation. */
export function isPlatformHost(hostname = '') {
  const host = hostname.trim().toLowerCase();
  if (!host) return true;
  if (PLATFORM_HOSTS.has(host)) return true;
  return PLATFORM_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

/** Returns `{ hostname }` for a tenant site, or null on Testflow itself. In dev, `?tenant=grace` pretends to be grace.testflow.com.ng. */
export function detectTenant() {
  const { hostname, pathname, search } = window.location;

  // The dev server is Testflow unless it is told otherwise, so local work and previews
  // always open on the marketing site. A real *.testflow.com.ng subdomain still wins.
  const isDev = import.meta.env.DEV && !hostname.endsWith('.testflow.com.ng');

  if (isPlatformHost(hostname) || isDev) {
    // Locally Testflow and the organisation site share one address; the authorize page is Testflow's.
    if (pathname === '/oauth/authorize') return null;
    try {
      const q = new URLSearchParams(search).get('tenant');
      if (q === 'off') sessionStorage.removeItem(KEY);
      else if (q) sessionStorage.setItem(KEY, q);
      // A stored dev tenant survives navigation on localhost, but a preview host must never get
      // stuck showing an organisation: there it only counts when asked for on this load.
      const stored = isPlatformHost(hostname) && hostname !== 'localhost' && hostname !== '127.0.0.1'
        ? ''
        : sessionStorage.getItem(KEY);
      const dev = (stored || import.meta.env.VITE_DEV_TENANT || '').trim().replace(/\.+$/, '');
      return dev ? { hostname: dev.includes('.') ? dev : `${dev}.testflow.com.ng` } : null;
    } catch {
      return null;
    }
  }

  if (hostname.endsWith('.testflow.com.ng') && RESERVED.has(hostname.split('.')[0])) return null;
  return { hostname };
}
