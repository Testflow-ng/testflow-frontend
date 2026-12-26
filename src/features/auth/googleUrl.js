import apiClient from '../../api/client.js';

/**
 * The API starts the Google flow and signs the person in on the way back.
 * `next` is forwarded so a visitor who arrived from a shared course page can
 * be returned there; the backend validates it before redirecting.
 */
export const googleStartUrl = (next) => {
  const base = `${apiClient.defaults.baseURL}/api/auth/google`;
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
};
