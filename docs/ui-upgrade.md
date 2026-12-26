# TestFlow UI upgrade direction

Status: proposal, written 2026-12-26. The first slice (public course page
polish) ships with this document. Everything else is sequenced below and
needs its own review. `DESIGN_SYSTEM.md` at the repo root stays mandatory:
this document proposes how to raise the ceiling inside that system, not a
replacement for it.

## 1. Audit: where the UI stands today

### What is already strong

- **One token source.** Tailwind v4, CSS-first. There is no
  `tailwind.config.js`; `src/global.css` maps runtime variables onto Tailwind
  utilities with `@theme inline`, so `bg-primary`, `text-muted`,
  `border-border` and friends stay theme-reactive. Brand variables sit beside
  the semantic tokens: `--brand-ink` `#1b4332`, `--brand-indigo` `#4a35f0`,
  `--brand-lime` `#d6e87c`, `--brand-lavender` `#e9e5fb`, `--brand-sage`
  `#e4ebdd`, `--brand-cream` `#f6f4ee`. The field is cream, text is ink
  green, actions are indigo (the "blue" of the palette), lime is the
  highlight. No new hue is needed.
- **A real component library.** `src/components/ui` (Button, Badge, Card,
  inputs, Modal, EmptyState, Skeleton, Toast and more), `components/data`
  (StatCard, CourseCard, Book, charts), `components/exam`,
  `components/marketing`, and a live UI Kit at `/ui-kit`. Buttons already
  carry press feedback, visible focus rings and a 44px hit area on the small
  size. `Screen` centralises gutters, safe areas and bottom-nav clearance.
- **The library shelf has a hero idea.** `Book` renders a course as a book
  cover in pure CSS (spine, page edge, cover colours in `bookColors.js`).
  That is the most ownable visual in the app and it is currently confined to
  the signed-in library grid.
- **The landing page has the energy.** `src/pages/HomePage.jsx` plus the
  scoped `src/pages/landing.css`: huge headline with an italic serif accent
  word, a plan card with floating chips, a stats ticker, dark subject cards,
  a lime CTA band. It reads like a product with a point of view.

### Where it falls short

- **Two visual dialects.** Landing/marketing uses Plus Jakarta Sans with
  Instrument Serif accents and its own scoped CSS (`landing.css`,
  `landing-template/template.css`). The app uses Inter for body and Bricolage
  Grotesque for headings (`--font-family-heading` in `global.css`), with the
  same Instrument Serif accent via `.tf-accent`. `DESIGN_SYSTEM.md` already
  flags this: the landing styles and the `marketing` components should
  converge. Until they do, a student arriving from a shared link crosses a
  visible seam.
- **App screens are correct but flat.** The public course page
  (`src/features/library/PublicCoursePage.jsx`) was the clearest example:
  plain header on cream, five identical count cards, uniform white material
  cards, every section the same rhythm. Hierarchy came from font size alone.
  Nothing was broken; nothing was memorable. The signed-in library page has
  the book covers to carry it, but its header, search and filter rows are the
  same flat treatment.
- **Type scale is under-used.** `global.css` defines display/heading tokens
  (`--type-display` up to 4.75rem) but app screens mostly hand-roll sizes
  (`text-lg`, `text-[15px]`, `text-[2rem]`). Headlines rarely get big enough
  to be the hero, and section headings are all one weight.
- **Known traps to respect.** `global.css` redefines the container scale, so
  Tailwind `max-w-sm/md/lg/xl/2xl` are far wider than stock; use explicit
  rem values. Dark-mode tokens exist but the design system says light only
  for now; do not add dark styling per screen. Raw hex and stock Tailwind
  palette classes are banned; tokens or brand variables only.

## 2. Principles

1. **One field, layered.** Cream stays the page field. Depth comes from
   layering shades of the existing palette (lavender, sage, lime tints,
   white glass) inside a screen, not from new colours or heavy shadows.
2. **Type does the heavy lifting.** One huge headline per public screen,
   two colours (ink plus indigo serif accent), then quiet supporting copy.
   If a screen needs decoration to feel designed, the hierarchy is wrong.
3. **One giant hero object.** Each public surface gets a single dominant
   visual: the course code itself, a book cover, a question card. Not a
   collage, not five equal cards competing.
4. **Chips carry facts, not filler.** Glass or tinted chips hold real meta
   (level, semester, counts, access). No eyebrow labels, badges or stickers
   that say nothing.
5. **Varied rhythm, shared system.** Sections alternate density and
   treatment (gradient hero, white cards, tinted band, plain list) while
   colour, type and radius stay constant. Same layout stamped down a page
   reads generated.
6. **Mobile first, honestly.** Design at 360px, check 320px, then scale up.
   Primary action full width on phones, 44px targets, no sideways scroll,
   safe-area aware. Most shared-link traffic is a phone in a WhatsApp group.
7. **Honest copy and states.** Real counts only, free/pass/locked labels
   stay explicit, and every data screen keeps loading, empty and error
   states. Polish never hides a state.

## 3. Translating the Inside OAU quality bar (not copying it)

The reference system is: gradient field, huge two-colour headline, giant
hero, glass chips, footer pill, varied layout. Translated into TestFlow's
own palette and assets:

| Reference device | TestFlow translation |
|---|---|
| Gradient field | Cream page with a lavender-to-sage/lime tint gradient panel for the hero zone only. The rest of the page stays calm cream so the hero earns its colour. |
| Huge two-colour headline | Course code in ink green Bricolage at display size; course title under it in indigo Instrument Serif italic (the existing `.tf-accent`). Two colours, two type voices, no extra words. |
| Giant hero | The course code and a book-cover treatment (`Book`, `bookColors.js`) are the hero objects. No stock photo, no mascot scene, no invented imagery. |
| Glass chips | White/70 backdrop-blur chips on the gradient for level/semester/department and topic counts; tinted icon chips (lavender, sage, lime) on count and material cards. |
| Footer pill | A sticky bottom action pill (Practise + Share) only on public pages where no bottom nav exists for signed-out visitors. It must clear the safe area, never cover the request form's submit, and disappear or merge when the signed-in bottom nav is present. Not in slice 1; see rollout. |
| Varied layout | Hero panel, then count row, then topic chips, then a lime sample-question band, then two-column material cards, then request form, then related courses. Each band has a different density and surface. |

What must not carry over: the reference palette, its composition, any
institutional branding, and any claim TestFlow cannot back with real data.

## 4. Tokens: additions proposed (none added in slice 1)

Slice 1 uses existing tokens and brand variables only. When a second screen
needs the same treatments, promote them into `global.css` once:

- `--gradient-hero`: lavender tint to cream to sage tint, one definition.
- `--glass-surface` / `--glass-border`: white at 70% with a hairline border,
  paired with `backdrop-blur` at the component level.
- Type roles as utilities or classes: `display` (course code / page hero),
  `section` (h2), `card-title`, `meta`. Stop hand-rolling sizes per screen.
- `--space-section`: one vertical rhythm step between page bands
  (today screens mix `mt-8`/`mt-10` by feel).
- Card hover elevation token, so hover lift is identical everywhere and
  always paired with `motion-reduce` guards.

No new colours, no new fonts. The font question (Inter vs Plus Jakarta Sans
for app body text) is a single decision in `global.css` when Daniel calls
it, not a per-screen drift.

## 5. Components: extract when the second use appears

Already shared and to be reused as-is: `Button`/`buttonClasses`, `Badge`,
`Card`, `EmptyState`, `Skeleton`, `Screen`, `Book`, `StatCard`,
`SectionHeading`.

Candidates to extract from the public course page once the library or
courses page wants them (per `DESIGN_SYSTEM.md`, register each in the UI Kit
and the inventory in the same PR):

- `CourseHero`: gradient panel, display code, serif title, glass meta chips.
- `CountCard`: tinted icon chip, tabular number, label; zero state muted.
- `MaterialCard`: type icon, access badge, topic chips, read/share actions.
- `RelatedCourseCard`: code eyebrow, title, arrow affordance.
- `SectionHeader` (compact): h2 plus count pill, for in-app sections where
  marketing `SectionHeading` is too large.
- `StickyActionPill`: public pages only, safe-area aware (see section 3).

## 6. Screen priority

1. **Public course page** (`/library/:courseSlug`) - slice 1, done with this
   document. It is the shared-link landing surface; first impressions and
   signup conversion live here.
2. **Signed-in library** (`LibraryPage.jsx`): hero band with the shelf
   count, book covers larger, filter row as chips, continue-reading as a
   tinted band. Reuses `CourseHero`/`CountCard` extractions.
3. **Courses/subjects** (`CoursesPage.jsx`, `SubjectGrid.jsx`): course cards
   get the book-cover or code-hero treatment; search and level filters as
   glass chips on a tinted header band.
4. **Landing convergence**: rebuild `HomePage` sections on `marketing`
   components and tokens, delete scoped `landing.css` piece by piece. Bigger
   win for consistency, bigger risk; do it section by section.
5. **Dashboard, results, progress**: stat bands and one hero number per
   screen, using the same count-card language.
6. **Exam runtime**: last and carefully, per `DESIGN_SYSTEM.md`. Visual
   polish only; timing, answers and scoring ownership do not move.

## 7. Accessibility floor (every slice)

- AA contrast on every tint: ink and indigo text on lavender/sage/lime
  tints pass; muted text stays on cream or white, never on a tint without
  checking. Access state is text plus icon, never colour alone.
- Visible focus rings on every link, card-link and button; whole-card links
  keep one tab stop.
- 44px minimum touch targets (small buttons already carry the hit area).
- Heading order stays h1, then h2 sections, then h3 cards. Decorative hero
  shapes are `aria-hidden` and pointer-events-none.
- `prefers-reduced-motion` disables hover lift and entrance motion.
- 200% zoom and 320px width: no clipped titles, no horizontal scroll,
  badges wrap below titles instead of squeezing them.

## 8. Rollout slices

Each slice is one PR, reviewed on a real phone width before merge.

1. **Public course page polish** (this change): gradient hero with glass
   meta chips, display-size two-colour headline, full-width mobile actions,
   tinted count cards, topic chips with counts, lime sample-question band,
   material cards with full-width titles and hover lift, related-course
   cards with arrow affordance, skeleton matched to the new hero. No
   behaviour, copy, routing or data change.
2. **Token promotion**: hero gradient, glass, type roles and section spacing
   into `global.css`; public course page refactored onto them. No visual
   change intended.
3. **Library page**: hero band, chip filters, continue-reading band, using
   the extracted components from slice 2.
4. **Courses page**: code-hero cards and tinted header band.
5. **Sticky action pill** on the public course page for signed-out
   visitors, with safe-area and bottom-nav conflict checks, plus a test
   that it never duplicates the primary CTA for signed-in users.
6. **Landing convergence**, section by section.
7. **Dashboard/results** stat bands. Exam runtime polish last.

Acceptance for each slice: lint, tests and build green; checked at 360px
and desktop; keyboard tab-through; loading, empty and error states viewed;
no new dependency; no raw colour values.

## 9. Risks and open calls

- **Gradient restraint.** If every screen gets a gradient hero, none of them
  is a hero. Reserve it for public and top-level surfaces.
- **Glass on low-end phones.** `backdrop-blur` over large areas can jank on
  cheap Androids. Keep glass to small chips, never full panels.
- **Font decision pending.** Inter (app) vs Plus Jakarta Sans (landing).
  Picking one is a one-line token change with wide visual effect; it needs
  Daniel's call and a full-screen pass, not a quiet swap.
- **Dark mode stays parked** per `DESIGN_SYSTEM.md`, even though tokens
  exist. Hero tints are light-theme values; enabling dark later means
  re-checking every tint.
- **No screenshot tooling in the repo** (no Playwright/Puppeteer). Visual QA
  is manual until someone adds it; that is a dependency decision, not a
  drive-by.
