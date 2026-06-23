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
- **Photography:** drop image files into `content/photography/` and list them in
  `content/_data/photography.json` as `{ "src": "/img/photography/<file>", "alt": "..." }`.
- **Name / tagline / social links / nav:** edit `content/_data/site.js`.
- **About page text:** edit `content/about.njk`.
- **New section:** add a list page in `content/` that sets `collection`, and add
  a nav entry in `content/_data/site.js`.

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds and
deploys to GitHub Pages. In the repo Settings → Pages, set the source to
"GitHub Actions" once.

**Path prefix:** the workflow defaults to a project-repo path (`/<repo-name>/`).
For a `username.github.io` user/org site or a custom domain, change
`PATH_PREFIX` in the workflow to `/`.
