# Image standardization: WebP-everywhere (source cap + build variants)

> **Revision (2026-06-23):** the policy is now **WebP everywhere** — both the
> committed source files and the delivered variants are WebP. This supersedes
> the original "keep original format / delivery-only conversion" design below;
> the contradicting passages have been updated to match. AVIF and the
> original-format fallback were dropped; the pre-commit hook converts any
> staged raster to `.webp` (replacing `lint-staged`).


## Goal

Keep the site fast by enforcing image standards automatically:

1. **Physical (pixel) size capped** — no image source exceeds a max longest edge.
2. **Disk size capped** — each image source stays under a byte budget.
3. **Aggressive compression** — applied automatically, no manual step.
4. **Enforced on add** — happens when a new image is committed, not by memory.
5. **Fast delivery** — modern responsive formats served to browsers.

## Architecture

Two layers with one shared config:

- **Source cap (pre-commit hook):** converts staged raster images to optimized
  `.webp`, capping dimensions, stripping metadata, and enforcing the byte
  budget. Non-webp originals (`.jpg/.jpeg/.png`) are replaced by a sibling
  `.webp`; already-webp sources are optimized in place. What lands in the repo
  is always an in-budget `.webp`.
- **Delivery (build-time):** `@11ty/eleventy-img` rewrites `<img>` in the built
  HTML into responsive **WebP-only** variants (no AVIF, no original fallback).
  Sources are untouched by the build.

Because sources are converted to `.webp`, references (`photography.json`,
markdown `logo:` / `![](…)`) must point at `.webp` — the hook guarantees the
files exist; the references were migrated in the backfill.

## Shared config — `image.config.js`

Single source of truth, imported by both the hook script and `.eleventy.js`:

```js
module.exports = {
  MAX_EDGE: 1600,        // px, longest edge for source cap
  MAX_KB: 300,           // source byte budget
  QUALITY_FLOOR: 40,     // floor before shrinking edge
  QUALITY_STEP: 8,       // quality decrement per pass
  EDGE_SHRINK: 0.85,     // edge multiplier at the quality floor
  MIN_EDGE: 600,         // hard edge floor
  // delivery (WebP-only)
  WIDTHS: [400, 800, 1200, 1600],
  WEBP_QUALITY: 76,
  RASTER_EXT: [".jpg", ".jpeg", ".png", ".webp"],
};
```

## Component 1 — commit-time image tool (`scripts/precommit-images.js`)

A single script, run by `.husky/pre-commit` (`prepare: "husky"` installs the
hook on `npm install`). It does everything for the committed source files —
compression, conversion, and reference rewriting — and is **soft**: per-file
problems are reported but never block the commit (`main().catch` swallows
unexpected errors).

**Step 1 — compress + convert staged images** (`sharp`). For each staged raster
(`git diff --cached`, filtered by `RASTER_EXT`):

1. **Idempotency:** an already-`.webp` file within `MAX_EDGE` *and* `MAX_KB` is
   left untouched — never re-degrade.
2. Else downscale to `MAX_EDGE` (no upscaling), encode to WebP at
   `WEBP_QUALITY`, strip metadata.
3. **Budget enforcement:** if still over `MAX_KB`, step quality down by
   `QUALITY_STEP`; at `QUALITY_FLOOR`, step the edge down by `EDGE_SHRINK` until
   under budget or `MIN_EDGE`.
4. Write atomically (temp → rename). When converting a non-webp original, write
   the sibling `.webp` and delete the original.
5. Re-stage: `git rm --cached` the original + `git add` the `.webp` (or re-add
   an in-place optimized `.webp`). A staged raster already gone from disk is
   skipped (handled deletion). SVGs are never matched.

**Step 2 — rewrite staged references** to `.webp`. For each `/img/<x>.{jpg,jpeg,
png}` reference in a staged `content/**/*.{md,njk,json}` or `src/**/*.njk` file
(excluding `README.md`; nunjucks `{# … #}` comments skipped):

- **Before:** only rewrite when `<x>.webp` already exists on disk (under
  `content/img/` or `src/img/`) — a dangling/typo'd reference is left as-is,
  never silently invented.
- **After:** re-read the saved file and confirm each rewritten reference
  resolves; a file that fails verification is not staged. Changed files are
  re-staged.

Running step 1 before step 2 guarantees the `.webp` exists on disk before its
references are repointed.

## Component 2 — build-time responsive variants (`.eleventy.js`)

- `@11ty/eleventy-img`'s `eleventyImageTransformPlugin`, configured
  `formats: ["webp"]` (WebP-only), `widths: WIDTHS` (+ `"auto"`),
  `sharpWebpOptions.quality`, and a default `sizes` attribute.
- It processes `<img>` tags in output HTML whose `src` resolves to local image
  files (the passthrough-copied `/img/...` assets), emitting `<picture>` with
  hashed responsive variants into `_site`. Sources are untouched.
- Image sources live under `content/img/`, organized by where they're used
  (`experiences/logos/`, `experiences/<company>/`, `projects/<project>/`,
  `photography/`, `site/`), so on-disk paths mirror their `/img/...` URLs (a
  single `content/img` → `img` passthrough). This is the layer that adds
  responsive sizes; it does **not** change the repo.
- `svgShortCircuit: true` leaves SVG vector logos unrasterized.
- Non-webp images still build fine here (the plugin reads them and outputs
  webp) — so a not-yet-committed `.jpg` never breaks the build. A *missing*
  image is still a fatal `@11ty/eleventy-img` error (inherent to the plugin).

## Backfill (one-off, done)

Existing rasters under `content/img/` were converted to `.webp` and all
references (`photography.json`, markdown `logo:` / `![](…)`) migrated. The tree
was later reorganized by usage (`experiences/<company>/`, `experiences/logos/`,
`photography/`, `site/`). New images are handled automatically by Component 1
on commit.

## Out of scope

- No CDN / external image service.
- SVG optimization (SVGO) is optional and not included unless requested.
- No build/commit gate that fails on non-webp references (intentionally soft).

## Verification

- The commit tool converts each staged source to a `.webp` under 300 KB and
  ≤1600px; an already-optimized `.webp` is skipped (idempotent).
- A test commit of an oversized non-webp image shows it converted, the original
  deleted, the `.webp` re-staged, and its references rewritten.
- A `.jpeg` reference still builds (eleventy-img outputs webp); the build never
  fails for being non-webp.
- `npm run build` builds clean; an experience `<img>` becomes a responsive WebP
  `<picture>` in `_site`; no `.avif`/`.jpeg` variants emitted.
- Every `/img/...` reference in built HTML resolves and is `.webp` (or `.svg`).
- SVG logos remain `<img>`/unchanged.
