import apiClient from '../../../api/client.js';
import { unwrap } from './normalize.js';

/**
 * Command centre endpoints. Every method returns the unwrapped payload
 * (`{ data }` envelope or plain object, handled in normalize.js); screens
 * read fields defensively from there. No sample data lives here: dev
 * samples are in src/dev/mockCommand.js behind the dev bypass only.
 */
const get = (path, params) =>
  apiClient.get(path, { params: cleanParams(params) }).then((res) => unwrap(res.data));

/** Drop empty filters so the URL the backend sees only carries real values. */
export function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 'all'),
  );
}

const BASE = '/api/admin/command';

export const commandApi = {
  overview: () => get(`${BASE}/overview`),
  trends: (days = 30) => get(`${BASE}/trends`, { days }),
  finance: () => get(`${BASE}/finance`),
  transactions: (params) => get(`${BASE}/finance/transactions`, params),
  transactionsCsv: (params) =>
    apiClient
      .get(`${BASE}/finance/transactions.csv`, { params: cleanParams(params), responseType: 'blob' })
      .then((res) => res.data),
  organizations: (params) => get(`${BASE}/organizations`, params),
  organization: (id) => get(`${BASE}/organizations/${encodeURIComponent(id)}`),
  domains: (params) => get(`${BASE}/domains`, params),
  users: (params) => get(`${BASE}/users`, params),
  user: (id) => get(`${BASE}/users/${encodeURIComponent(id)}`),
  exams: (params) => get(`${BASE}/exams`, params),
  subscriptions: (params) => get(`${BASE}/subscriptions`, params),
  activity: (params) => get(`${BASE}/activity`, params),
  everybody: () => get(`${BASE}/everybody`),
  system: () => get(`${BASE}/system`),
};
