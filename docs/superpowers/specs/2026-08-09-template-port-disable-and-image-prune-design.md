# Porting page enable/disable and the image prune to the template

## Problem

`alexploopy/portfolio` (the template, cloned at `~/Repositories/portfolio_template`) was
cut from this site on 2026-06-24 and has not moved since, apart from a README link. Two
fixes landed here afterwards that belong in the template, because both fix behaviour a
template user inherits by default:

- `c71d125` — a standard `enabled: false` flag for taking pages off the site.
- `9a783b5` — ship only the images the finished site references.

Without them, a template user hiding a page has to edit two unrelated files and delete
the nav entry (losing its label, URL, and position), and every image under `content/img/`
ships whether or not a page uses one — including the images of pages they meant to hide.

## Scope

Port the mechanism, not this site's content decisions. Every nav entry in the template
ships **enabled**; the template demonstrates the flag through documentation, not by
hiding one of its own demo pages.

Out of scope: every other divergence between the two repos (`image.config.js`, the
pre-commit image hook, the `favicon.ico` passthrough, the nav-ordered prefetch, the Pages
deploy timeout). This port touches only what the two fixes need.

## Design

The semantics are unchanged from `2026-08-06-page-enable-disable-design.md` — that
document remains the reference for *what* the flag means. What follows is only where the
template's port differs, and why.

### Files

| File | Change |
| --- | --- |
| `content/content.11tydata.js` | **new** — the rule plus `eleventyComputed` suppression |
| `.eleventy.js` | `enabledOnly` filter, `eleventy.after` prune hook |
| `content/_data/site.js` | document the optional `enabled` field |
| `src/_includes/base.njk` | sidebar and `scrollNav` read the filtered nav |
| `README.md` | "Hide a section" entry under *Customizing the look* |
| `content/README.md` | `enabled` in the front-matter reference |

### Difference 1 — no `lib/disabled.js`

Here, `isDisabled` lives in `lib/` because two callers needed one definition: the data
file and the disabled-asset prune. `9a783b5` then deleted the second caller — the
unreferenced-image sweep is a superset of "assets of disabled pages", so nothing
image-related is tracked there any more.

Porting both commits at once means the template never has that second caller. The rule
goes directly in `content/content.11tydata.js`, its only consumer. The template stays at
its current top-level shape; no `lib/` directory appears for a user to wonder about.

### Difference 2 — no prefetch change

`base.njk` here iterates `site.nav` to emit prefetch hints, so it needed the
`enabledOnly` filter. The template still iterates `collections.all`, and disabled pages
are already excluded from collections by `eleventyExcludeFromCollections`. Its prefetch
loop therefore drops disabled pages with no edit.

Only two consumers need the filter: the sidebar loop and the `scrollNav` argument. Both
read one `navItems` variable set at the top of the template.

### Difference 3 — the prune must respect `PATH_PREFIX`

This is the one place the port changes behaviour rather than shrinking.

This site is served from a custom domain, so its prefix is `/` and the prune compares
against root-relative URLs. The template defaults to a **project repo** served at
`https://username.github.io/<repo>/`, with the deploy workflow setting
`PATH_PREFIX: "/${{ github.event.repository.name }}/"`. Its image plugin carries that
prefix into every generated URL (`urlPath: PATH_PREFIX + "img/"`), and the `url` filter
adds it everywhere else.

This site's check would still pass under a prefix, but only by accident:

```js
// "/portfolio/img/x.webp".includes("/img/x.webp") === true
const url = "/" + path.relative(dir.output, file).split(path.sep).join("/");
```

The match succeeds because the prefixed URL *contains* the root-relative one as a
substring. The spec for `9a783b5` states the guarantee as exact-URL matching, and
resting it on a coincidence of string containment weakens exactly the property the fix
exists to provide. The template builds the prefix in:

```js
const url = PATH_PREFIX + path.relative(dir.output, file).split(path.sep).join("/");
```

Identical when `PATH_PREFIX` is `/`, and strictly tighter under a sub-path. Both deploy
modes get verified.

## Verification plan

The template's current build writes 13 pages and ships 9 images. Four of those images are
originals nothing references — `logo-placeholder.svg`, `placeholder.svg`,
`placeholder-2.svg`, `placeholder-3.svg` — which makes a precise target.

| Check | Expected |
| --- | --- |
| Images remaining after prune, `PATH_PREFIX=/` | 5 (4 hashed variants + `favicon.svg`) |
| Images remaining after prune, `PATH_PREFIX=/portfolio/` | 5, same set |
| Broken `/img/…` references in output, both modes | 0 |
| Unreferenced files left under `_site/img/` | 0 |
| Empty directories left behind | 0 |
| Disable `quotes` via `site.js` | page absent, gone from sidebar, prefetch, scroll order |
| Disable one entry via front matter | that detail page absent, its section unaffected |
| Re-enable (delete one word) | page and nav link return |
| Final committed `site.js` | no `enabled: false` on any entry |

Each temporary disable is reverted before committing.

## Delivery

Two commits on `main` of `alexploopy/portfolio`, mirroring the originals, then pushed:

1. **Enable/disable mechanism** — `content.11tydata.js`, `enabledOnly`, `base.njk`,
   `site.js` docs, user docs.
2. **Referenced-images prune** — the `eleventy.after` hook, plus the `site.js` sentence
   about a disabled section's images going with it, which is only true once the prune
   exists.

Splitting this way keeps commit 1 honest: on its own it hides pages from the build and
the nav but leaves their images shipping, exactly as `c71d125` did before `9a783b5`
superseded its asset handling.

## Known limits

Inherited unchanged from `2026-08-06-page-enable-disable-design.md`: source files stay
readable in a public repo even when unpublished; an image only reaches the output once a
page references it.

One limit is worth stating plainly in the template's own docs, since its users did not
write the build: the prune reads the output's HTML, CSS, and JS. An image referenced only
from somewhere the sweep does not read — data fetched at runtime, for instance — will be
pruned despite being "used".
