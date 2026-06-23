# Personal Website — Design Spec

**Date:** 2026-06-22
**Status:** Approved (design phase)

## Overview

A personal website styled closely after the reference site (Josh Bradley /
joshbradley.me). It is a content-focused static site: a left sidebar of
italic-serif nav links beside a narrow content column on a warm off-white
background. It is built to be **modular and expandable** — new content and new
sections are added by dropping in files, never by rewriting markup. It hosts
free on **GitHub Pages** and works on both mobile and desktop.

## Goals

- Match the reference visual style closely (typography, color, layout, links,
  blockquotes, justified body text).
- Responsive: clean two-column layout on desktop, stacked single-column on mobile.
- Modular: adding an entry or a whole new section is a file-drop, not a rewrite.
- Deploy automatically to GitHub Pages on push.

## Non-goals (YAGNI)

No CMS, analytics, comments, RSS, dark mode, or search. All remain addable later
because of the modular structure.

## Tech approach

**Eleventy (11ty)** static site generator.

- Content authored as Markdown (with frontmatter) and JSON data files.
- Shared Nunjucks layouts render content into plain HTML — no per-page markup.
- Single dependency: `@11ty/eleventy`.
- Deployed to GitHub Pages via a GitHub Action.

Chosen over vanilla HTML/JS (would require manual wiring + duplication) and React
static export (heavier tooling than this content site needs).

## Navigation

Full nav, in order: **about · experiences · projects · awards · people · quotes**

- `about` is the home/landing page.
- Active nav item renders solid black; others muted gray with a hover transition.

## Site structure

```
.
├── .github/workflows/deploy.yml   # builds + deploys to Pages on push to main
├── .eleventy.js                   # Eleventy config (collections, sort, date filters, pathPrefix)
├── package.json                   # one dependency: @11ty/eleventy
├── .gitignore                     # node_modules, _site
├── src/
│   ├── _data/
│   │   ├── site.js                # name, tagline, social links, nav order
│   │   ├── people.json            # people list
│   │   └── quotes.json            # quotes list
│   ├── _includes/
│   │   ├── base.njk               # HTML shell: <head>, sidebar nav, content slot
│   │   ├── list.njk               # shared list layout (experiences/projects/awards)
│   │   └── entry.njk              # shared detail-page layout (experiences/projects)
│   ├── about.njk                  # home / landing ("about")
│   ├── experiences/               # experiences.json (dir data) + one .md per experience
│   ├── projects/                  # projects.json (dir data) + one .md per project
│   ├── awards/                    # awards.json (dir data) + one .md per award
│   ├── people.njk                 # renders _data/people.json
│   ├── quotes.njk                 # renders _data/quotes.json
│   └── css/
│       └── style.css
```

Each content folder has a directory data file (e.g. `experiences/experiences.json`)
applying a shared `tags` value and the detail-page layout to every item in it, so
individual Markdown files carry only their own content.

## Content model

The three list sections (experiences, projects, awards) share **one list
layout** — that is how they "match in style." They differ only by which
collection they render.

| Section     | Per-item fields                                          | Detail page? | Row links? |
|-------------|----------------------------------------------------------|--------------|------------|
| Experiences | `title`, `date`, `description` (one line), body (Markdown) | Yes         | Yes        |
| Projects    | `title`, `date`, `description`, body (Markdown)           | Yes          | Yes        |
| Awards      | `title`, `date`, `description`                            | No           | No (static row) |
| People      | `name`, `url`, optional secondary links `[{label,url}]`   | —            | name links out |
| Quotes      | `text`, `attribution`                                     | —            | —          |

### List row layout (experiences / projects / awards)

- Top line: item `title` on the left, `date` right-aligned and muted.
- Beneath: `description` as a single muted line.
- For experiences and projects the whole row links to the detail page; for
  awards the row is static (no link, no detail page).
- Items sorted newest-first by `date`.
- Mechanism: the awards directory data file sets `permalink: false` so no detail
  pages are generated; the shared `list.njk` only wraps a row in a link when the
  item has a URL (`page.url`), so awards rows render static automatically.

### Detail page (experiences / projects)

- Title on the left, date right-aligned and muted (matching reference image 4).
- Markdown body rendered as justified paragraphs.
- Supports the styled blockquote (italic serif, left border bar, `— Attribution`).

### People page

- Title + intro paragraph, then a bulleted list of underlined name-links; each
  entry may carry secondary links (e.g. `(twitter)`). Rendered from
  `_data/people.json`.

### Quotes page

- A stack of italic-serif blockquotes, each with a left border bar and a muted
  `— Attribution` line — the same blockquote component used on detail pages.
  Rendered from `_data/quotes.json`.

## Visual style

Driven by CSS custom properties (themeable).

- **Background:** warm off-white cream (~`#faf9f6`). **Text:** near-black
  (~`#1a1a1a`). **Muted:** gray (~`#a3a3a3`) for inactive nav, dates, attributions.
  **Divider:** light-gray hairline.
- **Fonts:** italic serif (e.g. *Newsreader* / *PT Serif* via Google Fonts, serif
  fallback) for nav items and quotes/blockquotes; clean system sans-serif stack
  for body and headings (no download).
- **Layout:** left sidebar nav (right-aligned italic links) + content column
  capped at ~620px, separated by a thin vertical divider, positioned near the top
  with generous whitespace.
- **Body text:** justified with automatic hyphenation. Inline links underlined.
- **Blockquote:** italic serif, left vertical border bar, muted attribution line.
- **Motion:** subtle fade-in on page load; respects `prefers-reduced-motion`.

## Responsive behavior

- **Wide (desktop/tablet):** sidebar left, content right, vertical divider.
- **Narrow (~below 640px):** nav collapses to a stacked/horizontal nav at the
  top, divider becomes a horizontal rule, content full-width with touch-friendly
  padding. Body text switches to left-aligned (no hyphenation) for readability.
- Mobile-first single stylesheet with one or two `min-width` breakpoints. No JS
  required for layout.

## Deployment

- **GitHub Action** (`.github/workflows/deploy.yml`) on push to `main`: checkout,
  `npm ci`, `npx @11ty/eleventy` build to `_site/`, deploy via official
  `actions/deploy-pages`. Pages source set to "GitHub Actions" once in repo settings.
- **Path prefix:** Eleventy `pathPrefix` set per repo type — root for a
  `username.github.io` repo, `/repo-name/` for a project repo. Decided at setup.
- **Local preview:** `npm start` runs Eleventy dev server with live reload.
- Custom domain (a `CNAME`) is a trivial later add.

## Content sourcing

Reference copy belongs to the original author. The about page and section items
start as the user's real content where provided, otherwise clearly-marked
placeholder content the user replaces.

## Future extensions (enabled, not built now)

- New entry: drop a Markdown file into the section folder.
- New person/quote: add a JSON entry.
- New section: add a folder + reuse `list.njk` + one nav entry in `site.js`.
- Optional later: RSS, dark-mode theme toggle, custom domain, analytics.
