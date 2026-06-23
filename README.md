# Personal Website

A modular static site built with [Eleventy](https://www.11ty.dev/), deployed to
GitHub Pages.

## Local development

    npm install
    npm start      # dev server with live reload at http://localhost:8080
    npm run build  # production build into _site/

## Editing content

All editable content lives in `content/` (the `src/` folder is the machinery —
layouts, CSS, JS — and normally isn't touched).

- **Experience or project:** add a Markdown file to `content/experiences/` or
  `content/projects/` with front matter `title`, `date` (YYYY-MM-DD),
  `description`, then the body. It auto-appears in the list (newest first) and
  gets a detail page. Embed images with `![alt](/img/...)` (optional caption:
  `![alt](/img/... "Caption")`).
- **Award:** add a Markdown file to `content/awards/` with `title`, `date`,
  `description` (no body — awards are list-only).
- **Person / quote:** add an entry to `content/_data/people.json` or
  `content/_data/quotes.json`.
- **Photography:** drop image files into `content/img/photography/` and list them in
  `content/_data/photography.json` as `{ "src": "/img/photography/<file>", "alt": "..." }`.
- **Name / tagline / social links / nav:** edit `content/_data/site.js`.
- **About page text:** edit `content/about.njk`.
- **New section:** add a list page in `content/` that sets `collection`, and add
  a nav entry in `content/_data/site.js`.

## Images

All raster images are **WebP**. Just drop a `.jpg`/`.jpeg`/`.png`/`.webp` into
`content/img/...` and reference it — a single pre-commit hook
(`scripts/precommit-images.js`) does the rest when you commit:

1. compresses + converts each staged raster to an optimized `.webp` (capped to
   1600px / 300 KB, metadata stripped), replacing the original, and
2. rewrites your references (`.jpg`/`.jpeg`/`.png` → `.webp`) — but only when the
   matching `.webp` exists, so a typo'd path is never silently repointed.

It's a **soft** convenience, not a gate: non-webp images build fine and nothing
fails a build or blocks a commit for being non-webp — standardization just
happens as you commit. SVGs are left as vector. Tunables live in
`image.config.js`.

At build time, `@11ty/eleventy-img` additionally generates responsive WebP
variants (multiple widths) from these sources for faster delivery.

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds and
deploys to GitHub Pages. In the repo Settings → Pages, set the source to
"GitHub Actions" once.

**Path prefix:** the workflow defaults to a project-repo path (`/<repo-name>/`).
For a `username.github.io` user/org site or a custom domain, change
`PATH_PREFIX` in the workflow to `/`.
