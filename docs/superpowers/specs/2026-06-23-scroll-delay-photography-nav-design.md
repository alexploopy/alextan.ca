# Scroll Delay + Photography Page + Nav Compression — Design Spec

**Date:** 2026-06-23
**Status:** Approved (design phase)
**Builds on:** 2026-06-22-scroll-transition-design.md, 2026-06-22-personal-website-design.md

## Overview

Three independent changes to the existing Eleventy site:

1. **Scroll delay** — prevent a hard/fast scroll from instantly teleporting to the
   next page; require a deliberate scroll while resting at the edge.
2. **Photography page** — a new responsive-grid gallery nav section.
3. **Nav compression** — reduce vertical spacing between left-nav items.

## 1. Scroll delay ("pause at edge, then deliberate scroll")

Rework `src/js/scroll-nav.js` to treat wheel input as gestures (event streams
separated by short idle gaps) instead of a single running accumulator.

**Behavior:**
- The gesture (and momentum) that carries the user to an edge is **ignored** —
  no navigation results from the arriving fling.
- Navigation only **arms** when the user is already resting at the edge AND
  begins a **fresh** gesture (after a gap ≥ `GESTURE_GAP_MS`).
- Each wheel event contributes a **capped** amount (`MAX_STEP`), so one large
  delta cannot exceed the threshold instantly.
- When an armed gesture's accumulated (capped) delta reaches `THRESHOLD`,
  navigation fires after `NAV_DELAY_MS`, guarded so it fires once.
- Leaving the edge resets the accumulator and arm state.

**Algorithm (per `wheel` event):**
1. `now = e.timeStamp`; `newGesture = (now - lastTs) > GESTURE_GAP_MS`; update `lastTs`.
2. Determine the relevant edge for the wheel direction:
   `edge = (deltaY > 0 && nextUrl && atBottom) || (deltaY < 0 && prevUrl && atTop)`.
3. If not at the relevant edge: `accum = 0; armed = false; restingAtEdge = false`; return.
4. If `newGesture`: `armed = restingAtEdge` (deliberate only if we were already
   resting here before this gesture); `accum = 0`.
5. `restingAtEdge = true`.
6. If `armed`: `accum += min(abs(deltaY), MAX_STEP)`; if `accum >= THRESHOLD` and
   no pending navigation, `setTimeout(() => go(targetUrl), NAV_DELAY_MS)`.

`go()` keeps the existing single-fire `navigating` guard and uses
`window.location.assign` (so the `@view-transition` crossfade still applies).

**Consequence (intended):** on short pages (already at the edge on load,
`restingAtEdge` initially false), the first gesture is treated as an arrival and
ignored; a deliberate second scroll navigates. This reinforces "no instant
teleport."

**Constants (tunable, top of file):** `EDGE_PX = 2`, `GESTURE_GAP_MS = 150`,
`MAX_STEP = 40`, `THRESHOLD = 80`, `NAV_DELAY_MS = 200`.

Desktop-only guard (`matchMedia('(pointer: fine)')`) is unchanged.

## 2. Photography page

A new nav section displaying a responsive grid of photos.

**Nav order (updated):** about · experiences · projects · awards · people ·
**photography** · quotes. (`photography` inserted before `quotes` in
`src/_data/site.js`.)

**Components:**
- `src/_data/photography.json` — array of `{ src, alt }`. `src` is a root-relative
  image path (e.g. `/img/photography/photo-1.svg`); `alt` is descriptive text.
- `src/photography.njk` — `layout: base.njk`, `active: photography`,
  `title: Photography`. Renders a `<div class="photo-grid">` of
  `<a class="photo" href="{{ p.src | url }}" target="_blank" rel="noopener">
  <img src="{{ p.src | url }}" alt="{{ p.alt }}" loading="lazy"></a>`.
- `src/img/photography/` — seed placeholder images (lightweight SVGs the user
  replaces with real photos). `.eleventy.js` gains
  `eleventyConfig.addPassthroughCopy("src/img");`.

**Styling** (`src/css/style.css`):
- `.photo-grid`: CSS grid, `grid-template-columns: repeat(auto-fill,
  minmax(150px, 1fr))`, `gap: 0.5rem`, top margin.
- `.photo img`: `width: 100%`, `aspect-ratio: 1 / 1`, `object-fit: cover`,
  `display: block`; subtle opacity hover. `.photo` has no underline.

**Scroll integration:** photography is a main nav page, so the existing
`scrollNav` filter computes its next/prev automatically (people ↔ photography ↔
quotes). No detail pages.

## 3. Nav compression

In `src/css/style.css`, reduce the gap between nav items:
- `.sidebar li { margin: 0 0 0.1rem; }` (was `0 0 0.35rem`).
- Mobile nav gap tightened: `.sidebar ul { gap: 0.5rem 1.1rem; }` (was
  `0.75rem 1.1rem`) — horizontal gap unchanged, vertical tightened.

## Non-goals (YAGNI)

- No lightbox/modal viewer (click opens the image in a new tab).
- No image optimization pipeline; real photos are added as-is.
- No EXIF/captions on the grid (alt text only) — caption support can come later.
- No change to touch behavior.

## Testing

Build-output assertions (no JS test runner — consistent with the project):
- `/photography/` exists; contains `photo-grid` and at least one `<img`.
- `photography` appears in the nav of built pages; `people` page
  `data-scroll-next="/photography/"` and `quotes` page
  `data-scroll-prev="/photography/"`.
- `_site/img/photography/` images copied through.
- `.photo-grid` present in built CSS; `.sidebar li` margin reduced.
- `scroll-nav.js` contains the gesture constants (`GESTURE_GAP_MS`, `MAX_STEP`).

Headless behavioral checks:
- A single large `wheel` event at the edge does **not** navigate (arrival
  gesture ignored).
- After a settle gap, a deliberate gesture exceeding the threshold navigates
  (hash-capture method as in the prior plan).

Visual check: nav is visibly tighter; photography grid renders thumbnails.

## Future extensions (not built now)

- Lightbox viewer; per-photo captions; responsive `srcset`; album grouping.
