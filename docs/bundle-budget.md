# Bundle budget

Run after a build:

```bash
npm run build
npm run bundle:report
```

The script prints the largest chunks, main JS/CSS gzip, and the real PWA
precache size read from `dist/sw.js`, and fails if a budget is exceeded.

## Batch 2 (2026-12-28)

Before: main JS 1,862.5 kB (525.0 kB gzip, Vite report), PWA precache
263 entries / 7,249.7 KiB. Admin, workspace, tenant, billing, live and
KaTeX all rode in the student bundle.

After route-level code-splitting (admin, workspace, tenant, billing, live,
library, secondary screens), lazy KaTeX (loads on first math segment), and
shell-only precache with runtime caching for hashed assets:

- Main JS about 713 kB (216 kB gzip, Vite report)
- PWA precache 14 entries / about 962 KiB (10 unique URLs)
- KaTeX, charts and the PDF reader are separate lazy chunks
- Exam and API routes stay network-only in the service worker;
  `/exam/*` and live rooms are denylisted from the navigation fallback

Budgets live in `scripts/bundle-budget.mjs`. Raise one only with a reason
in the PR description.
