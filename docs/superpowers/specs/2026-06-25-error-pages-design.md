# Error pages (404) — design

## Goal

Add a minimal "page not found" page that matches the rest of the site, with a
simple button back to the home page.

## Scope: what error pages are even possible here

This site is a static Eleventy build deployed to GitHub Pages, served from the
root of a custom domain (`alextan.ca`) — see `.github/workflows/deploy.yml`.

On a static GitHub Pages origin the **only** customizable error page is
`/404.html`: GitHub serves it automatically for any not-found path on the same
origin. Other HTTP statuses (403, 5xx) are produced by GitHub's own
infrastructure and cannot be overridden from this repository. So a single 404
page is the complete and correct solution — building dedicated 500/403 pages
would create dead files that never render.

## Components

### 1. `content/404.njk`

A new page that reuses the existing `base.njk` layout so it inherits the
sidebar nav, fonts, and overall chrome ("same style as the rest of the
project").

Front matter:

- `layout: base.njk`
- `title: Alex Tan` (browser-tab title is site-wide, like every other page)
- `permalink: /404.html` — emits `_site/404.html`, the path GitHub Pages serves
  on a 404.
- `eleventyExcludeFromCollections: true` — keeps the 404 out of
  `collections.all`, so other pages don't prefetch it and it never enters the
  scroll-navigation order.

Body (left-aligned in the content column, like every other page):

- `<h1 class="page-title">Page not found</h1>`
- one `.prose` paragraph: "Error 404 — this page doesn't exist or may have
  moved."
- a plain underlined text link back to `/` (home): `<a href="…">Back to
  home</a>` — styled exactly like every other link on the site, no button.

Because `active` matches no nav key and `/404.html` is not in `site.nav`, the
`scrollNav` filter returns `{ next: "", prev: "" }`, so no scroll indicator
renders and no nav link is highlighted — the expected behavior for an
off-navigation error page.

### 2. CSS

No new styles. The "Back to home" link reuses the site's default underlined
link style, so the stylesheet is unchanged.

## Out of scope

- 500 / 403 / other status pages (not customizable on static GitHub Pages).
- Any change to navigation, scroll behavior, or build configuration.

## Verification

- `npm run build` succeeds and emits `_site/404.html`.
- The emitted page contains the sidebar nav, the "Page not found" title, and the
  "Back to home" text link pointing to `/`.
