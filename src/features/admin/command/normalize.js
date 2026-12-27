import { formatMoney } from '../../../utils/money.js';

/**
 * Defensive readers for the command-centre API.
 *
 * The backend contract is `/api/admin/command/*`, but payloads may arrive as
 * `{ data: ... }` or as the plain object, and list payloads may name their
 * rows `items`, `logs`, `organizations`, ... depending on the endpoint.
 * Everything a screen renders goes through these helpers so a shape drift
 * degrades to "-" / an empty state instead of taking the page down.
 */

/** `{ data: X }` -> X, plain X -> X. Unwraps at most twice (data.data). */
export function unwrap(payload) {
  let current = payload;
  for (let i = 0; i < 2; i += 1) {
    if (
      current &&
      typeof current === 'object' &&
      !Array.isArray(current) &&
      'data' in current &&
      current.data !== undefined &&
      // A row that merely has a `data` field (e.g. metadata) is not an envelope:
      // envelopes carry little else besides data/meta/pagination/message.
      Object.keys(current).every((k) => ['data', 'meta', 'pagination', 'message', 'success', 'ok'].includes(k))
    ) {
      const meta = current.meta ?? current.pagination;
      current = current.data;
      if (meta && current && typeof current === 'object' && !Array.isArray(current) && !current.pagination && !current.meta) {
        current = { ...current, pagination: meta };
      }
    } else break;
  }
  return current ?? null;
}

export const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

/** First defined value at any of the dotted paths. */
export function pick(obj, paths, fallback = undefined) {
  for (const path of paths) {
    let current = obj;
    for (const part of String(path).split('.')) {
      if (current == null || typeof current !== 'object') { current = undefined; break; }
      current = current[part];
    }
    if (current !== undefined && current !== null && current !== '') return current;
  }
  return fallback;
}

export const num = (v, fallback = null) => {
  const n = typeof v === 'string' ? Number(v.replace(/,/g, '')) : Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export const idOf = (row) => pick(row, ['id', '_id', 'uuid', 'reference'], null);
export const nameOf = (row, fallback = '-') =>
  pick(row, ['fullName', 'name', 'title', 'organizationName', 'username', 'email', 'slug'], fallback);
export const emailOf = (row) => pick(row, ['email', 'owner.email', 'payer.email', 'user.email', 'actor.email'], null);

const LIST_KEYS = [
  'items', 'rows', 'results', 'records', 'logs', 'entries', 'data',
  'organizations', 'organisations', 'orgs', 'users', 'students', 'domains',
  'transactions', 'payments', 'exams', 'sessions', 'subscriptions', 'activity', 'events',
];

/** Normalise any list payload to { items, total, page, pages, limit, raw }. */
export function asPaged(payload, preferredKeys = []) {
  const raw = unwrap(payload);
  if (Array.isArray(raw)) {
    return { items: raw, total: raw.length, page: 1, pages: 1, limit: raw.length || 1, raw };
  }
  if (!isPlainObject(raw)) return { items: [], total: 0, page: 1, pages: 1, limit: 0, raw };
  let items = [];
  for (const key of [...preferredKeys, ...LIST_KEYS]) {
    if (Array.isArray(raw[key])) { items = raw[key]; break; }
  }
  const pagination = isPlainObject(raw.pagination) ? raw.pagination : isPlainObject(raw.meta) ? raw.meta : {};
  const total = num(pick(raw, ['total', 'totalCount', 'count']) ?? pick(pagination, ['total', 'totalCount', 'count']), items.length);
  const limit = num(pick(raw, ['limit', 'pageSize', 'perPage']) ?? pick(pagination, ['limit', 'pageSize', 'perPage']), items.length || 1);
  const page = num(pick(raw, ['page', 'currentPage']) ?? pick(pagination, ['page', 'currentPage']), 1);
  let pages = num(pick(raw, ['pages', 'pageCount', 'totalPages']) ?? pick(pagination, ['pages', 'pageCount', 'totalPages']), null);
  if (!pages) pages = limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1;
  return { items, total, page, pages, limit, raw };
}

export const asArray = (payload, preferredKeys = []) => asPaged(payload, preferredKeys).items;

/** "revenueKobo" -> "Revenue", "past_due" -> "Past due", "activeNow" -> "Active now". */
export function labelize(key) {
  const cleaned = String(key ?? '')
    .replace(/(Kobo|Minor)$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .trim();
  if (!cleaned) return '-';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

const MONEY_MINOR = /(kobo|minor|amount|price|revenue|total|paid|refunded|balance|mrr|arr|fee|payout|earnings)/i;
const MONEY_MAJOR = /(naira|ngn)/i;

/** Format a numeric field, treating kobo/minor fields as minor units. */
export function formatFieldValue(key, value) {
  if (value == null || value === '') return '-';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') {
    if (MONEY_MAJOR.test(key)) return formatMoney(Math.round(value * 100));
    if (/(kobo|minor)$/i.test(key)) return formatMoney(value);
    if (/(percent|rate|score)$/i.test(key) && value <= 100) return `${Math.round(value * 10) / 10}%`;
    return value.toLocaleString('en-NG');
  }
  if (typeof value === 'string') {
    if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
      const d = new Date(value);
      if (!Number.isNaN(d.getTime())) return d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
    return value;
  }
  return JSON.stringify(value);
}

/** Money for a transaction-like row: amountKobo/amountMinor/priceKobo/... else plain amount (kobo convention). */
export function moneyOf(row) {
  const minor = pick(row, ['amountKobo', 'amountMinor', 'priceKobo', 'priceMinor', 'revenueKobo', 'totalKobo', 'paidKobo', 'amount']);
  const currency = pick(row, ['currency'], 'NGN');
  if (minor == null) {
    const major = pick(row, ['amountNaira', 'revenue', 'total']);
    return major == null ? '-' : formatMoney(Math.round(num(major, 0) * 100), currency);
  }
  return formatMoney(num(minor, 0), currency);
}

export const isMoneyKey = (key) => MONEY_MINOR.test(key) && !/(count|number|users|students|exams|sessions|organizations|domains|subscriptions)/i.test(key);

/**
 * Flatten scalar leaves of a nested object into [{ key, label, value, raw }].
 * Used to surface whatever totals a summary endpoint returns, named or not.
 */
export function flattenScalars(obj, { prefix = '', depth = 0, maxDepth = 2, exclude = [] } = {}) {
  if (!isPlainObject(obj) || depth > maxDepth) return [];
  const out = [];
  for (const [key, value] of Object.entries(obj)) {
    if (exclude.includes(key) || key === 'pagination' || key === 'meta') continue;
    const label = prefix ? `${prefix} · ${labelize(key)}` : labelize(key);
    if (value == null || ['string', 'number', 'boolean'].includes(typeof value)) {
      if (value !== null && value !== '') out.push({ key, label, value: formatFieldValue(key, value), raw: value });
    } else if (isPlainObject(value)) {
      out.push(...flattenScalars(value, { prefix: label, depth: depth + 1, maxDepth, exclude }));
    }
  }
  return out;
}

/** Breakdown ([{name,value}]) from an array of rows or a { status: count } map. */
export function breakdownFrom(source, { valueKeys = ['value', 'count', 'total', 'amountKobo', 'revenueKobo', 'amount'] } = {}) {
  if (!source) return [];
  if (isPlainObject(source) && !Array.isArray(source)) {
    return Object.entries(source)
      .filter(([, v]) => typeof v === 'number' || (isPlainObject(v) && valueKeys.some((k) => typeof v[k] === 'number')))
      .map(([name, v]) => ({
        name: labelize(name),
        value: typeof v === 'number' ? v : num(pick(v, valueKeys), 0),
      }))
      .filter((d) => d.value > 0);
  }
  if (!Array.isArray(source)) return [];
  return source
    .map((row) => ({
      name: labelize(pick(row, ['name', 'label', 'status', 'plan', 'stream', 'type', 'key', 'subject', 'code'], 'Other')),
      value: num(pick(row, valueKeys), 0),
    }))
    .filter((d) => d.value > 0);
}

const shortDay = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

/**
 * Time series for charts from any trends shape:
 *  - [{ date, signups, revenueKobo, exams, ... }]
 *  - { series|points|days|trends: [...] } (optionally { data: ... } wrapped)
 *  - { signups: [{date,count}], revenue: [{date,amountKobo}], exams: [...] }
 *  - { labels: [...], datasets: [{ label, data: [...] }] }
 * Returns [{ name, signups, users, organizations, exams, revenue, transactions, subscriptions }]
 * where revenue is in naira (chart-friendly), counts are plain numbers.
 */
export function seriesFrom(payload) {
  const raw = unwrap(payload);
  const blank = () => ({ signups: 0, users: 0, organizations: 0, exams: 0, revenue: 0, transactions: 0, subscriptions: 0 });
  const byDay = new Map();
  const put = (day, patch) => {
    const name = shortDay(day) || String(day ?? '');
    if (!name) return;
    byDay.set(name, { ...(byDay.get(name) ?? { name, ...blank() }), ...patch });
  };
  const rowPatch = (row) => {
    const patch = {};
    const map = {
      signups: ['signups', 'newUsers', 'registrations', 'usersCreated', 'students'],
      users: ['users', 'activeUsers', 'dau'],
      organizations: ['organizations', 'organisations', 'orgs', 'newOrganizations'],
      exams: ['exams', 'sessions', 'examSessions', 'attempts', 'completedSessions'],
      transactions: ['transactions', 'payments', 'orders'],
      subscriptions: ['subscriptions', 'newSubscriptions', 'passes'],
    };
    for (const [field, keys] of Object.entries(map)) {
      const v = pick(row, keys);
      if (v != null) patch[field] = num(v, 0);
    }
    const revenueKobo = pick(row, ['revenueKobo', 'revenueMinor', 'amountKobo']);
    const revenue = pick(row, ['revenue', 'amountNaira']);
    if (revenueKobo != null) patch.revenue = num(revenueKobo, 0) / 100;
    else if (revenue != null) patch.revenue = num(revenue, 0);
    if (patch.signups == null && pick(row, ['count', 'value']) != null && Object.keys(patch).length === 0) {
      patch.signups = num(pick(row, ['count', 'value']), 0);
    }
    return patch;
  };

  if (Array.isArray(raw)) {
    raw.forEach((row) => put(pick(row, ['date', 'day', 'name', 'label', 'createdAt']), rowPatch(row)));
  } else if (isPlainObject(raw)) {
    const list = ['series', 'points', 'days', 'trends', 'items', 'rows'].map((k) => raw[k]).find(Array.isArray);
    if (list) list.forEach((row) => put(pick(row, ['date', 'day', 'name', 'label', 'createdAt']), rowPatch(row)));
    else if (Array.isArray(raw.labels) && Array.isArray(raw.datasets)) {
      raw.labels.forEach((label, i) => {
        const patch = {};
        raw.datasets.forEach((ds) => {
          const field = /revenue|money|paid/i.test(ds.label ?? '') ? 'revenue' : /exam|session/i.test(ds.label ?? '') ? 'exams' : /org/i.test(ds.label ?? '') ? 'organizations' : 'signups';
          patch[field] = num(ds.data?.[i], 0);
        });
        put(label, patch);
      });
    } else {
      // Per-metric arrays: { signups: [{date,count}], revenue: [{date,amountKobo}], ... }
      const metricField = (key) =>
        /revenue|money|income/i.test(key) ? 'revenue'
          : /exam|session|attempt/i.test(key) ? 'exams'
            : /org/i.test(key) ? 'organizations'
              : /transaction|payment/i.test(key) ? 'transactions'
                : /subscription|pass/i.test(key) ? 'subscriptions'
                  : /user|signup|registration|student/i.test(key) ? 'signups'
                    : null;
      for (const [key, value] of Object.entries(raw)) {
        if (!Array.isArray(value)) continue;
        const field = metricField(key);
        if (!field) continue;
        value.forEach((row) => {
          if (!isPlainObject(row)) return;
          const v = pick(row, ['count', 'value', 'total', 'amountKobo', 'revenueKobo', 'amount', field]);
          put(pick(row, ['date', 'day', 'name', 'label']), { [field]: field === 'revenue' && pick(row, ['amountKobo', 'revenueKobo']) != null ? num(v, 0) / 100 : num(v, 0) });
        });
      }
    }
  }
  return [...byDay.values()];
}

export const hasSeries = (series, field) => series.some((d) => num(d[field], 0) > 0);

/** Nested summary sections worth rendering as their own card: { title, scalars, breakdown }. */
export function sectionsFrom(obj, exclude = []) {
  if (!isPlainObject(obj)) return [];
  return Object.entries(obj)
    .filter(([key, value]) => !exclude.includes(key) && isPlainObject(value))
    .map(([key, value]) => ({
      key,
      title: labelize(key),
      scalars: flattenScalars(value, { maxDepth: 1 }),
      breakdown: breakdownFrom(value),
      raw: value,
    }))
    .filter((s) => s.scalars.length > 0);
}

/** Array-valued fields of a summary/detail object: [{ key, title, rows }]. */
export function listsFrom(obj, exclude = []) {
  if (!isPlainObject(obj)) return [];
  return Object.entries(obj)
    .filter(([key, value]) => !exclude.includes(key) && Array.isArray(value) && value.length > 0 && value.every(isPlainObject))
    .map(([key, rows]) => ({ key, title: labelize(key), rows }));
}

export const fmtDate = (value) =>
  value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
export const fmtDateTime = (value) =>
  value ? new Date(value).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';
export const fmtCount = (value) => (value == null ? '-' : num(value, 0).toLocaleString('en-NG'));
