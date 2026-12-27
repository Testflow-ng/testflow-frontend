# TestFlow — Full Visual Redesign Notes

Date: 2026-12-27 (follow-up to the audit implementation)

## Direction
**Editorial academic system** — preserves the TestFlow colour theme exactly (cream `#f6f4ee`, ink green `#1b4332`, indigo `#4a35f0`, lime `#d6e87c`, lavender `#e9e5fb`, sage `#e4ebdd`) while replacing the soft pill/card visual language with a sharper, more mature editorial system.

## What changed
- **Typography:** Bricolage Grotesque display/headings, Inter working UI, IBM Plex Mono kickers/data labels, Instrument Serif italic accents. Added IBM Plex Mono to `index.html` (Google Fonts already used).
- **Geometry:** 14–16px card/panel radii, 10px buttons/inputs, 6px badges/status tags, 9px nav rows; flat 1px rules, crisp borders and restrained paper shadows; hard offset accents reserved for key primary actions and hero board.
- **App shell:** dark ink-green editorial sidebar with cream text, lime active state, Solar icons, no mascot; flat editorial top bars; rebuilt mobile bottom dock with ink active tabs and an indigo settings key; admin/workspace mobile nav restyled.
- **Landing page:** rebuilt `HomePage` and `landing.css` around an asymmetric editorial hero with a typographic study ledger board (no orbiting blobs/floating chips), full-width ink stats band (real `/api/public/stats`, no marquee), numbered approach panels, two-path student/institution cards, dark course grid, ruled steps, editorial testimonial/FAQ/CTA, rebuilt footer, navy/ink auth screens.
- **Product landing pages (`/everybody`, `/ads`, `/eddyrus`):** rewrote `template.css` and overrode `ads.css` with the same editorial system (sharp cards, ruled tables, ink/lime/indigo panels, no glass/gradient decoration, hidden old pin illustration).
- **Student dashboard:** rebuilt into a readiness ledger panel (score left, weakest/strongest/streak right), sharper ruled sections, new row icons, no mascot.
- **Shared primitives restyled:** Button, IconButton, Input, Textarea, Select, SearchField, Modal, Dropdown, Popover, Tooltip, Toast, Card, Badge, StatusBadge, Tabs, SegmentedControl, DataTable, StatCard, EmptyState, ErrorState, OfflineBanner, Banner, Alert, ProgressBar, FormSection/StickyActionBar, PageHeader/Screen, AuthShell.
- **Bulk geometry pass:** 101 files updated from old large radii/shadows to the new scale.
- **Icons:** installed `@iconify/react` + `@iconify-json/solar`; generated a bundled subset of Solar linear icons (`src/components/icons/solarCollection.js`) and a compatibility adapter (`solarAdapter.jsx`) aliased over `lucide-react` in Vite and Vitest, so every existing screen renders the unified Solar linear set with no network icon fetches.
- **Mascot removed:** Flo retired; `Mascot.jsx` is a null compatibility shim, UI Kit entry removed, and all visible mascot slots replaced with Solar icon treatments or typography. Copy referencing Flo in marketing content updated.

## Preserved
- Colour palette and brand tokens.
- All routes, guards, API contracts, checkout/payment logic, exam timing/scoring/answer authority, data privacy controls.
- Accessibility: focus rings, keyboard controls, 44px+ targets, reduced-motion behaviour, light theme only.

## Verified
- `npm run build` passes (Vite + PWA). Main chunk remains large (existing perf debt).
- `npm run lint` passes with 0 errors/warnings.
- Targeted component/route/payment/duplicate tests pass; see `TESTING_VERIFICATION_REPORT.md` for full test status and manual verification requirements.

## Follow-up polish pass (onboarding + full experience)

- **Onboarding rebuilt from scratch** (`OnboardingPage.jsx`): split-screen editorial layout on desktop with an ink-green narrative rail, live portal preview (name, address, logo monogram, exam rows, payout state), clickable completed steps, animated step transitions via `framer-motion`, clean progress bar, mobile-specific header with step count, sticky thumb-reachable action bar and skip paths preserved.
- **Auth experience**: added animated entrance for card/aside, live illustrative product-pulse card inside the colour panel, stronger section contrast and smoother field focus states.
- **Landing page**: added staggered hero entrance, animated study-board bars + live pulse, hover micro-interactions on paths/subjects/footer links, and an interactive sample question with correct/wrong feedback.
- **Courses**: added real course-count/pinned summary cards, editorial search/filter row, rebuilt subject cards with clearer hierarchy, hover lift, explicit footer meta and action affordance.
- **Settings**: rebuilt as a two-column editorial layout with a dark identity card, grouped preference panels, icon chips, hover feedback and a persistent desktop rail.
- **Exam flow polish**: redesigned start-dialog tabs/topic/chip states and added a smooth score-hero entrance on results; all exam logic/timing/scoring untouched.
- **Motion system**: smoother page transitions in `RootLayout` (respecting reduced motion), button hover lift, sidebar row motion, stronger skeleton contrast, sidebar `end` matching fixed so nested workspace/admin routes no longer double-highlight.
- **Verification**: lint clean, production build passes, targeted tests pass; headless screenshots checked for onboarding desktop/mobile, courses, settings, profile, workspace exams, library, exam result, auth, home and landing.
