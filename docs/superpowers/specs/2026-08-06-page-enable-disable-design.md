# Page enable/disable

## Problem

Taking a page off the site meant editing two unrelated files: `permalink: false` plus
`eleventyExcludeFromCollections: true` in the page's front matter, and deleting its
entry from `site.nav`. Deleting the nav entry threw away its label, URL, and position,
so re-enabling meant retyping config from memory.

Two different idioms had grown for the same job — `endex.md` used the front-matter pair,
while the quotes page also needed the nav deletion — and neither removed the page's
images. A hidden page's assets kept shipping and stayed fetchable at guessable URLs:

```
/experiences/endex/                        -> 404   (page hidden)
/img/experiences/logos/endexai_logo.webp   -> 200   (asset still live)
```

## Semantics

- **Disabled means not built.** The URL 404s. Nothing unlinked-but-live.
- **One flag, two scopes.** `enabled: false` on a `site.nav` entry disables a section;
  the same key in any file's front matter disables that single entry.
- **Disabling cascades.** Turning off a section drops its detail pages too — no orphans
  that are unreachable from the site but still indexable.
- **Assets go with the page.** Images only the disabled page used are pruned from the
  build output.

## Design

### The toggle

```js
// content/_data/site.js
{ key: "quotes", label: "quotes", url: "/quotes/", enabled: false },
```
```yaml
# content/experiences/endex.md
enabled: false
```

Omitted means enabled, so existing content is unaffected. The nav entry stays in place
when disabled, which is what makes re-enabling a one-word deletion.

### Page suppression — `content/content.11tydata.js`

A directory data file at the root of `dir.input` applies to every page. Its
`eleventyComputed` block sets `permalink: false` and `eleventyExcludeFromCollections:
true` when the page is disabled, and otherwise returns the existing values so default
permalink behaviour and `about.njk`'s explicit `permalink: /` are untouched.

The cascade needs no extra machinery. Each section's directory data
(`experiences.json`, `projects.json`, `awards.json`) already stamps
`active: "<section>"` onto every entry, and each list page declares the same key in its
front matter. One `active`-based check therefore catches the list page and all its
children together.

### Shared rule — `lib/disabled.js`

`isDisabled(data)` is the single definition, used by both the data file and the asset
prune so the build cannot disagree with itself about what is published. It reads `site`
and `active` from the Eleventy data cascade — no file reads, no require cache to bust.

### Nav, prefetch, and scroll order

`site.nav` remains the complete declarative list. An `enabledOnly` filter wraps the three
consumers in `base.njk` via a single `navItems` variable: the sidebar loop, the prefetch
`<link>` loop, and the `scrollNav` argument. Disabled sections leave all three, so
nothing advertises the URL and scroll navigation skips it.

### Asset pruning — `eleventy.after`

`content/img` is passthrough-copied wholesale, so suppressing HTML alone leaves images
behind. After the build:

1. Collect `/img/...` paths belonging to disabled content — the `logo:` front-matter
   field plus any `/img/` reference in the body.
2. Read the built HTML/CSS/JS to see what is actually in use.
3. Delete only candidates that appear nowhere in step 2.

The intersection check is the safety property: a logo shared between a disabled entry and
a live one survives because it is still referenced. Matching also tests the basename, so
an original whose hashed variant is referenced is not removed.

Rejected the broader alternative of deleting every unreferenced file under `_site/img/`.
Because the image transform rewrites `<img>` to hashed variants, the originals often
appear nowhere in the HTML, so that sweep would delete live assets — including SVGs and
anything referenced only from CSS.

## Verification

| Check | Result |
| --- | --- |
| `/quotes/`, `/experiences/endex/` built | absent |
| Endex assets in output | 2 pruned (`endexai_logo.webp`, `endex_1.webp`) |
| Broken asset references after pruning | 0 of 233 checked |
| Cascade (disable `experiences`) | list + 4 detail pages gone, 9 assets pruned |
| Re-enable (delete one word) | page and nav link return, 6 quotes render |
| `endex`/`quotes` strings in output | none (dead `.quotes` CSS rules aside) |

## Known limits

**The repo is public.** `quotes.json`, `quotes.njk`, and `endex.md` stay readable on
GitHub even when the site does not build them. This mechanism governs what `alextan.ca`
serves, not what github.com shows. Content that is sensitive rather than merely
unpublished must be deleted from the repo and its history.

**Unreferenced assets are out of scope.** Four logos ship today that belong to no page at
all (`hrt_logo.webp`, `jane_street_logo.webp`, `openai_logo.webp`, `stripe_logo.webp`,
added in `f4fe755`). The prune is scoped to disabled pages' assets, so it correctly leaves
them alone. Removing never-referenced files is a separate decision.

**Empty directories remain** under `_site/img/` after pruning. GitHub Pages neither serves
nor lists them, so this is cosmetic.
