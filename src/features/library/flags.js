/**
 * Gate the student library while books and materials are being curated/added.
 * - Gated: students see the "Adding books" state; admins (or ?preview=1) can
 *   still view and test the shelf. Public course pages stay reachable and
 *   honest about it (preview plus request capture, never a dead end).
 * - Open: every student can use the shelf.
 *
 * Controlled by `VITE_LIBRARY_GATED` at build time:
 *   VITE_LIBRARY_GATED=true   gated
 *   VITE_LIBRARY_GATED=false  open
 *   unset                     gated (the current production behaviour)
 *
 * The default is deliberately unchanged: opening the library is a product
 * decision, so it happens by setting the variable in the hosting provider,
 * not by a code change landing unnoticed. See README "Configuration".
 */
export function libraryGatedFromEnv(value) {
  if (value === 'false') return false;
  if (value === 'true') return true;
  return true;
}

export const LIBRARY_GATED = libraryGatedFromEnv(import.meta.env.VITE_LIBRARY_GATED);
