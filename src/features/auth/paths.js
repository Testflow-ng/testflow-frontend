/**
 * Auth is live by default. Set VITE_AUTH_ENABLED=false only if you want to gate it behind a waitlist.
 */
export const AUTH_ENABLED = import.meta.env.VITE_AUTH_ENABLED !== 'false';

export const WAITLIST_PATH = '/register';
export const LOGIN_PATH = AUTH_ENABLED ? '/login' : WAITLIST_PATH;
export const REGISTER_PATH = AUTH_ENABLED ? '/register' : WAITLIST_PATH;
export const REGISTER_CTA_LABEL = AUTH_ENABLED ? 'Create account' : 'Join the waitlist';

/**
 * A safe in-app destination from a `?next=` parameter or router state.
 *
 * Share links land signed-out visitors on public pages; the practise call to
 * action carries `next` through sign-in and registration so they arrive back
 * on the course instead of a generic dashboard. Only same-app absolute paths
 * are accepted: protocol-relative (`//evil.example`), backslash and scheme
 * values fall back, so `next` can never become an open redirect.
 */
export function safeNextPath(value, fallback = '/dashboard') {
  if (typeof value !== 'string') return fallback;
  const next = value.trim();
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback;
  if (/\s/.test(next) || [...next].some((ch) => ch.charCodeAt(0) <= 31)) return fallback;
  // Auth pages themselves would loop; send those visitors to the fallback.
  if (/^\/(login|register|forgot-password|reset-password)(\?|#|$)/.test(next)) return fallback;
  return next;
}

/** `/login?next=%2Flibrary%2Fmth-101`, for links that must survive a reload. */
export function authPathWithNext(path, next) {
  const safe = safeNextPath(next, '');
  return safe ? `${path}?next=${encodeURIComponent(safe)}` : path;
}

/**
 * Where to send a student after sign-in/registration: an explicit `?next=`
 * wins, then the page RequireAuth remembered, then the product default.
 */
export function postAuthDestination(location, fallback) {
  const params = new URLSearchParams(location?.search ?? '');
  const fromQuery = params.get('next');
  if (fromQuery) return safeNextPath(fromQuery, fallback);
  const from = location?.state?.from;
  if (from?.pathname) {
    return safeNextPath(`${from.pathname}${from.search ?? ''}${from.hash ?? ''}`, fallback);
  }
  return fallback;
}

// TestFlow Ads has its own entry paths; the router decides what renders there.
export const ADS_AUTH_PATHS = {
  login: '/ads/signin',
  register: '/ads/register',
  dashboard: '/ads/dashboard',
};

export const EVERYBODY_AUTH_PATHS = {
  login: '/everybody/signin',
  register: '/everybody/register',
  dashboard: '/workspace',
};

export const AUTH_PRODUCTS = {
  student: {
    key: 'student',
    login: '/login',
    register: '/register',
    forgot: '/forgot-password',
    afterLogin: '/dashboard',
    afterRegister: '/dashboard',
    asideEyebrow: 'Made for university students',
    asideTitle: 'Small steps.',
    asideAccent: 'Real confidence.',
    asidePoints: ['Practise your courses in short CBT sessions', 'See what is clicking and what needs work', 'Free to join, ready on your phone'],
  },
  ads: {
    key: 'ads',
    login: ADS_AUTH_PATHS.login,
    register: ADS_AUTH_PATHS.register,
    forgot: '/forgot-password',
    afterLogin: ADS_AUTH_PATHS.dashboard,
    afterRegister: ADS_AUTH_PATHS.dashboard,
    asideEyebrow: 'TestFlow Ads',
    asideTitle: 'Reach students',
    asideAccent: 'while they study.',
    asidePoints: ['Pay per day, only for the days you run', 'Every ad is reviewed and labelled Sponsored', 'Impressions, clicks, CTR and WhatsApp clicks'],
  },
  everybody: {
    key: 'everybody',
    label: 'Testflow for Everyone',
    login: EVERYBODY_AUTH_PATHS.login,
    register: EVERYBODY_AUTH_PATHS.register,
    forgot: '/forgot-password',
    afterLogin: EVERYBODY_AUTH_PATHS.dashboard,
    afterRegister: EVERYBODY_AUTH_PATHS.login,
    asideEyebrow: 'Testflow for Everyone',
    asideTitle: 'Your platform,',
    asideAccent: 'your brand.',
    asidePoints: ['Your own site at yourname.testflow.com.ng', 'Create exams and invite your students', 'Pro with ads or Studio ad-free'],
  },
};
