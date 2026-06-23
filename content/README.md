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
| An award | add/edit a `.md` file in `awards/` |
| The people list | `_data/people.json` |
| The quotes list | `_data/quotes.json` |
| Photography images | drop files in `photography/`, list them in `_data/photography.json` |

## Adding an entry (experiences / projects)

Create a Markdown file in the section folder:

    ---
    title: Goodbye, Procore
    date: 2021-11-21
    description: A one-line summary shown under the title.
    location: New York City        # optional
    logo: /img/logos/procore.svg   # optional — small icon shown inline before the title
    ---

    Body paragraphs (Markdown). It auto-appears in the list (newest first) and
    gets its own detail page.

**Optional logo:** put an image in `logos/` and set `logo: /img/logos/<file>` in
the front matter. It renders as a small icon inline before the title (in both the
list and the detail page). Omit `logo` for no icon. Works for experiences and
projects.

**Experiences** use a two-column layout — company (`title`) + date range on top,
`role` + `location` below:

    ---
    title: Procore             # company name (top-left)
    role: Software Engineer    # bottom-left
    location: Carpinteria, CA  # bottom-right
    dates: 2019 - 2021         # optional free-form date range shown top-right (e.g. "2026 - Present")
    date: 2019-06-01           # optional ISO date — controls list ordering only (not shown)
    logo: /img/logos/procore.svg
    ---

    > A blockquote renders as a styled pull-quote.

    ![alt text](/img/photography/photo-1.svg "Optional caption")

**Awards** use the same front matter but no body (they're list-only).

## Photography

Put images in `photography/` and reference them from `_data/photography.json`:

    [
      { "src": "/img/photography/my-photo.jpg", "alt": "Description" }
    ]

Images are served from `/img/photography/...` (any size — the grid arranges them
automatically). `src` paths use that URL even though the files live here.

## People / quotes

`_data/people.json`:

    [
      { "name": "Carl Sagan", "url": "https://example.com",
        "links": [{ "label": "twitter", "url": "https://..." }] }
    ]

`_data/quotes.json`:

    [
      { "text": "The quote.", "attribution": "Author" }
    ]

## A whole new section

Add a list page here (e.g. `talks.njk`) that sets `collection`, mirror an
existing section folder, and add a nav entry in `_data/site.js`.
