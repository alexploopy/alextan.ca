# Image standardization: source cap + build-time modern variants

## Goal

Keep the site fast by enforcing image standards automatically:

1. **Physical (pixel) size capped** — no image source exceeds a max longest edge.
2. **Disk size capped** — each image source stays under a byte budget.
3. **Aggressive compression** — applied automatically, no manual step.
4. **Enforced on add** — happens when a new image is committed, not by memory.
5. **Fast delivery** — modern responsive formats served to browsers.

## Architecture

Two layers with one shared config:

- **Source cap (pre-commit hook):** rewrites staged raster images *in place*,
  in their **original format**. Caps dimensions, compresses aggressively,
  strips metadata, enforces the byte budget. What lands in the repo is already
  optimized. No format conversion → no broken references.
- **Delivery (build-time):** `@11ty/eleventy-img` rewrites `<img>` in the built
  HTML into `<picture>` with AVIF + WebP responsive sources, the original
  format as fallback. Sources are untouched by the build. No markdown changes.

"Keep original format" applies to the committed source files and the
`<picture>` fallback; modern formats exist only as generated delivery variants.

## Shared config — `image.config.js`

Single source of truth, imported by both the hook script and `.eleventy.js`:

```js
module.exports = {
  MAX_EDGE: 1600,        // px, longest edge for source cap
  MAX_KB: 300,           // source byte budget
  JPEG_QUALITY: 72,      // mozjpeg
  PNG_COMPRESSION: 9,
  // delivery
  WIDTHS: [400, 800, 1200, 1600],
  AVIF_QUALITY: 62,
  WEBP_QUALITY: 76,
  RASTER_EXT: [".jpg", ".jpeg", ".png"],
};
```

## Component 1 — `scripts/optimize-image.js`

Pure function `optimizeImage(absPath)` using `sharp`:

1. Skip non-raster (`.svg` and anything outside `RASTER_EXT`).
2. Read metadata. **Idempotency guard:** if longest edge ≤ `MAX_EDGE` *and*
   file size ≤ `MAX_KB`, return `{skipped: true}` — never re-degrade.
3. Else: downscale to `MAX_EDGE` longest edge (no upscaling), re-encode in the
   **same format** (mozjpeg `JPEG_QUALITY` / PNG palette + `PNG_COMPRESSION`),
   strip metadata.
4. **Budget enforcement:** if still over `MAX_KB`, step quality down in fixed
   decrements (e.g. −8) and, if quality floor (~40) is reached, step the edge
   down (e.g. ×0.85) until under budget or a hard floor; write the result.
5. Write atomically (temp file → rename) only if smaller than the original.
6. Return `{before, after, width, height}` for logging.

CLI entry: `node scripts/optimize-image.js <file...>` processes each path and
prints a one-line before/after summary. Exit non-zero only on a real error
(corrupt file), not on "already optimized".

## Component 2 — pre-commit hook (`husky` + `lint-staged`)

- `package.json` `prepare: "husky"` installs hooks on `npm install`.
- `.husky/pre-commit` runs `npx lint-staged`.
- `lint-staged` config: `"*.{jpg,jpeg,png,JPG,JPEG,PNG}": "node scripts/optimize-image.js"`.
  lint-staged passes only staged image paths and **re-stages** the optimized
  files automatically. Staged-only processing is the natural idempotency guard.
- SVGs are not matched (no rasterizing).

## Component 3 — build-time variants (`.eleventy.js`)

- Add `@11ty/eleventy-img`'s `eleventyImageTransformPlugin`, configured with
  `formats: ["avif", "webp", "auto"]`, `widths: WIDTHS` (+ original),
  per-format quality, and a default `sizes` attribute.
- It processes `<img>` tags in output HTML whose `src` resolves to local image
  files (the passthrough-copied `/img/...` assets), emitting `<picture>` with
  hashed variant filenames into `_site`.
- Verify resolution of absolute `/img/...` srcs against the passthrough output
  during implementation; if the transform cannot resolve passthrough URLs,
  point it at the source dirs (`content/photography`, `content/images`,
  `content/logos`) via its path options.
- Logos/SVGs: SVG `<img>` is passed through unchanged by the plugin.

## Component 4 — backfill

One-off: run `node scripts/optimize-image.js` over every existing raster image
in `content/photography`, `content/images`, `content/logos` so the repo starts
within budget (notably the 2 MB `shopify_2.jpg`). Commit the results.

## Out of scope

- No conversion of source files to WebP/AVIF (delivery-only).
- No CDN / external image service.
- SVG optimization (SVGO) is optional and not included unless requested.

## Verification

- `optimize-image.js` on `shopify_2.jpg` drops it well under 300 KB and ≤1600px.
- Re-running it on an already-optimized file reports "skipped" (idempotent).
- A test commit of an oversized image shows the hook optimizing + re-staging it.
- `npx @11ty/eleventy` builds clean; an experience detail page's `<img>` becomes
  `<picture>` with avif/webp sources in `_site`.
- SVG logos remain `<img>`/unchanged.
