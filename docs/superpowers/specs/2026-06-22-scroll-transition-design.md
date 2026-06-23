# Scroll-to-Next-Page Transition — Design Spec

**Date:** 2026-06-22
**Status:** Approved (design phase)
**Builds on:** 2026-06-22-personal-website-design.md

## Overview

Add a "scroll to transition to the next page" interaction to the existing
Eleventy site, plus a minimal animated chevron indicating that scrolling can
advance to the next page. Desktop only; touch devices keep normal scrolling.

## Goals

- Overscrolling past the bottom of a page navigates to the next page; over-
  scrolling past the top navigates to the previous page.
- A minimal animated downward chevron signals when a next page exists.
- Smooth crossfade between pages where the browser supports it.
- Graceful degradation: works without JS (chevron is a real link), respects
  reduced-motion, and is disabled on touch devices.

## Non-goals (YAGNI)

- No single-page-app rewrite or scroll-snap container.
- No mobile/touch scroll-transition.
- No custom JS transition animation (rely on CSS View Transitions + existing
  fade-in).
- No "next item label" text under the chevron (chevron only).

## Traversal model

A render-time Eleventy filter `scrollNav` (defined in `.eleventy.js`, invoked
from the base layout) assigns every page a `scrollNav` object. (A filter is used
rather than `eleventyComputed` because `collections` is not fully populated
during the computed-data phase, which broke detail-page traversal.)

```
scrollNav = { next: <root-relative URL or "">, prev: <root-relative URL or ""> }
```

Empty string means "no target" (a stop). Rules:

- **Main nav pages** — pages whose `page.url` is one of `site.nav[*].url`
  (`/`, `/experiences/`, `/projects/`, `/awards/`, `/people/`, `/quotes/`):
  - `prev` = previous nav url, or `""` if first (`/`).
  - `next` = next nav url, or `""` if last (`/quotes/`).
  - **Stops at both ends** (no wrap-around).
- **Detail pages** — pages NOT in the nav urls, identified by their section via
  the `active` field (`experiences` or `projects`). Position is computed within
  `collections[active]` in **display order (newest-first = collection reversed)**:
  - `prev` = previous item's url, or the section list url (`/<active>/`) if it is
    the first item.
  - `next` = next item's url, or the section list url if it is the last item.
- **Pages with no url** (awards items have `permalink: false`) get
  `{ next: "", prev: "" }` and never render.

All URLs produced are root-relative; templates apply the `| url` filter so the
`pathPrefix` is respected.

## Components

### 1. Filter — `scrollNav` in `.eleventy.js`

`eleventyConfig.addFilter("scrollNav", (url, collections, active, nav) => ({ next, prev }))`
implementing the traversal model above. Invoked from the base layout as
`{% set scrollNav = page.url | scrollNav(collections, active, site.nav) %}`,
where `collections` is fully built at render time.

### 2. Base layout — `src/_includes/base.njk` (modified)

- Add data attributes to `<body>`:
  `data-scroll-next="{{ scrollNav.next | url }}"` and
  `data-scroll-prev="{{ scrollNav.prev | url }}"` (rendered empty when none).
- Render the chevron indicator only when `scrollNav.next` is set:
  an `<a class="scroll-indicator" href="{{ scrollNav.next | url }}"
  aria-label="Next page">` containing an inline SVG chevron.
- Load the script before `</body>`:
  `<script src="{{ '/js/scroll-nav.js' | url }}" defer></script>`.

### 3. Behavior script — `src/js/scroll-nav.js`

- No-op unless `matchMedia('(pointer: fine)').matches` (desktop/mouse only).
- Reads `document.body.dataset.scrollNext` / `scrollPrev`.
- Listens for `wheel`:
  - At page bottom (`scrollY + innerHeight >= scrollHeight - EDGE_PX`) with
    `deltaY > 0`: accumulate overscroll delta; when it exceeds `THRESHOLD`,
    navigate to `next` (if non-empty).
  - At page top (`scrollY <= EDGE_PX`) with `deltaY < 0`: accumulate; when it
    exceeds `THRESHOLD`, navigate to `prev` (if non-empty).
  - Reset the accumulator when not overscrolling, and apply a navigation
    cooldown so one inertia fling cannot trigger twice.
- Constants (tunable): `EDGE_PX = 2`, `THRESHOLD = 120` (accumulated px),
  accumulator reset after `200ms` of no qualifying wheel events.
- Navigation uses `window.location.assign(target)` (a normal navigation, so the
  CSS `@view-transition` crossfade applies where supported).

### 4. Styling — `src/css/style.css` (modified)

- `.scroll-indicator`: fixed, bottom-center, muted color, ~24px chevron, gentle
  vertical bounce animation; subtle hover (full color).
- Hide on touch / coarse pointer: `@media (hover: none), (pointer: coarse) {
  .scroll-indicator { display: none } }`.
- `@view-transition { navigation: auto; }` for cross-document crossfade.
- Under `@media (prefers-reduced-motion: reduce)`: disable the bounce animation
  (chevron static) — view transitions are already suppressed by the UA under
  reduced motion.

### 5. Config — `.eleventy.js` (modified)

Add `eleventyConfig.addPassthroughCopy("src/js");` so the script is copied to
`_site/js/`.

## Data flow

1. At render time, the `scrollNav` filter computes `{next, prev}` per page.
2. `base.njk` writes them to `<body>` data attributes and conditionally renders
   the chevron link.
3. At runtime, `scroll-nav.js` (desktop only) reads the data attributes and
   navigates on qualifying overscroll.
4. The browser applies the `@view-transition` crossfade on navigation; otherwise
   the destination page's existing `.layout` fade-in plays.

## Edge cases

- **Short pages** (no scrollbar): top and bottom coincide; an intentional wheel
  gesture past `THRESHOLD` still triggers `next` (down) or `prev` (up).
- **Stops** (`about` up, `quotes` down): empty target → no navigation, no chevron
  for `quotes`' `next`.
- **Awards detail**: none exist (`permalink: false`), so no detail traversal there;
  the awards list participates as a normal nav page.
- **JS disabled**: chevron still navigates (it is an anchor); overscroll does
  nothing.
- **Double-fire**: cooldown + accumulator reset prevent repeat navigation from a
  single fling.

## Testing

Build-output assertions (no JS test runner — consistent with the project):

- `scroll-nav.js` is copied to `_site/js/scroll-nav.js`.
- Home (`/`): `data-scroll-prev=""` and `data-scroll-next="/experiences/"`;
  chevron present.
- Quotes (`/quotes/`): `data-scroll-next=""`; **no** `.scroll-indicator` rendered.
- An experiences detail page: `data-scroll-*` point to sibling item urls or the
  `/experiences/` list at the boundaries.
- `@view-transition` and `.scroll-indicator` present in built CSS.

Manual/headless check: on desktop, overscrolling past the bottom of `/` lands on
`/experiences/`; the chevron is visible and clickable.

## Future extensions (not built now)

- Optional next-page label under the chevron.
- Touch-device support with a tuned swipe threshold.
- Keyboard PageUp/PageDown shortcuts.
