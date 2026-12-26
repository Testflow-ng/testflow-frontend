// Vercel Routing Middleware. Link-preview crawlers (WhatsApp, Facebook, X, ...) do not run the app,
// so they get small server HTML pages carrying the right name and preview image:
//   - an organisation's own address: that organisation's name and preview image
//   - a public course page on the main host (`/library/mth-101`): the backend
//     OG page for that course, with its slide and question counts
// Everyone else falls straight through to the app.
// (A vercel.json rewrite cannot do this: "/" is a real file, and files are served before rewrites.)
const BOTS = /(facebookexternalhit|Facebot|Twitterbot|WhatsApp|LinkedInBot|Slackbot|TelegramBot|Discordbot|Googlebot|bingbot|SkypeUriPreview|Pinterest|Embedly)/i;
const ROOT = 'testflow.com.ng';
const ORG_API = 'https://api.testflow.com.ng/api/v1/public/site/page';
const COURSE_OG_API = 'https://api.testflow.com.ng/api/public/library/courses';

export const config = { matcher: ['/', '/((?!assets/|api/|.*\\..*).*)'] };

/** Main marketing host only: apex or www, never an organisation subdomain. */
export function isMainHost(host) {
  return host === ROOT || host === `www.${ROOT}`;
}

/**
 * The course slug in `/library/:slug`, or null for anything else. The reader
 * (`/library/:id/read`) and the shelf itself (`/library`) are app routes and
 * must never be answered with OG HTML.
 */
export function courseSlugFromPath(pathname) {
  const match = /^\/library\/([a-z0-9]+(?:-[a-z0-9]+)?)\/?$/i.exec(pathname ?? '');
  return match ? match[1].toLowerCase() : null;
}

async function ogResponse(url) {
  try {
    const res = await fetch(url, { headers: { accept: 'text/html' } });
    if (!res.ok) return undefined; // fall through to the app (helpful 404, not a broken preview)
    return new Response(await res.text(), {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' },
    });
  } catch {
    return undefined;
  }
}

export default async function middleware(request) {
  const ua = request.headers.get('user-agent') || '';
  if (!BOTS.test(ua)) return undefined; // humans get the app
  const host = (request.headers.get('host') || '').toLowerCase().replace(/:\d+$/, '');
  const { pathname } = new URL(request.url);

  if (isMainHost(host)) {
    const slug = courseSlugFromPath(pathname);
    if (!slug) return undefined;
    return ogResponse(`${COURSE_OG_API}/${encodeURIComponent(slug)}/og.html`);
  }

  const isOrgHost = host.endsWith(`.${ROOT}`) && host !== `api.${ROOT}`;
  if (!isOrgHost) return undefined;
  return ogResponse(`${ORG_API}?host=${encodeURIComponent(host)}`);
}
