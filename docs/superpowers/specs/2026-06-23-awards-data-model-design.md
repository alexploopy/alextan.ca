# Awards data model: single ordered list + optional detail pages

Date: 2026-06-23

## Problem

Each award is currently a separate `.md` file in `content/awards/` (collection
pattern, `permalink: false` so list-only). For a long list of one-line awards
this is heavy: a file per win, just for a title and a description. Most awards
need no detail page; a few may warrant a full writeup.

## Design

One ordered JSON array is the source of truth for the awards list, mirroring the
existing data-file sections (`people`, `quotes`, `photography`) wired through
`SECTION_DATA` in `.eleventy.js`.

**`content/awards/list.json`** — exposed as the global `awards`. Rendered by
`awards.njk` in array order (no dates; reorder by moving lines, like
`photography.json` / `projects/order.json`). Two entry shapes:

```jsonc
[
  // Simple award (default): one line, no extra files, no detail page.
  { "title": "ListenHacks Winner", "description": "Overall Runner Up." },

  // Detailed award: references a .md file that holds title/description/body
  // and gets its own detail page. The array only positions it.
  { "ref": "vex-skills-world-champions" }
]
```

- **Simple** → renders title + description as a plain list item.
- **Detailed** → `{ "ref": "<slug>" }` resolves against `collections.awards`
  (the `.md` file `content/awards/<slug>.md`). Its title links to the generated
  detail page `/awards/<slug>/`. No content duplication: detailed awards live
  entirely in their `.md`; the array only orders them.

## Framework changes

1. `.eleventy.js`: add `awards: "content/awards/list.json"` to `SECTION_DATA`;
   add a `findBySlug(collection, slug)` filter for `ref` resolution.
2. `content/awards/awards.json` (directory data): replace `permalink: false`
   with `layout: entry.njk` so detailed `.md` awards render detail pages
   (keep `tags: awards`, `active: awards`).
3. `content/awards/awards.njk`: render from the `awards` global, resolving
   `ref` entries via `findBySlug` against `collections.awards`.
4. `content/awards/list.json`: seed with the current awards (all simple).
5. `content/README.md`: document the new awards model.

## Scope / decisions

- Initial seed: **all simple** (title + description only). No dates, locations,
  links, or images for now. The detailed path stays available for later.
- Ordering: array order. No date-based sorting for awards.
