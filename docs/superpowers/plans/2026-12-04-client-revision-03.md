# Client Revision 03 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Implement the client's approved revision-03 feedback table across the homepage, Work/Projects split, footer contact, marquee nav, and site-wide visual identity.

**Architecture:** Frontend-only React/Next.js (FaustWP) changes except one backend addition (a boolean meta field on the `Work` CPT, in the sibling `rectangulo-headless-theme` repo) that the Work/Projects split depends on. No new dependencies; reuses existing components (`ProjectViewer`, `WorkFilmstrip`, `WorkItemMedia`) rather than rebuilding them.

**Tech Stack:** Next.js 16 + FaustWP, Apollo Client/GraphQL, SCSS modules, classnames/bind. Backend: WordPress theme (`rectangulo-headless-theme`), WPGraphQL, wolf-portfolio plugin.

**Spec:** Client revision-03 feedback table (pasted into chat 2026-12-04); backend field shape confirmed with the user as a new boolean meta `_work_commissioned` (same pattern as the existing `_work_featured`).

## Global Constraints

- No `npm install` / `npm run dev` / `npm run build` in this session — the user compiles on Windows themselves. Verify each task with static checks only: `npm run lint`, `npm run lint:styles`, `npm run format:check`, and `php -l` for the one backend file touched.
- No test framework exists in this repo (no Jest/Vitest, no test script) — "write failing test" steps below are replaced with the static-check commands above plus a manual description of what to verify visually once the user runs the dev server themselves.
- Cinema/video/reel visual direction applies to every change (CLAUDE.md): prefer film-curtain/letterbox/projector motifs over generic polish; this mainly constrains Task 4 (marquee nav hover effect).
- Dark skin, red accent (`--wpe--color--accent`, 3 approved shades: `#ec233c` / `#d60429` / `#9a0a00`) already exists in `styles/_css-variables.scss` — Task 8 repoints backgrounds onto one of these three, not a new color.
- Never run `git push` without asking first, each time (standing instruction).
- i18n: every new user-facing string goes through `useT()` with `{ es, en }`, matching every existing component in this codebase.

## Review Focus

- **Empty/loading state when a Work has no `_work_commissioned` value set** (older posts, before editors start tagging): the Work/Projects split must have a defined default (treat unset as "original" — i.e. `work.workCommissioned === true` is the only "commercial" bucket) so existing posts don't vanish from both pages. Covered in Task 2 and Task 6.
- **`/projects` and `/work` both rendering zero results** (no posts tagged yet on either side): each page must show the same "nothing yet" fallback pattern already used elsewhere (`WorkFilmstrip`'s `empty` state / `PortfolioGrid`'s placeholder set), not a blank page. Covered in Tasks 6–7.
- **Reduced motion / touch devices on the new marquee hover effect**: the existing codebase gates hover-only motion behind `(hover: hover) and (pointer: fine)` and respects `prefers-reduced-motion` everywhere else (`HomeFeaturedWork`, `WorkFilmstrip`) — the new marquee hover effect must follow the same gate instead of relying on `:hover` alone breaking on touch. Covered in Task 4.
- **`HomeFeaturedWork`'s cursor-follow preview math breaking after the size increase**: `FOLLOW_QUERY`'s hand-tuned offset (`e.clientX + 32`, `e.clientY - 120`) was tuned for the current preview size — enlarging it needs the offset re-tuned so the preview doesn't drift off-screen at viewport edges. Covered in Task 3.
- **Red-on-red contrast**: once the main background becomes a red shade, the existing `--wpe--color--accent` (links/hover states, also red) and white text both need to stay legible against it — Task 8 must pick the darkest approved shade (`#9a0a00`) for the background specifically so the brighter accent red and white text both still read, not reuse the same shade for both roles.

---

## File Structure

- Modify: `styles/_css-variables.scss` — repoint `--wpe--main--background-color`, `--wpe--header--background-color`, `--wpe--footer--background-color` to a red shade (Task 8).
- Modify: `pages/index.js` — reorder `<HomeExplore />` / `<HomeFeaturedWork />` (Task 1).
- Modify: `components/HomeFeaturedWork/HomeFeaturedWork.module.scss`, `.js` (offset re-tune only) — larger preview (Task 3).
- Modify: `components/HomeExplore/HomeExplore.js`, `.module.scss` — drop bg image/gradient/marquee-track, add brand-typeface label + hover effect (Task 4).
- Delete: `components/HomeCTA/` (`HomeCTA.js`, `HomeCTA.module.scss`, `index.js`), modify `components/index.js` (drop export) (Task 2).
- Modify (backend repo `rectangulo-headless-theme`): `inc/register-work-fields.php` — add `_work_commissioned` meta + `workCommissioned` GraphQL field + metabox checkbox (Task 5).
- Modify: `components/WorkItemMedia/WorkItemMedia.js` or wherever the shared Work GraphQL fragment pieces live — add `workCommissioned` to the fragment(s) that feed Work/Projects pages (Task 6).
- Create: `pages/work.js`, `pages/work.module.scss` — commissioned-works page reusing `WorkFilmstrip` (Task 6).
- Modify: `pages/projects.js`, `pages/projects.module.scss` — drop `WorkFilmstrip`, add poster grid for original productions (Task 7).
- Modify: `components/NavigationMenu/NavigationMenu.js` or `constants/menus.js` (whichever drives the primary nav) — add the new "Work" entry alongside "Projects" (Task 6), confirmed by reading the file in that task.

---

### Task 1: Reorder homepage sections — Featured Work directly under the showreel

**Files:**
- Modify: `pages/index.js:71-80`

**Interfaces:**
- Consumes: existing `<HomeHero>`, `<HomeExplore>`, `<HomeFeaturedWork works={works} />` JSX already in this file — no prop changes.

- [x] **Step 1: Swap the JSX order inside `<Main>`** so it reads `<HomeHero ... />`, `<HomeFeaturedWork works={works} />`, `<HomeExplore />` (currently Explore comes before FeaturedWork).
- [x] **Step 2: Run `npm run lint` and `npm run format:check`**
  Expected: no new errors.
- [x] **Step 3: Commit**
  ```bash
  git add pages/index.js
  git commit -m "fix(home): move Featured Work directly below the showreel"
  ```

---

### Task 1b: Footer contact CTA — left-align, smaller font

(Added per user direction 2026-12-04: band must sit above the footer nav — already true structurally in `Footer.js` today — with smaller type and left-aligned text instead of the current large centered treatment.)

**Files:**
- Modify: `components/Footer/Footer.module.scss:12-18` (`.band`), `:20-36` (`.bandHeading`)

- [x] **Step 1: Set `.band`'s `text-align` to `left`** (was `center`).
- [x] **Step 2: Reduce `.bandHeading`'s `font-size`** from `clamp(2.5rem, 9vw, 6rem)` to roughly half, e.g. `clamp(1.5rem, 4.5vw, 3rem)` — default value, adjustable later per user direction.
- [x] **Step 3: Run `npm run lint:styles`**
  Expected: no errors.
- [x] **Step 4: Commit**
  ```bash
  git add components/Footer/Footer.module.scss
  git commit -m "fix(Footer): left-align contact CTA band, smaller heading size"
  ```

---

### Task 2: Remove the dead HomeCTA component

**Files:**
- Delete: `components/HomeCTA/HomeCTA.js`, `components/HomeCTA/HomeCTA.module.scss`, `components/HomeCTA/index.js`
- Modify: `components/index.js` (drop the `export { HomeCTA } from './HomeCTA';` line)

**Interfaces:**
- None — confirmed unused by `pages/index.js` already rendering `Footer`'s own `#contact` band (see `components/Footer/Footer.js:16-30`); grep for `HomeCTA` turns up only its own files and the `components/index.js` export before this task.

- [x] **Step 1: Grep to reconfirm no remaining import** of `HomeCTA` outside its own folder and `components/index.js`.
  Run: `grep -rn "HomeCTA" --include="*.js" . | grep -v node_modules | grep -v .next`
  Expected: only `components/HomeCTA/*` and the `components/index.js` export line.
- [x] **Step 2: Delete the `components/HomeCTA/` directory and remove its export from `components/index.js`.**
- [x] **Step 3: Run `npm run lint`**
  Expected: no "unused export" / import errors.
- [x] **Step 4: Commit**
  ```bash
  git add -A components/HomeCTA components/index.js
  git commit -m "fix(home): delete HomeCTA, superseded by Footer's contact band"
  ```

---

### Task 3: Enlarge the Featured Work hover preview

**Files:**
- Modify: `components/HomeFeaturedWork/HomeFeaturedWork.module.scss` — the `.preview` rule's width/height (or aspect-ratio) values.
- Modify: `components/HomeFeaturedWork/HomeFeaturedWork.js:73-74` — the `target.x`/`target.y` cursor offset constants, re-tuned to the new size (keep them as named-in-place numbers, same style as today; no new constant needed).

**Interfaces:**
- Consumes: nothing new — same `FOLLOW_QUERY`, `LERP`, `ready`/`active` state already in the file.
- Produces: nothing new — no other task depends on the preview's exact size.

- [x] **Step 1: Increase `.preview`'s size in `HomeFeaturedWork.module.scss`** — a meaningfully larger footprint than today's (the client said "significantly larger and more visually impactful"); pick a value and clamp it with `vw`/`clamp()` consistent with this file's existing fluid-sizing style (see `_css-variables.scss`'s `fluid-size()` pattern used elsewhere) so it doesn't overflow small viewports.
- [x] **Step 2: Re-tune the `target.x`/`target.y` offset** in the `onMove` handler so the enlarged preview stays fully on-screen beside the cursor at common viewport widths (1280–1920px) — same technique as today (a fixed pixel offset), just re-measured for the new size.
- [x] **Step 3: Run `npm run lint:styles` and `npm run lint`**
  Expected: no new errors.
- [ ] **Step 4: Manual check once the user runs their own dev server:** hover each list item at 1280px, 1440px, and 1920px wide — the preview must stay fully inside the viewport and the morph-to-`ProjectViewer` entrance (click a list item) must still animate from the preview's live position, unchanged from today's behavior.
- [x] **Step 5: Commit**
  ```bash
  git add components/HomeFeaturedWork/HomeFeaturedWork.js components/HomeFeaturedWork/HomeFeaturedWork.module.scss
  git commit -m "fix(HomeFeaturedWork): enlarge hover preview"
  ```

---

### Task 4: Marquee nav — brand typeface, no animated background

**Files:**
- Modify: `components/HomeExplore/HomeExplore.js` — drop the `<Image>` background (`bg`/`bgImage`/`bgGradient`) and the scrolling `marquee`/`marqueeTrack`/`marqueeText()` helper entirely; keep the `<li>`/`<Link>` structure and `label`/`description` spans.
- Modify: `components/HomeExplore/HomeExplore.module.scss` — remove `.bg`/`.bgImage`/`.bgGradient`/`.marquee`/`.marqueeTrack` rules; set `.label` to `var(--wpe--font-family--display)` (StretchPro) with increased `letter-spacing` (elongated lettering, same idea as `Footer.module.scss`'s `.bandWordmark` / `HomeCTA`'s stretched-E — but here applied as tracking, not doubled letters) and a simple hover effect (e.g. an underline/color shift using `$c-accent`, no transform/scroll animation).

**Interfaces:**
- Consumes: nothing new — same `PATHS` array, `useT()`.
- Produces: nothing new.

- [x] **Step 1: Remove the background image and marquee-text JSX** from the `<Link>` in `HomeExplore.js` (the `<span className={cx('bg')}>...</span>` and `<span className={cx('marquee')}>...</span>` blocks, plus the now-unused `marqueeText()` function and the `Image` import if nothing else in the file uses it).
- [x] **Step 2: Update `HomeExplore.module.scss`**: delete the now-dead `.bg`/`.bgImage`/`.bgGradient`/`.marquee`/`.marqueeTrack` rules; set `.label` to the display font family with wide `letter-spacing` (e.g. `0.08em`–`0.12em`, pick a value and eyeball it against the existing `.bandWordmark` tracking in `Footer.module.scss` for consistency); add a `.link:hover .label` / `.link:focus-visible .label` rule using `$c-accent` for color (plain color transition, no translate/scale) — gate anything beyond color under the same `(hover: hover) and (pointer: fine)` media query pattern `HomeFeaturedWork.js`'s `FOLLOW_QUERY` uses, so touch devices get a static, fully-legible label with no stuck hover state.
- [x] **Step 3: Run `npm run lint` and `npm run lint:styles`**
  Expected: no unused-import or unused-selector warnings for the removed `Image`/marquee code.
- [ ] **Step 4: Manual check once the user runs their own dev server:** on a touch device/emulated touch, confirm the label never gets stuck in a hover-color state after a tap.
- [x] **Step 5: Commit**
  ```bash
  git add components/HomeExplore/HomeExplore.js components/HomeExplore/HomeExplore.module.scss
  git commit -m "fix(HomeExplore): drop animated backgrounds, use brand typeface + simple hover"
  ```

---

### Task 5: Backend — `_work_commissioned` field

**Files:**
- Modify (repo `rectangulo-headless-theme`, local path `/mnt/c/Users/Constantin/dev/wp-env/themes/rectangulo-headless-theme/inc/register-work-fields.php`):
  - `register_post_meta()` call block (~line 78-102): add `register_post_meta( 'work', '_work_commissioned', $cs_work_meta_args );` — but `type` must be `boolean`, not the shared string args, so build a second args array (`$cs_work_bool_meta_args`, same `show_in_rest`/`single`/`auth_callback`, `type => 'boolean'`) rather than reusing `$cs_work_meta_args`.
  - `graphql_register_types` action (~line 164-174, next to `workFeatured`): add a `workCommissioned` field, same shape as `workFeatured`.
  - Metabox `metafields` array (~line 363-368, next to the `Featured` checkbox): add a `Commissioned` checkbox entry with `'id' => '_work_commissioned'`.

**Interfaces:**
- Produces: GraphQL field `Work.workCommissioned: Boolean` (unset/false = original production, by the Review Focus default), consumed by Task 6's `works` queries.

- [x] **Step 1: Add the boolean meta registration** — new `$cs_work_bool_meta_args` array (copy `$cs_work_meta_args`, override `'type' => 'boolean'`), then `register_post_meta( 'work', '_work_commissioned', $cs_work_bool_meta_args );` inside the existing `init` action.
- [x] **Step 2: Add the `workCommissioned` GraphQL field**, mirroring `workFeatured`'s `register_graphql_field('Work', 'workFeatured', ...)` block exactly but with `_work_commissioned` as the meta key and a description like "Whether this work is client-commissioned (vs. an original production)."
- [x] **Step 3: Add the metabox checkbox** — a new array entry in the `Work Details` metabox's `metafields`, `array( 'label' => esc_html__( 'Commissioned', 'rectangulo' ), 'id' => '_work_commissioned', 'type' => 'checkbox' )`, placed next to the existing `Featured` entry.
- [x] **Step 4: Run `php -l` on the modified file**
  Run: `php -l inc/register-work-fields.php` (from the theme repo root)
  Expected: `No syntax errors detected`.
- [x] **Step 5: Commit** (in the `rectangulo-headless-theme` repo)
  ```bash
  git add inc/register-work-fields.php
  git commit -m "feat(work): add _work_commissioned field for Work/Projects split"
  ```

---

### Task 6: Work page — commissioned/commercial productions

**Files:**
- Modify: whichever fragment currently feeds `WorkFilmstrip`/`ProjectViewer`/`HomeFeaturedWork` with Work fields (`components/HomeFeaturedWork/HomeFeaturedWork.js`'s `fragments.entry`, and/or `components/WorkItemMedia/WorkItemMedia.js`'s `fragments.entry` — read both first to see which one every page's `worksQuery` actually spreads) — add `workCommissioned` to the field list.
- Create: `pages/work.js` — copy `pages/projects.js`'s structure (chrome query + separate `worksQuery`, `Header`/`Main`/`Footer`), but: (a) its own `worksQuery` requests `workCommissioned`, (b) filters client-side to `works.filter((w) => w.workCommissioned)` before passing to `WorkFilmstrip`, (c) `SEO` title `{ es: 'Trabajo', en: 'Work' }`.
- Create: `pages/work.module.scss` — copy `pages/projects.module.scss`'s `.viewAll` rule verbatim (same "view all" link styling); adjust only if `work-archives` needs a dedicated link (see Step 3).
- Modify: `pages/projects.js` — remove the `WorkFilmstrip` import/usage and the `works`/`worksQuery` it no longer needs once Task 7 replaces this page's content (coordinate with Task 7 — do this removal as part of Task 7's Step 1, not here, to avoid a broken intermediate page; this task only adds `pages/work.js`).
- Modify: the primary nav source (`constants/menus.js` or the WP menu itself, whichever actually drives `NavigationMenu` — read `components/NavigationMenu/NavigationMenu.js` first) to add a "Work" entry pointing at `/work`, alongside "Projects".

**Interfaces:**
- Consumes: `Work.workCommissioned` (Task 5), `WorkFilmstrip` (unchanged — same `works` prop shape it already takes in `pages/projects.js`).
- Produces: route `/work`, used by Task 6's own nav entry and by nothing else in this plan.

- [x] **Step 1: Read both candidate fragments** (`HomeFeaturedWork.fragments.entry`, `WorkItemMedia.fragments.entry`) to find the one `pages/projects.js`'s `worksQuery` spreads via `...WorkMediaFragment`, and add `workCommissioned` to it.
- [x] **Step 2: Create `pages/work.js`**, adapted from `pages/projects.js` per the Files description above.
- [x] **Step 3: Create `pages/work.module.scss`** with the `.viewAll` rule copied from `pages/projects.module.scss`.
- [x] **Step 4: Add the nav entry** for `/work` next to `/projects` wherever that list lives.
- [x] **Step 5: Run `npm run lint` and `npm run lint:styles`**
  Expected: no errors.
- [ ] **Step 6: Manual check once the user runs their own dev server and the backend field exists:** `/work` loads, shows only works with the checkbox checked, `WorkFilmstrip`'s existing slider/filter/pin behavior is unchanged, and the empty-state message shows correctly when nothing is tagged yet.
- [x] **Step 7: Commit**
  ```bash
  git add pages/work.js pages/work.module.scss components/NavigationMenu components/HomeFeaturedWork/HomeFeaturedWork.js components/WorkItemMedia/WorkItemMedia.js constants/menus.js
  git commit -m "feat(work): add Work page for commissioned/commercial productions"
  ```
  (adjust the file list to whatever Step 1 and Step 4 actually touched)

---

### Task 7: Projects page — poster grid for original productions

**Files:**
- Modify: `pages/projects.js` — remove `WorkFilmstrip`/`ServicesCTA`/the "view all" link to `/project-archives`; filter `works` to `works.filter((w) => !w.workCommissioned)`; render `PortfolioGrid` (reused as-is) with that filtered list, wired so each card click opens `ProjectViewer` instead of navigating (currently `PortfolioGrid` only `<Link>`s to `/work/[slug]` — needs an `onOpen`-style prop added, same pattern `WorkFilmstrip`'s `Tile`/`onOpen` already uses, so this page can own `viewing`/`sourceRect`/`openKey` state and render `<ProjectViewer>` the same way `HomeFeaturedWork`/`WorkFilmstrip` do).
- Modify: `components/PortfolioGrid/PortfolioGrid.js` — accept an optional `onOpen(index, rect)` prop; when provided, each card's `<Link>` becomes a `<button onClick={...}>` that calls `onOpen` with the clicked card's index and `getBoundingClientRect()` (mirroring `WorkFilmstrip.js`'s `Tile`'s `onOpen` button exactly), falling back to the current `<Link>` behavior when `onOpen` is omitted (so `project-archives.js`'s current plain-grid use keeps working unchanged).
- Modify: `pages/projects.module.scss` — drop now-unused rules (`.viewAll` etc. that only served the removed filmstrip layout), keep whatever `PortfolioGrid` needs (it has its own module).

**Interfaces:**
- Consumes: `PortfolioGrid` (modified to take optional `onOpen`), `ProjectViewer` (unchanged), `Work.workCommissioned` (Task 5).
- Produces: `PortfolioGrid`'s new `onOpen` prop, available to `project-archives.js` too if it's ever given the same treatment (out of scope here — it keeps its current plain-grid behavior since `onOpen` is optional).

- [x] **Step 1: Add the optional `onOpen` prop to `PortfolioGrid.js`**: when present, swap the card's `<Link href={href}>` for a `<button type="button" onClick={(e) => onOpen(index, e.currentTarget.getBoundingClientRect())}>` containing the same `card` JSX; `index` is the array index already available in the existing `.map()`.
- [x] **Step 2: Rewrite `pages/projects.js`**: keep the chrome query; change `worksQuery` to request whatever `PortfolioGrid` needs plus `workCommissioned`; filter to `!w.workCommissioned`; add `viewing`/`sourceRect`/`openKey` state (same three `useState` calls as `HomeFeaturedWork.js:27-47`); render `<PortfolioGrid works={filtered} onOpen={(i, rect) => { setSourceRect(rect); setOpenKey((k) => k + 1); setViewing(i); }} />` then `<ProjectViewer work={viewing != null ? filtered[viewing] : null} sourceRect={sourceRect} openKey={openKey} onClose={() => setViewing(null)} onPrev={...} onNext={...} />`, following `HomeFeaturedWork.js`'s exact `onPrev`/`onNext` guard pattern (lines 180-181).
- [x] **Step 3: Trim `pages/projects.module.scss`** of rules only the removed filmstrip layout used.
- [x] **Step 4: Run `npm run lint` and `npm run lint:styles`**
  Expected: no errors; no unused-selector warnings in `projects.module.scss`.
- [ ] **Step 5: Manual check once the user runs their own dev server:** `/projects` shows a poster grid of only non-commissioned works, clicking a poster opens `ProjectViewer` with the morph-from-poster entrance (not a page navigation), prev/next inside the overlay steps through the filtered list, and `/project-archives` (untouched aside from `PortfolioGrid`'s new optional prop) still behaves exactly as before.
- [x] **Step 6: Commit**
  ```bash
  git add pages/projects.js pages/projects.module.scss components/PortfolioGrid/PortfolioGrid.js
  git commit -m "feat(projects): poster grid for original productions, opens in ProjectViewer"
  ```

---

### Task 8: Site-wide red background

**Files:**
- Modify: `styles/_css-variables.scss:47,53,58` — `--wpe--main--background-color`, `--wpe--header--background-color`, `--wpe--footer--background-color`.

**Interfaces:**
- None — pure token repoint; every component already reads background color through these three variables (per `_tokens.scss`'s own comment on `$c-base`), so no component file changes.

- [x] **Step 1: Repoint the three background variables** to `var(--wpe--color--accent--dark)` (`#9a0a00`, the darkest approved shade — see Global Constraints/Review Focus on why not the brighter two) instead of `var(--wpe--color--black)` / `#000`.
- [x] **Step 2: Run `npm run lint:styles`**
  Expected: no errors (pure value change, no new selectors).
- [ ] **Step 3: Manual check once the user runs their own dev server:** confirm white text (`--wpe--color--title`/`--wpe--color--white`) and the brighter accent red (links/hover, `--wpe--color--accent`) both still read clearly against the new red background on Header, Main, and Footer; confirm the `.grain` overlay (used on `HomeExplore`, `Footer`, etc.) is still visible and not washed out by the new background.
- [x] **Step 4: Commit**
  ```bash
  git add styles/_css-variables.scss
  git commit -m "feat(theme): red background site-wide per client visual identity sign-off"
  ```

---

### Task 9: Responsive pass

**Files:**
- No file is pre-determined — this task's own findings decide which files need touching. Likely candidates based on what changed above: `components/WorkFilmstrip/WorkFilmstrip.module.scss`, `components/WorkFilters/WorkFilters.module.scss`, `components/NavigationMenu/NavigationMenu.module.scss`, `pages/work.module.scss`, `pages/projects.module.scss`, `components/PortfolioGrid/PortfolioGrid.module.scss`, `components/HomeExplore/HomeExplore.module.scss`, `components/HomeFeaturedWork/HomeFeaturedWork.module.scss`.

**Interfaces:**
- None — this task only touches breakpoint/media-query rules in files already modified by Tasks 1-8; no new props or exports.

This task cannot be completed from this session alone — static checks give no signal on actual rendered layout, and running the dev server here is out of scope for this session (see Global Constraints). Treat it as a manual QA pass the user runs after the above tasks land:

- [ ] **Step 1: User runs `npm run dev` locally** and opens `/`, `/work`, `/projects`, `/project-archives` at desktop (≥1024px), tablet (~768px), and mobile (~390px) widths.
- [ ] **Step 2: Check each interaction touched by Tasks 1-8 specifically** (not a full site audit): `WorkFilmstrip`'s filters/pin-scroll on `/work`, the new `PortfolioGrid` poster-click-to-overlay on `/projects`, `HomeExplore`'s new hover label, `HomeFeaturedWork`'s enlarged preview, and overall red-background contrast — at each of the three widths.
- [ ] **Step 3: File any breakage found as follow-up fixes** (new tasks, not retrofitted into this plan) — report back here with specifics (width, page, what broke) so they can be triaged individually.

---

## Self-Review

1. **Spec coverage:** Showreel (no task, approved as-is) · Featured Work (Tasks 1, 3) · Marquee nav (Task 4) · Contact CTA (Task 2 — already landed per git history, this just removes the now-dead leftover) · Work page (Task 6) · Projects page (Task 7) · WordPress backend field (Task 5) · Visual identity (Task 8) · Responsive pass (Task 9). All nine rows covered.
2. **Step scan:** steps carry exact file paths, line ranges, and either a concrete value (the dark accent shade, the checkbox id) or an explicit "pick a value and eyeball against X" where the brief itself leaves the number open (preview size, letter-spacing) — those are genuinely the implementer's visual call, not a gap.
3. **Type consistency:** `workCommissioned` (Boolean) named identically in Task 5 (GraphQL field), Task 6 (fragment + filter), Task 7 (filter) — checked.
4. **Review Focus:** all four listed items map to a task (unset-default → Tasks 2/6; empty states → 6/7; reduced-motion/touch → 4; contrast → 8).
5. **Proportion:** 9 tasks for a 9-row brief, each scoped to one commit — proportionate.

---

Plan complete and saved to `docs/superpowers/plans/2026-12-04-client-revision-03.md`.
