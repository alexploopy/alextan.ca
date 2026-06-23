# Inline Images + Remove Photo Link + Compacter Nav — Design Spec

**Date:** 2026-06-23
**Status:** Approved (design phase)
**Builds on:** 2026-06-22-personal-website-design.md and the scroll/photography specs.

## Overview

Three independent changes:

1. **Inline images in detail-page text** — embed images (with optional captions)
   inside experiences/projects Markdown bodies, the same authoring style as a
   blockquote.
2. **Remove click-to-expand on photography** — photography grid images are no
   longer links.
3. **More compact left nav** — tighten the vertical spacing further.

## 1. Inline images with optional captions

### Authoring (no new syntax to learn)

Detail-page bodies are already Markdown, so standard image syntax works:

- No caption: `![alt text](/img/experiences/photo.jpg)`
- With caption: `![alt text](/img/experiences/photo.jpg "Caption text")`

Images live under `src/img/...` (already passthrough-copied to `_site/img/`).

### Rendering

A dependency-free **markdown-it core rule** added in `.eleventy.js` via
`eleventyConfig.amendLibrary("md", (md) => …)`:

- Registered with `md.core.ruler.before("linkify", "image_figures", fn)`.
- For each `inline` token that sits between a `paragraph_open` and
  `paragraph_close` and whose children are exactly one `image` token:
  - Convert the `paragraph_open`/`paragraph_close` to `figure_open`/`figure_close`
    (tag `figure`), and set `class="figure"` on the figure.
  - If the image has a `title` attribute, append `figcaption_open` / `text(title)`
    / `figcaption_close` tokens after the image, and remove the `title` attribute
    from the image (so it is shown as a caption, not a hover tooltip).
- Images that appear inline within a sentence (not alone in a paragraph) are left
  as plain `<img>`.

markdown-it's default `renderToken` renders the new `figure_*` / `figcaption_*`
block tokens automatically (by tag), so no custom renderer functions are needed.
All existing Markdown behavior (paragraphs, links, blockquotes) is unchanged.

### Styling (`src/css/style.css`)

- `.prose img { max-width: 100%; height: auto; display: block; }` — responsive.
- `.figure { margin: 1.75rem 0; }`
- `.figure img { width: 100%; }`
- `.figure figcaption { color: var(--muted); font-size: 0.85rem; margin-top: 0.4rem; }`
  (matches the blockquote attribution style).

### Verification asset

Add one captioned image to an existing experience detail
(`src/experiences/goodbye-procore.md`) using an existing placeholder SVG
(`/img/photography/photo-1.svg`) so the figure/figcaption render is testable.

## 2. Remove click-to-expand on photography

In `src/photography.njk`, replace the linked photo:

```njk
<a class="photo" href="{{ p.src | url }}" target="_blank" rel="noopener">
  <img src="{{ p.src | url }}" alt="{{ p.alt }}" loading="lazy" />
</a>
```

with a plain image:

```njk
<img class="photo" src="{{ p.src | url }}" alt="{{ p.alt }}" loading="lazy" />
```

CSS (`src/css/style.css`): update selectors so `.photo` is the image itself and
remove the link hover:

- Replace `.photo { display: block; text-decoration: none; }` and
  `.photo img { … }` / `.photo:hover img { … }` with a single `.photo` rule:
  `display: block; width: 100%; aspect-ratio: 1 / 1; object-fit: cover;`.

## 3. More compact left nav

In `src/css/style.css`:

- `.sidebar li { margin: 0; }` (was `0 0 0.1rem`).
- `.nav-link { line-height: 1.3; }` (new) to tighten line spacing.
- Mobile: `.sidebar ul { gap: 0.4rem 1.1rem; }` (was `0.5rem 1.1rem`).

## Non-goals (YAGNI)

- No lightbox / zoom anywhere (photography stays non-interactive; detail images
  are not clickable).
- No image optimization pipeline or `srcset`.
- No new Markdown plugins/dependencies.

## Testing

Build-output assertions (no JS test runner):
- A captioned image in `goodbye-procore.md` renders
  `<figure class="figure">` containing an `<img …>` and a `<figcaption>Caption text</figcaption>`;
  the image has no `title=` attribute.
- An inline image (mid-sentence) renders as a plain `<img>` (not a figure).
- `/photography/` contains `<img class="photo"` and NO `<a class="photo"`.
- Built CSS contains `.prose img`, `.figure figcaption`, and the new nav rules
  (`line-height: 1.3`, `.sidebar li { margin: 0; }`).

Visual check: captioned image renders in an experience detail; photography grid
unchanged visually but not clickable; nav visibly tighter.

## Future extensions (not built now)

- Lightbox; image alignment options; per-photo captions on the grid; `srcset`.
