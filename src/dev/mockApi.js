// DEV ONLY: an axios adapter that answers API calls from `mockData.js`, so screens render without a backend.
// Installed by `api/client.js` only when `VITE_DEV_BYPASS_AUTH=true` in `npm run dev`.
import { liveRoute } from './mockLive.js';
import { examRoute, summaryFor } from './mockExam.js';
import { studyRoute, STUDY_PREFIXES } from './mockStudy.js';
import { feedbackRoute, FEEDBACK_PREFIXES } from './mockFeedback.js';
import { adminRoute, ADMIN_PREFIXES } from './mockAdmin.js';
import { adminConsoleRoute, ADMIN_CONSOLE_PREFIXES } from './mockAdminConsole.js';
import { commandRoute, COMMAND_PREFIXES } from './mockCommand.js';
import { workspaceRoute, WORKSPACE_PREFIXES } from './mockWorkspace.js';
import { mockBooks, mockNotes, mockReading, mockSessions, mockStats, mockSubjects, mockUser } from './mockData.js';

const pinned = new Set(mockUser.pinnedSubjects);

// Billing sample state: free until a mock checkout is "paid" by visiting /billing/complete.
const pass = { paid: false, expiresAt: null, plan: 'pass_30d' };
const PLANS = [
  { key: 'pass_30d', name: 'Plus', description: '30 days of ad-free study, Live CBT, early AI access, and custom CBT creation.', priceMinor: 50000, currency: 'NGN', durationDays: 30, available: true, comingSoon: false, removesAds: true, entitlements: { adFree: true, liveCbtHost: true, library: true, aiEarlyAccess: true, customCbt: true } },
  { key: 'pass_90d', name: 'Pro', description: 'Advanced power tools and expanded resources for serious exam preparation.', priceMinor: 150000, currency: 'NGN', durationDays: 90, available: false, comingSoon: true, removesAds: true, entitlements: { adFree: true, liveCbtHost: true, library: true, aiEarlyAccess: true, customCbt: true } },
];
const entitlement = () => ({ status: pass.paid ? 'active' : 'free', adFree: pass.paid, library: pass.paid, liveCbtHost: pass.paid, aiEarlyAccess: pass.paid, customCbt: pass.paid, expiresAt: pass.expiresAt, planKey: pass.paid ? 'pass_30d' : null });
const ADS_CONFIG = { version: 1, providers: { testflow: { enabled: true }, google_adsense: { enabled: true, publisherId: 'ca-pub-0000000000000000', adUnits: { content_feed: '1111111111', post_activity: '2222222222' } } }, placements: [], issues: [] };


/* Library: bookmarks and reading progress are mutated in place, so the mock behaves like the API. */
const bookmarked = new Set(mockBooks.filter((b) => b.bookmarked).map((b) => b.id));

const bookById = (id) => mockBooks.find((b) => b.id === id);
const withBookmark = (b) => (b ? { ...b, bookmarked: bookmarked.has(b.id) } : b);

/** Sample reader content. The real pages come from the books API. */
const pageBlocks = (b, page) => [
  { type: 'heading', text: `${b.code} · Page ${page}` },
  {
    type: 'paragraph',
    text: 'Sample text from the development mock. Published book content arrives from the library pages endpoint.',
  },
  {
    type: 'paragraph',
    text: `${b.title} is ${b.pages} pages long and this is page ${page}. Use the arrows below to move through it; where you stop is saved.`,
  },
];


/* Public course shelf, derived from the sample books/notes/subjects so the
   public page renders in design work with the same shapes as the real API. */
const publicCourse = (slug) => {
  const code = slug.replace('-', '').toUpperCase();
  const subject = mockSubjects.find((s) => s.code === code);
  const books = mockBooks.filter((b) => b.code === code);
  if (!subject && !books.length) return null;
  const materials = books.map((b) => ({
    id: b.id,
    title: b.title,
    type: b.bookType,
    pages: b.pages,
    sizeBytes: b.sizeKb * 1024,
    topics: b.topics,
    updatedAt: b.updatedAt,
    access: 'free',
    shareUrl: b.bookType === 'slides' ? `${window.location.origin}/s/book/${b.id}` : null,
  }));
  // Sample slides plus one locked item, so every access state shows in design work.
  if (code === 'MTH101') {
    materials.unshift({
      id: 'bk_mth101_slides', title: 'Limits and Continuity: Lecture Slides', type: 'slides',
      pages: 42, sizeBytes: 1_850_000, topics: ['Limits', 'Continuity'],
      updatedAt: new Date().toISOString(), access: 'free',
      shareUrl: `${window.location.origin}/s/book/bk_mth101_slides`,
    });
    materials.push({
      id: 'bk_mth101_workbook', title: 'MTH 101 Past Questions Workbook', type: 'textbook',
      pages: 96, sizeBytes: 2_400_000, topics: ['Past questions'], updatedAt: new Date().toISOString(),
      access: 'paid', shareUrl: null,
    });
  }
  const notes = mockNotes.filter((n) => n.subjectCode === code).map((n) => ({
    id: n.id, title: n.title, type: 'notes', pages: n.imageCount, sizeBytes: null,
    topics: [], updatedAt: n.createdAt, access: 'free',
    shareUrl: `${window.location.origin}/s/note/${n.id}`,
  }));
  const topics = [...new Set(books.flatMap((b) => b.topics))].map((name) => ({ name, count: 0 }));
  return {
    course: {
      code, displayCode: code.replace(/^(\D+)(\d.*)$/, '$1 $2'),
      title: subject?.title ?? books[0]?.title ?? '', level: subject?.level ?? books[0]?.level ?? null,
      semester: books[0]?.semester ?? null, department: null,
    },
    counts: {
      slides: materials.filter((m) => m.type === 'slides').length,
      textbooks: materials.filter((m) => m.type === 'textbook').length,
      notes: notes.length, questions: subject?.questionCount ?? 0, topics: topics.length,
    },
    materials, notes, topics,
    relatedCourses: mockSubjects.filter((s) => s.code !== code).slice(0, 3)
      .map((s) => ({ code: s.code, slug: s.code.toLowerCase().replace(/^(\D+)(\d.*)$/, '$1-$2'), title: s.title })),
    sampleQuestionId: null,
  };
};

const routes = [
  ['POST', /^\/api\/auth\/memberships$/, () => ({ user: { ...mockUser, memberships: [{ product: 'student' }, { product: 'everybody' }] } })],
  ['POST', /^\/api\/auth\/switch-product$/, () => ({ user: mockUser })],
  ['GET', /^\/api\/advertising\/config$/, () => ({ advertising: ADS_CONFIG })],
  ['GET', /^\/api\/advertising\/eligibility$/, () => ({ eligibility: { adFree: pass.paid, adsEnabled: !pass.paid, providers: { testflow: { eligible: !pass.paid }, google_adsense: { eligible: !pass.paid } } } })],
  ['GET', /^\/api\/billing\/ad-free\/products$/, () => ({ products: PLANS })],
  ['GET', /^\/api\/billing\/ad-free\/purchases$/, () => ({
    purchases: pass.paid
      ? [{ id: 'p_mock', reference: 'TFS-MOCK123', planKey: 'pass_30d', planName: 'Plus', amountKobo: 50000, currency: 'NGN', status: 'paid', paidAt: new Date().toISOString(), createdAt: new Date().toISOString() }]
      : []
  })],
  ['GET', /^\/api\/billing\/entitlement$/, () => ({ entitlement: entitlement() })],
  ['POST', /^\/api\/billing\/ad-free\/checkout$/, (_m, body) => {
    const plan = PLANS.find((p) => p.key === body.planKey) ?? PLANS[0];
    pass.plan = plan.key;
    return { purchase: { reference: 'TFS-MOCK123', planKey: plan.key, planName: plan.name, amountKobo: plan.priceMinor, currency: 'NGN', status: 'initialized', transferInstructions: { bankName: 'Wema Bank', accountName: 'TestFlow Ltd', accountNumber: '0123456789', amountKobo: plan.priceMinor, currency: 'NGN', transferReference: 'TFS-MOCK123', expiresAt: new Date(Date.now()+3600000).toISOString(), displayText: 'Transfer the exact amount.' } } };
  }],
  ['GET', /^\/api\/billing\/ad-free\/checkout-status$/, (_m, _b, cfg) => {
    const query = cfg?.params ?? {};
    const plan = PLANS.find((p) => p.key === pass.plan) ?? PLANS[0];
    return { purchase: { reference: query.reference ?? 'TFS-MOCK123', planKey: plan.key, planName: plan.name, amountKobo: plan.priceMinor, currency: 'NGN', status: 'initialized', transfer: { bankName: 'Wema Bank', accountName: 'TestFlow Ltd', accountNumber: '0123456789', amountKobo: plan.priceMinor, currency: 'NGN', reference: query.reference ?? 'TFS-MOCK123', expiresAt: new Date(Date.now()+3600000).toISOString(), instructions: 'Transfer the exact amount.' } } };
  }],
  ['GET', /^\/api\/billing\/ad-free\/status$/, (_m, _b, cfg) => {
    const query = cfg?.params ?? {};
    const plan = PLANS.find((p) => p.key === pass.plan) ?? PLANS[0];
    pass.paid = true;
    pass.expiresAt = new Date(Date.now() + plan.durationDays * 86400000).toISOString();
    return { entitlement: entitlement(), purchase: { reference: query.reference ?? 'TFS-MOCK123', planName: plan.name, amountKobo: plan.priceMinor, currency: 'NGN', status: 'paid' } };
  }],
  ['POST', /^\/api\/billing\/ad-free\/cancel$/, (_m, body, cfg) => ({ purchase: { reference: (cfg?.params?.reference ?? body?.reference ?? 'TFS-MOCK123'), status: 'cancelled' } })],
  ['GET', /^\/api\/exam-sessions\/stats$/, () => ({ stats: mockStats })],
  // Scores in the list come from the same marked paper the result page renders (`mockExam.js`),
  // so a history row can never disagree with the report behind it.
  [
    'GET',
    /^\/api\/exam-sessions$/,
    () => ({
      sessions: mockSessions.map((s) => (s.status === 'submitted' ? { ...s, ...summaryFor(s) } : s)),
    }),
  ],
  [
    'GET',
    /^\/api\/subjects\/([^/]+)\/leaderboard$/,
    (m) => ({
      leaderboard: [
        ['tunde_b', 'Tunde Bello', 96], ['chioma', 'Chioma Eze', 92], ['feranmi', 'Feranmi Oresajo', 88], ['kemi_a', 'Kemi Ade', 84],
        ['dayo', 'Dayo Alli', 79], ['amaka', 'Amaka Obi', 75], ['sade', 'Sade Ola', 71], ['ibk', 'Ibrahim K', 66], ['ngozi', 'Ngozi N', 61], ['segun', 'Segun A', 58],
      ].map(([username, fullName, score], i) => ({ username, fullName, score: Math.max(40, score - (m[1].charCodeAt(1) % 5) * (i % 3)), totalQuestions: 50, timeTakenSeconds: 420 + i * 37, date: new Date().toISOString() })),
    }),
  ],
  ['GET', /^\/api\/subjects$/, () => ({ subjects: mockSubjects })],
  ['GET', /^\/api\/public\/config$/, () => ({ isLibraryOpen: true, isPostUtmeActive: true })],
  ['GET', /^\/api\/public\/library\/courses\/([a-z0-9-]+)$/, (m) => publicCourse(m[1]) ?? { error: 'not_found' }],
  ['POST', /^\/api\/public\/library\/courses\/([a-z0-9-]+)\/request-material$/, () => ({ ok: true })],
  [
    'POST',
    /^\/api\/subjects\/([^/]+)\/pin$/,
    (m) => {
      if (pinned.has(m[1])) pinned.delete(m[1]);
      else pinned.add(m[1]);
      return { pinnedSubjects: [...pinned] };
    },
  ],
  ['GET', /^\/api\/auth\/me$/, () => ({ user: { ...mockUser, pinnedSubjects: [...pinned] } })],
  ['PATCH', /^\/api\/auth\/profile$/, (_m, body) => ({ user: { ...mockUser, ...body } })],
  ['POST', /^\/api\/auth\/change-password$/, () => ({ ok: true })],

  /* Library. List is paged and searchable server-side; the client never pulls the whole shelf. */
  [
    'GET',
    /^\/api\/library\/books$/,
    (_m, _body, config) => {
      const { q = '', page = 1, limit = 12, filter = 'all', bookType, level, subject } = config.params ?? {};
      const needle = String(q).trim().toLowerCase();
      const rows = mockBooks.filter((b) => {
        if (filter === 'bookmarks' && !bookmarked.has(b.id)) return false;
        if (bookType && b.bookType !== bookType) return false;
        if (level != null && Number(b.level) !== Number(level)) return false;
        if (subject && b.code !== String(subject).toUpperCase()) return false;
        if (!needle) return true;
        return [b.code, b.title, b.subtitle, b.author, ...b.topics].join(' ').toLowerCase().includes(needle);
      });
      const total = rows.length;
      const pageCount = Math.max(1, Math.ceil(total / limit));
      const start = (Math.max(1, page) - 1) * limit;
      return { books: rows.slice(start, start + limit).map(withBookmark), page: Math.max(1, page), pageCount, total };
    },
  ],
  ['GET', /^\/api\/library\/notes$/, (_m, _body, config) => {
    const { q = '', page = 1, limit = 12, subject, level } = config.params ?? {};
    const needle = String(q).trim().toLowerCase();
    const rows = mockNotes.filter((n) => {
      if (subject && n.subjectCode !== String(subject).toUpperCase()) return false;
      if (level != null && Number(n.level) !== Number(level)) return false;
      if (!needle) return true;
      return [n.title, n.description, n.subjectCode].join(' ').toLowerCase().includes(needle);
    });
    const total = rows.length;
    const pageCount = Math.max(1, Math.ceil(total / limit));
    const current = Math.min(Math.max(1, page), pageCount);
    const start = (current - 1) * limit;
    return { notes: rows.slice(start, start + limit), page: current, pageCount, total };
  }],
  ['GET', /^\/api\/library\/notes\/([^/]+)$/, (m) => {
    const n = mockNotes.find((x) => x.id === m[1]);
    if (!n) return { error: 'not_found' };
    // A placeholder page so the reader renders something real in design work.
    const pageSvg = (i) =>
      `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#f6f4ec"/><rect x="12" y="12" width="376" height="276" rx="10" fill="#fffdf6" stroke="#d8d3c2"/><text x="200" y="150" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#1b4332">${n.title}</text><text x="200" y="185" text-anchor="middle" font-family="Georgia,serif" font-size="14" fill="#8a8a7a">page ${i + 1} of ${n.imageCount}</text></svg>`,
      )}`;
    return { ...n, imageUrls: Array.from({ length: n.imageCount }, (_v, i) => pageSvg(i)) };
  }],
  ['GET', /^\/api\/library\/reading$/, () => ({
    reading: [...mockReading]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .map((r) => ({ ...r, book: withBookmark(bookById(r.bookId)) })),
  })],
  ['GET', /^\/api\/library\/books\/([^/]+)\/pages$/, (m, _body, config) => {
    const b = bookById(m[1]);
    if (!b) return { error: 'not_found' };
    const page = Math.min(Math.max(1, Number(config.params?.page) || 1), b.pages);
    return { bookId: b.id, page, totalPages: b.pages, blocks: pageBlocks(b, page) };
  }],
  ['GET', /^\/api\/library\/books\/([^/]+)$/, (m) => ({ book: withBookmark(bookById(m[1])) })],
  ['GET', /^\/api\/library\/books\/([^/]+)\/download$/, (m) => {
    const b = bookById(m[1]);
    // Dev stands in for the signed URL the real endpoint returns with a small text file,
    // so the download button does something real without shipping a PDF.
    const note = `TestFlow sample file for ${b.code} .${b.title}.\nThe published PDF comes from GET /api/library/books/:id/download.\n`;
    return {
      fileName: `${b.code}-sample.txt`,
      sizeBytes: b.sizeKb * 1024,
      url: `data:text/plain;charset=utf-8,${encodeURIComponent(note)}`,
    };
  }],
  ['POST', /^\/api\/library\/books\/([^/]+)\/bookmark$/, (m) => {
    if (bookmarked.has(m[1])) bookmarked.delete(m[1]);
    else bookmarked.add(m[1]);
    return { id: m[1], bookmarked: bookmarked.has(m[1]) };
  }],
  ['PUT', /^\/api\/library\/books\/([^/]+)\/progress$/, (m, body) => {
    const b = bookById(m[1]);
    const pages = b?.pages ?? 1;
    const page = Math.min(Math.max(1, Number(body?.page) || 1), pages);
    const percent = Math.round((page / pages) * 100);
    const updatedAt = new Date().toISOString();
    const entry = mockReading.find((r) => r.bookId === m[1]);
    if (entry) Object.assign(entry, { page, percent, updatedAt });
    else mockReading.unshift({ bookId: m[1], page, percent, updatedAt });
    return { progress: { bookId: m[1], page, percent, updatedAt } };
  }],
];

/**
 * Everything too big for the table above lives in its own module and owns a path prefix.
 * First match wins; a delegate that returns `undefined` has not claimed the request, which
 * then falls through to `routes` and finally to the MOCK_MISSING error.
 */
const DELEGATES = [
  { owns: (path) => path.startsWith('/api/live-cbt'), route: liveRoute },
  { owns: (path) => path.startsWith('/api/exam-sessions'), route: examRoute },
  { owns: (path) => STUDY_PREFIXES.some((prefix) => path.startsWith(prefix)), route: studyRoute },
  { owns: (path) => FEEDBACK_PREFIXES.some((prefix) => path.startsWith(prefix)), route: feedbackRoute },
  { owns: (path) => COMMAND_PREFIXES.some((prefix) => path.startsWith(prefix)), route: commandRoute },
  { owns: (path) => ADMIN_PREFIXES.some((prefix) => path.startsWith(prefix)), route: adminRoute },
  { owns: (path) => ADMIN_CONSOLE_PREFIXES.some((prefix) => path.startsWith(prefix)), route: adminConsoleRoute },
  { owns: (path) => WORKSPACE_PREFIXES.some((prefix) => path.startsWith(prefix)), route: workspaceRoute },
];

export function mockAdapter(config) {
  const path = (config.url ?? '').replace(config.baseURL ?? '', '').split('?')[0];
  const method = (config.method ?? 'get').toUpperCase();
  const body = typeof config.data === 'string' && config.data ? JSON.parse(config.data) : (config.data ?? {});
  const hit = routes.find(([m, re]) => m === method && re.test(path));

  let delegated;
  let delegatedError;
  if (!hit) {
    const delegate = DELEGATES.find((entry) => entry.owns(path));
    if (delegate) {
      try {
        delegated = delegate.route(method, path, body, config);
      } catch (e) {
        delegatedError = e;
      }
    }
  }
  const handled = Boolean(delegatedError) || delegated !== undefined;

  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (handled) {
        if (delegatedError) {
          const error = new Error(delegatedError.message);
          error.config = config;
          error.response = { status: delegatedError.status ?? 400, data: { error: { code: 'MOCK', message: delegatedError.message } }, config };
          reject(error);
        } else {
          resolve({ data: delegated, status: 200, statusText: 'OK', headers: {}, config });
        }
        return;
      }
      if (!hit) {
        const error = new Error(`No sample data for ${method} ${path}. Add it in src/dev/mockApi.js.`);
        error.config = config;
        error.response = { status: 404, data: { error: { code: 'MOCK_MISSING', message: error.message } }, config };
        reject(error);
        return;
      }
      resolve({ data: hit[2](path.match(hit[1]), body, config), status: 200, statusText: 'OK', headers: {}, config });
    }, 250);
  });
}
