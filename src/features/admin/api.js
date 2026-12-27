import apiClient from '../../api/client.js';

const ADMIN_ORG_BASE = '/api/v1/admin/everybody';

const normalizeOrg = (org) => (org ? { ...org, id: org.id ?? org._id } : org);

const normalizeOrgPage = (data, params = {}) => {
  const items = (data?.orgs ?? data?.items ?? []).map(normalizeOrg);
  return {
    items,
    total: data?.total ?? items.length,
    page: data?.page ?? params.page ?? 1,
    limit: data?.limit ?? params.limit ?? 20,
  };
};

const fetchOrgPage = (params) =>
  apiClient.get(ADMIN_ORG_BASE, { params }).then((res) => normalizeOrgPage(res.data, params));

export const adminApi = {
  // Stats
  getStats: () => apiClient.get('/api/admin/stats').then((res) => res.data),
  exportResults: () =>
    apiClient.get('/api/admin/export-results', { responseType: 'blob' }).then((res) => res.data),

  // Students
  listStudents: (params) => apiClient.get('/api/admin/students', { params }).then((res) => res.data),
  createStudent: (payload) => apiClient.post('/api/admin/students', payload).then((res) => res.data.user),
  resetStudentPassword: (id, password) =>
    apiClient.patch(`/api/admin/students/${id}/reset-password`, { password }).then((res) => res.data),
  toggleStudentStatus: (id) =>
    apiClient.patch(`/api/admin/students/${id}/toggle-status`).then((res) => res.data.user),

  // Admin Roster (Super Admin)
  listAdmins: () => apiClient.get('/api/admin/roster').then((res) => res.data.admins),
  createAdmin: (payload) => apiClient.post('/api/admin/create', payload).then((res) => res.data.user),
  promoteAdmin: (email) => apiClient.post('/api/admin/promote', { email }).then((res) => res.data.user),
  demoteAdmin: (id) => apiClient.patch(`/api/admin/demote/${id}`)  .then((res) => res.data.user),
  deleteUser: (id) => apiClient.delete(`/api/admin/users/${id}`).then((res) => res.data),

  // Questions
  listQuestions: (params) => apiClient.get('/api/questions', { params }).then((res) => res.data),
  getQuestion: (id) => apiClient.get(`/api/questions/${id}`).then((res) => res.data.question),
  createQuestion: (data) => apiClient.post('/api/questions', data).then((res) => res.data.question),
  bulkCreateQuestions: (data) => apiClient.post('/api/questions/bulk', data).then((res) => res.data),
  updateQuestion: (id, data) =>
    apiClient.patch(`/api/questions/${id}`, data).then((res) => res.data.question),
  deleteQuestion: (id) => apiClient.delete(`/api/questions/${id}`).then((res) => res.data),

  // Subjects
  createSubject: (data) => apiClient.post('/api/subjects', data).then((res) => res.data.subject),
  updateSubject: (id, data) =>
    apiClient.patch(`/api/subjects/${id}`, data).then((res) => res.data.subject),
  deleteSubject: (id) => apiClient.delete(`/api/subjects/${id}`).then((res) => res.data),

  // Post-UTME Rankings
  getPostUtmeRankings: () => apiClient.get('/api/admin/post-utme/rankings').then((res) => res.data.rankings),

  // Global Settings
  getSettings: () => apiClient.get('/api/admin/settings').then((res) => res.data.settings),
  updateSettings: (payload) => apiClient.patch('/api/admin/settings', payload).then((res) => res.data.settings),

  // Activity Feed
  getActivityFeed: (params) => apiClient.get('/api/admin/activity', { params }).then((res) => res.data),

  // Bulk Questions Actions
  bulkDeleteQuestions: (ids) => apiClient.post('/api/admin/questions/bulk-delete', { ids }).then((res) => res.data),
  bulkToggleQuestions: (ids, isActive) => apiClient.post('/api/admin/questions/bulk-toggle', { ids, isActive }).then((res) => res.data),
  getQuestionAnalytics: (id) => apiClient.get(`/api/admin/questions/${id}/analytics`).then((res) => res.data),

  /*
    Reported questions.

    A student who thinks a question is broken reports it from the paper or the corrections
    review; these are the endpoints the review queue reads. `listQuestionFlags` returns the
    reports *and* the per-status counts, so the queue can label its own filter without a
    second request.
  */
  listQuestionFlags: (params) =>
    apiClient.get('/api/admin/question-flags', { params }).then((res) => res.data),
  resolveQuestionFlag: (id, payload) =>
    apiClient.patch(`/api/admin/question-flags/${id}`, payload).then((res) => res.data.flag),

  /*
    Student feedback.

    The other queue: what students sent from Settings .ratings, problems and ideas .rather
    than what they said about a question. One request returns the entries and the counts, so
    the filter labels need no second call.
  */
  listFeedback: (params) =>
    apiClient.get('/api/admin/feedback', { params }).then((res) => res.data),
  updateFeedback: (id, payload) =>
    apiClient.patch(`/api/admin/feedback/${id}`, payload).then((res) => res.data.feedback),

  // Post-UTME verification requests (a Student uploads a receipt, an admin approves or rejects it)
  listVerifications: (params) => apiClient.get('/api/verifications/queue', { params }).then((res) => res.data.requests),
  processVerification: (id, payload) => apiClient.patch(`/api/verifications/${id}/process`, payload).then((res) => res.data),

  // Student pass (ad-free, Library, Live CBT hosting): support tools
  grantEntitlement: (userId, payload) => apiClient.post(`/api/billing/ad-free/entitlements/${userId}/grant`, payload).then((res) => res.data),
  revokeEntitlement: (userId, payload) => apiClient.post(`/api/billing/ad-free/entitlements/${userId}/revoke`, payload).then((res) => res.data),

  // Advertising (Testflow Ads marketplace + Google AdSense health)
  adsOverview: () => apiClient.get('/api/admin/ads/overview').then((res) => res.data),
  adsCampaigns: (params) => apiClient.get('/api/admin/ads/campaigns', { params }).then((res) => res.data),
  adsCampaignAction: (id, action, payload) =>
    apiClient.post(`/api/admin/ads/campaigns/${id}/${action}`, payload ?? {}).then((res) => res.data.campaign),
  adsPayments: (params) => apiClient.get('/api/admin/ads/payments', { params }).then((res) => res.data),
  adsRefund: (id, payload) => apiClient.post(`/api/admin/ads/payments/${id}/refund`, payload).then((res) => res.data.payment),
  adsSettings: () => apiClient.get('/api/admin/ads/settings').then((res) => res.data.settings),
  updateAdsSettings: (payload) => apiClient.patch('/api/admin/ads/settings', payload).then((res) => res.data.settings),
  adsJobs: () => apiClient.get('/api/admin/ads/jobs').then((res) => res.data.runs),
  advertisingHealth: () => apiClient.get('/api/administrating/admin/health').then((res) => res.data.health),

  // House Ads (Internal promos created and managed by admins)
  listHouseAds: () => apiClient.get('/api/admin/ads/house-ads').then((res) => res.data.houseAds),
  createHouseAd: (payload) => apiClient.post('/api/admin/ads/house-ads', payload).then((res) => res.data.houseAd),
  uploadHouseAdImage: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient
      .post('/api/admin/ads/house-ads/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data.asset);
  },
  updateHouseAd: (id, payload) => apiClient.patch(`/api/admin/ads/house-ads/${id}`, payload).then((res) => res.data.houseAd),
  deleteHouseAd: (id, payload) => apiClient.delete(`/api/admin/ads/house-ads/${id}`, { data: payload }).then((res) => res.data),

  // API Tokens (Super Admin): scoped tokens for the admin MCP. Create returns
  // { token, apiToken } where token is the plaintext, shown once; list never does.
  listApiTokens: () => apiClient.get('/api/admin/api-tokens').then((res) => res.data.tokens ?? []),
  createApiToken: (payload) => apiClient.post('/api/admin/api-tokens', payload).then((res) => res.data),
  revokeApiToken: (id) => apiClient.delete(`/api/admin/api-tokens/${id}`).then((res) => res.data),

  // Data Retention
  retentionOverview: () => apiClient.get('/api/admin/retention/overview').then((res) => res.data),
  triggerRetentionSweep: () => apiClient.post('/api/admin/retention/sweep').then((res) => res.data.sweep),

  // --- Library endpoints ---
  listLibraryBooks: (params) =>
    apiClient.get('/api/library/books', { params }).then((res) => res.data),
  getLibraryBook: (id) => apiClient.get(`/api/library/books/${id}`).then((res) => res.data.book),
  createLibraryBook: (payload) =>
    apiClient.post('/api/library/books', payload).then((res) => res.data),
  updateLibraryBook: (id, payload) =>
    apiClient.put(`/api/library/books/${id}`, payload).then((res) => res.data),
  setLibraryBookPublished: (id, published) =>
    apiClient.put(`/api/library/books/${id}`, { published }).then((res) => res.data),
  deleteLibraryBook: (id) => apiClient.delete(`/api/library/books/${id}`).then((res) => res.data),
  uploadLibraryBook: (id, file) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient
      .post(`/api/library/books/${id}/upload`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data);
  },
  listLibraryNotes: (params) =>
    apiClient.get('/api/library/notes', { params }).then((res) => res.data),
  createLibraryNote: (payload) =>
    apiClient.post('/api/library/notes', payload).then((res) => res.data),
  getLibraryNote: (id) => apiClient.get(`/api/library/notes/${id}`).then((res) => res.data),
  uploadLibraryNoteImages: (id, files) => {
    const form = new FormData();
    for (const file of files) form.append('images', file);
    return apiClient
      .post(`/api/library/notes/${id}/images`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data);
  },
  deleteLibraryNote: (id) => apiClient.delete(`/api/library/notes/${id}`).then((res) => res.data),
  downloadLibraryNote: (id) =>
    apiClient.get(`/api/library/notes/${id}/download`).then((res) => res.data),

  // --- Organisation oversight (super admin only; backend enforces the role) ---
  // The API currently exposes identity/lifecycle fields only. Everything else is documented
  // in docs/audit/BACKEND_DEPENDENCY_REGISTER.md rather than inferred or mocked here.
  listOrganizations: (params = { page: 1, limit: 20 }) => fetchOrgPage(params),
  /** All organisations for relationship review. Caps at 20 pages (2,000 organisations). */
  listAllOrganizations: async () => {
    const first = await fetchOrgPage({ page: 1, limit: 100 });
    const items = [...first.items];
    const pageCount = Math.max(1, Math.ceil(first.total / first.limit));
    const capped = Math.min(pageCount, 20);
    if (capped > 1) {
      const rest = await Promise.all(
        Array.from({ length: capped - 1 }, (_, index) => fetchOrgPage({ page: index + 2, limit: 100 })),
      );
      rest.forEach((page) => items.push(...page.items));
    }
    return { items, total: first.total, loaded: items.length, complete: items.length >= first.total };
  },
  getOrganization: (id) =>
    apiClient
      .get(`${ADMIN_ORG_BASE}/${id}`)
      .then((res) => normalizeOrg(res.data?.org ?? res.data)),
  suspendOrganization: (id, reason) =>
    apiClient
      .patch(`${ADMIN_ORG_BASE}/${id}/suspend`, { reason })
      .then((res) => normalizeOrg(res.data?.org ?? res.data)),
  reinstateOrganization: (id, reason) =>
    apiClient
      .patch(`${ADMIN_ORG_BASE}/${id}/reinstate`, { reason })
      .then((res) => normalizeOrg(res.data?.org ?? res.data)),
  /** Published plan catalogue (prices/availability). Not organisation billing data. */
  getPlanCatalog: () => apiClient.get('/api/v1/everybody/plans').then((res) => res.data?.plans ?? res.data ?? []),
};
