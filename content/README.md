# Content

Everything in this folder is **editable content**. (The site's machinery —
layouts, CSS, JS — lives in `../src/` and normally isn't touched.) After editing,
run `npm start` from the project root to preview at http://localhost:8080.

## Where to edit what

| You want to change… | Edit |
| --- | --- |
| Your name / tagline / social links / nav order | `_data/site.js` |
| About-page text | `about.njk` (the paragraphs inside `.prose`) |
| An experience | add/edit a `.md` file in `experiences/` |
| A project | add/edit a `.md` file in `projects/` |
| Project order | `projects/order.json` (filenames, top-to-bottom) |
| An award | add/edit an entry in `awards/list.json` (rich ones: a `.md` in `awards/`) |
| The people list | `people/people.json` |
| The quotes list | `quotes/quotes.json` |
| Photography images | drop files in `img/photography/`, list them in `photography/photography.json` |

Images live under `img/`, organized by where they're used:

    img/
      experiences/
        logos/             # company logos (logo: front matter)
        <company>/         # detail-page images, e.g. shopify/shopify_1.webp
      projects/<project>/  # project detail-page images (create as needed)
      photography/         # the photography grid
      site/                # brand marks (the about-page logo)

Reference an image by its URL, which mirrors its path: a file at
`img/experiences/shopify/shopify_1.webp` is referenced as
`/img/experiences/shopify/shopify_1.webp`.

## Adding an entry (experiences / projects)

Create a Markdown file in the section folder:

    ---
    title: Goodbye, Procore
    date: 2021-11-21
    description: A one-line summary, can include a [link](https://example.com).
    location: New York City                       # optional
    logo: /img/experiences/logos/procore.webp     # optional — small icon shown inline before the title
    ---

    Body paragraphs (Markdown). It auto-appears in the list (newest first) and
    gets its own detail page.

### Where links work

Use Markdown link syntax — `[text](https://…)` — in any of these (no raw `<a>`):

- **Subtitles** (`description`) on every list.
- **Meta text** on experiences: `role` and `location` (quote a value that starts
  with `[`, e.g. `location: "[Waterloo](https://…)"`, so YAML doesn't see a list).
- **Detail bodies** — normal Markdown: prose, the `<cite>` of a `>` pull-quote,
  and figure captions (the image "title").
- **Quotes** — both `text` and `attribution` in `quotes/quotes.json`.

Whole-item links (the title itself) work via dedicated fields, each shown with a
`↗`/`→`: experiences and awards use `website`; projects use `website` for the
default/primary link (the detail-page title links there, just like experiences)
plus `links` for additional ones (GitHub/Devpost/live); and `people` entries use
`url` + extra labelled `links`. The About page is hand-written HTML, so it uses
`<a href>` directly.

**Projects don't use `date`.** Their order is set explicitly in
`projects/order.json` — an array of project filenames (without `.md`) listed
top-to-bottom. Reorder them by editing that list; a project not listed falls to
the end (alphabetically by title). Everything else (experiences, awards) is
newest-first by date.

    [
      "alfred",
      "strata",
      "portfolio-site"
    ]

**Project links.** Add a `links` list to a project's front matter for external
links (GitHub, Devpost, live site, …) — each `{ label, url }`. They render as a
row of `label ↗` links on both the projects list and the project's detail page:

    ---
    title: Core Ranger
    website: https://core-ranger.example.com   # default link (the title)
    links:
      - label: GitHub
        url: https://github.com/you/core-ranger
    ---

**Optional logo:** put an image in `img/experiences/logos/` and set
`logo: /img/experiences/logos/<file>` in the front matter. It renders as a small
icon inline before the title (in both the list and the detail page). Omit `logo`
for no icon. Works for experiences and projects.

**Experiences** use a two-column layout — company (`title`) + date range on top,
`role` + `location` below:

    ---
    title: Procore             # company name (top-left)
    role: Software Engineer    # bottom-left
    location: Carpinteria, CA  # bottom-right
    dates: 2019 - 2021         # optional free-form date range shown top-right (e.g. "2026 - Present")
    date: 2019-06-01           # optional ISO date — controls list ordering only (not shown)
    logo: /img/experiences/logos/procore.webp
    ---

    > A blockquote renders as a styled pull-quote.

    ![alt text](/img/experiences/procore/office.webp "Optional caption")

The caption (the quoted image title) supports inline Markdown, so links work:
`"Photo by [Jane](https://example.com)"`. Use Markdown link syntax, not raw
`<a href="…">` — the embedded quotes would break the caption.

**Awards** are driven by `awards/list.json` (an ordered array; reorder by moving
entries). Most are simple one-liners — `{ "title": "...", "description": "..." }`
(`description` optional, supports inline Markdown links). For an award that
deserves a full writeup, add a `.md` file in `awards/` (same front matter as
experiences/projects, plus a Markdown body) and reference it from the array with
`{ "ref": "<filename-without-.md>" }` — it then gets its own detail page and the
array positions it in the list.

## Photography

Put images in `img/photography/` and reference them from `photography/photography.json`:

    [
      { "src": "/img/photography/my-photo.webp", "alt": "Description" }
    ]

Images are served from `/img/photography/...` (any size — the grid arranges them
automatically). `src` paths use that URL even though the files live here.

## People / quotes

`people/people.json`:

    [
      { "name": "Carl Sagan", "url": "https://example.com",
        "links": [{ "label": "twitter", "url": "https://..." }] }
    ]

`quotes/quotes.json`:

    [
      { "text": "The quote.", "attribution": "Author" }
    ]

Section data lives in each section's folder (only `_data/site.js` is global).

## A whole new section

Add a list page here (e.g. `talks.njk`) that sets `collection`, mirror an
existing section folder, and add a nav entry in `_data/site.js`.
