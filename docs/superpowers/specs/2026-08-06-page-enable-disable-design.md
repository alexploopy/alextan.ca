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

**Guarantee: only referenced images are fetchable.**

`content/img` is passthrough-copied wholesale, so the output otherwise ships every source
image whether or not a page uses one. The passthrough can't simply be dropped — the
transform resolves absolute `<img src="/img/...">` against those on-disk paths. So the
build copies everything, then deletes whatever the finished site never points at:

1. Read the built HTML/CSS/JS to collect every referenced URL.
2. Delete every file under `_site/img/` whose exact URL appears nowhere.
3. Remove directories left empty, so no scaffolding hints at what was there.

This subsumes disabled-page pruning — a disabled page's images are unreferenced by
definition — so no separate tracking of disabled assets is needed.

In practice it removes **every original**, because the transform rewrites `<img>` to
content-hashed variants (`/img/B9iGjb2S_p-400.webp`) whose names don't resemble the source
file. The site runs entirely off variants; the originals were pure dead weight. Source
files on disk are untouched.

Matching is on the exact URL, deliberately. An earlier basename-matching version kept
files that an unrelated reference happened to mention — `/img/favicon.svg` survived
because `/favicon.ico` is linked — which inverts the guarantee.

## Verification

| Check | Result |
| --- | --- |
| `/quotes/`, `/experiences/endex/` built | absent |
| Broken asset references after pruning | 0 of 233 checked |
| Unreferenced files left under `_site/img/` | 0 of 98 remaining |
| Images pruned from output | 35 |
| Empty directories left behind | 0 |
| Cascade (disable `experiences`) | list + 4 detail pages gone, assets pruned |
| Re-enable (delete one word) | page and nav link return, 6 quotes render |
| `endex`/`quotes` strings in output | none (dead `.quotes` CSS rules aside) |

## Known limits

**The repo is public.** `quotes.json`, `quotes.njk`, and `endex.md` stay readable on
GitHub even when the site does not build them. This mechanism governs what `alextan.ca`
serves, not what github.com shows. Content that is sensitive rather than merely
unpublished must be deleted from the repo and its history.

**Never-referenced assets are now covered too.** Four logos previously shipped that belong
to no page at all (`hrt_logo.webp`, `jane_street_logo.webp`, `openai_logo.webp`,
`stripe_logo.webp`, added in `f4fe755`). The sweep removes them along with every other
unreferenced file. They remain in the repo — only the published output is pruned.

**Adding an image is not enough to publish it.** A file under `content/img/` only reaches
the output once a page references it. This is the intended trade of the guarantee, but it
will surprise anyone who drops in an image and expects the URL to work.
