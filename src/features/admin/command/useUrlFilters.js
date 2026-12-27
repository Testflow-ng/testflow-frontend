import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/** URL-synced filter state: refresh and shared links keep the view. */
export function useUrlFilters(defaults = {}) {
  const [params, setParams] = useSearchParams();
  const get = useCallback(
    (name) => params.get(name) ?? defaults[name] ?? '',
    // defaults is a literal at call sites; params drives re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params],
  );
  const set = useCallback(
    (patch) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [name, value] of Object.entries(patch)) {
            if (value === '' || value == null || value === 'all' || String(value) === String(defaults[name] ?? '')) next.delete(name);
            else next.set(name, String(value));
          }
          return next;
        },
        { replace: true },
      );
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setParams],
  );
  return { get, set, params };
}

