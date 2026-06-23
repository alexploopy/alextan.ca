# Personal Website

A modular static site built with [Eleventy](https://www.11ty.dev/), deployed to
GitHub Pages.

## Local development

    npm install
    npm start      # dev server with live reload at http://localhost:8080
    npm run build  # production build into _site/

## Adding content

- **Experience or project:** add a Markdown file to `src/experiences/` or
  `src/projects/` with front matter `title`, `date` (YYYY-MM-DD), `description`,
  then the body. It auto-appears in the list (newest first) and gets a detail page.
- **Award:** add a Markdown file to `src/awards/` with `title`, `date`,
  `description` (no body — awards are list-only).
- **Person / quote:** add an entry to `src/_data/people.json` or
  `src/_data/quotes.json`.
- **New section:** add a folder + a list page that sets `collection`, and add a
  nav entry in `src/_data/site.js`.

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds and
deploys to GitHub Pages. In the repo Settings → Pages, set the source to
"GitHub Actions" once.

**Path prefix:** the workflow defaults to a project-repo path (`/<repo-name>/`).
For a `username.github.io` user/org site or a custom domain, change
`PATH_PREFIX` in the workflow to `/`.
