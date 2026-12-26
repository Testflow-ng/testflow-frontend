import { useQuery } from '@tanstack/react-query';
import apiClient from '../../api/client.js';

/**
 * Student library gate.
 * - Open (default, Daniel 2026-12-26): every student can use the shelf.
 *   Slides and notes read free, downloads keep the Student Pass gate, and
 *   paid books stay paid. Those access rules live in the backend
 *   (`src/config/libraryAccess.js`), not here.
 * - Gated: students see the "Adding books" state; admins (or ?preview=1)
 *   can still view and test the shelf. Public course pages stay reachable.
 *
 * The switch is the Admin > Settings "Library is open" toggle, served by
 * `GET /api/public/config` as `isLibraryOpen` (missing means open, so older
 * backends and a failed config fetch never lock students out).
 * `VITE_LIBRARY_GATED=true` at build time remains an emergency re-gate that
 * wins over the toggle; unset or false leaves the toggle in charge.
 */
export function libraryGatedFromEnv(value) {
  return value === 'true';
}

export const LIBRARY_GATED = libraryGatedFromEnv(import.meta.env.VITE_LIBRARY_GATED);

/** Pure resolver, exported for tests. `config` is the public config body. */
export function libraryGated(config, envValue) {
  if (libraryGatedFromEnv(envValue)) return true;
  return config?.isLibraryOpen === false;
}

/** Live gate state. Open while the config loads or if it fails. */
export function useLibraryGated() {
  const { data } = useQuery({
    queryKey: ['publicConfig'],
    queryFn: async () => {
      const res = await apiClient.get('/api/public/config');
      return res.data;
    },
    staleTime: 60 * 1000,
  });
  return libraryGated(data, import.meta.env.VITE_LIBRARY_GATED);
}
