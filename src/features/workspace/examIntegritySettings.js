/**
 * Organiser-side exam integrity settings. Mirrors the backend defaults in
 * testflow-backend/src/config/examIntegrity.js: strict mode is opt-in, and
 * maxFocusLoss is how many focus losses are tolerated before the chosen
 * action (warn / auto-submit) fires on the next one.
 */
export const DEFAULT_INTEGRITY = Object.freeze({
  strictMode: false,
  disableCopy: true,
  maxFocusLoss: 3,
  focusLossAction: 'auto_submit',
  singleAttempt: false,
  allowRetakes: false,
});

/** Complete settings object from whatever the exam view carried. */
export function integritySettings(raw) {
  const merged = { ...DEFAULT_INTEGRITY, ...(raw ?? {}) };
  const max = Number(merged.maxFocusLoss);
  return {
    strictMode: merged.strictMode === true,
    disableCopy: merged.disableCopy !== false,
    maxFocusLoss: Number.isFinite(max) ? Math.min(20, Math.max(0, Math.trunc(max))) : DEFAULT_INTEGRITY.maxFocusLoss,
    focusLossAction: merged.focusLossAction === 'warn' ? 'warn' : 'auto_submit',
    singleAttempt: merged.singleAttempt === true,
    allowRetakes: merged.allowRetakes === true,
  };
}
