# Personal Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a modular, responsive Eleventy static site matching the reference style (italic-serif sidebar nav + narrow content column on cream background), deployed free to GitHub Pages.

**Architecture:** Eleventy (11ty) renders Markdown + JSON content through shared Nunjucks layouts into plain HTML. Three list sections (experiences, projects, awards) share one list layout; experiences/projects also share one detail layout. Adding content is a file-drop. A GitHub Action builds and deploys on push.

**Tech Stack:** Eleventy 3.x (`@11ty/eleventy`), Nunjucks templates, plain CSS, Google Fonts (Newsreader italic), GitHub Actions + GitHub Pages. Node 20. No JS framework, no test runner.

## Global Constraints

- **Single runtime dependency:** `@11ty/eleventy` (^3.1.6). No other production deps.
- **Node version:** 20 (CI and local).
- **Config file:** `.eleventy.js` using CommonJS (`module.exports`). Do NOT set `"type": "module"` in `package.json`.
- **Directory layout:** input `src`, output `_site`, includes `src/_includes`, data `src/_data`.
- **Internal links/assets:** EVERY internal `href`/asset path must pass through the `| url` filter so `pathPrefix` works (root domain or project subpath).
- **Nav order (exact):** about, experiences, projects, awards, people, quotes.
- **Testing philosophy:** This is a static content site — no unit-test runner (YAGNI). Each task is verified by building (`npx @11ty/eleventy`) and asserting the generated files in `_site/` exist and contain expected content via `test -f` / `grep`. The "failing test" is the build/grep showing the expected output absent BEFORE implementation.
- **Colors (CSS variables):** `--bg:#faf9f6; --text:#1a1a1a; --muted:#a3a3a3; --rule:#e5e3dd`.
- **Fonts:** Newsreader (italic, serif) for nav + blockquotes; system sans stack for body.
- **Commit after every task.** Conventional commit messages.

---

### Task 1: Project scaffold + home (about) page builds

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `.eleventy.js`
- Create: `src/_data/site.js`
- Create: `src/_includes/base.njk`
- Create: `src/about.njk`
- Create: `src/css/style.css` (minimal placeholder — full styling in Task 2)

**Interfaces:**
- Consumes: nothing (first task).
- Produces:
  - `.eleventy.js` exposes the `readableDate` filter: `readableDate(dateObj) -> "Mon DD, YYYY"` (UTC).
  - `site` global data object with fields: `name` (string), `tagline` (string), `nav` (array of `{key, label, url}`), `social` (array of `{label, url}`).
  - `base.njk` layout: expects page front matter `title` (string) and `active` (string nav key); renders `{{ content }}` into `<main class="content">` and the sidebar from `site.nav`, marking the item whose `key === active` with class `active`.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "personal-website",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "start": "eleventy --serve",
    "build": "eleventy"
  },
  "devDependencies": {
    "@11ty/eleventy": "^3.1.6"
  }
}
```

- [ ] **Step 2: Create `.gitignore`**

```gitignore
node_modules/
_site/
.DS_Store
```

- [ ] **Step 3: Install Eleventy**

Run: `npm install`
Expected: `node_modules/` created, `package-lock.json` written, no errors.

- [ ] **Step 4: Create `.eleventy.js`**

```js
module.exports = function (eleventyConfig) {
  // Copy the CSS folder through to the output verbatim.
  eleventyConfig.addPassthroughCopy("src/css");

  // "2021-11-21" -> "Nov 21, 2021" (force UTC to avoid off-by-one).
  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return new Date(dateObj).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
    // Set per repo type at deploy time via env (see deploy task). Defaults to root.
    pathPrefix: process.env.PATH_PREFIX || "/",
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
};
```

- [ ] **Step 5: Create `src/_data/site.js`**

```js
module.exports = {
  name: "Your Name",
  tagline: "Personal website",
  nav: [
    { key: "about", label: "about", url: "/" },
    { key: "experiences", label: "experiences", url: "/experiences/" },
    { key: "projects", label: "projects", url: "/projects/" },
    { key: "awards", label: "awards", url: "/awards/" },
    { key: "people", label: "people", url: "/people/" },
    { key: "quotes", label: "quotes", url: "/quotes/" },
  ],
  social: [
    { label: "Twitter", url: "https://twitter.com/yourhandle" },
    { label: "GitHub", url: "https://github.com/yourhandle" },
    { label: "LinkedIn", url: "https://linkedin.com/in/yourhandle" },
  ],
};
```

- [ ] **Step 6: Create `src/_includes/base.njk`**

```njk
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{{ title or site.name }}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Newsreader:ital@1&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="{{ '/css/style.css' | url }}" />
  </head>
  <body>
    <div class="layout">
      <nav class="sidebar">
        <ul>
          {% for item in site.nav %}
          <li>
            <a
              href="{{ item.url | url }}"
              class="nav-link{{ ' active' if item.key == active }}"
              >{{ item.label }}</a
            >
          </li>
          {% endfor %}
        </ul>
      </nav>
      <main class="content">{{ content | safe }}</main>
    </div>
  </body>
</html>
```

- [ ] **Step 7: Create `src/about.njk`**

```njk
---
layout: base.njk
active: about
title: Your Name
permalink: /
---
<h1 class="page-title">{{ site.name }}</h1>
<div class="prose">
  <p>
    I seek to understand the systems that structure our reality. This is
    placeholder copy — replace it with your own introduction.
  </p>
  <p>
    A second paragraph with an inline <a href="https://example.com">link</a> to
    show the underlined-redirect style.
  </p>
</div>
<hr class="rule" />
<p class="social">
  {% for s in site.social %}<a href="{{ s.url }}">{{ s.label }}</a
  >{% if not loop.last %}&nbsp;&nbsp;&nbsp;{% endif %}{% endfor %}
</p>
```

- [ ] **Step 8: Create minimal `src/css/style.css` (placeholder)**

```css
/* Placeholder — full styling added in Task 2. */
body {
  font-family: system-ui, sans-serif;
}
```

- [ ] **Step 9: Verify the build produces the home page**

Run: `npx @11ty/eleventy`
Then: `test -f _site/index.html && grep -q "Your Name" _site/index.html && grep -q "experiences" _site/index.html && echo OK`
Expected: prints `OK` (home page built, contains the name and the nav).

- [ ] **Step 10: Commit**

```bash
git add package.json package-lock.json .gitignore .eleventy.js src/
git commit -m "feat: scaffold Eleventy site with home (about) page"
```

---

### Task 2: Full visual styling + responsive layout

**Files:**
- Modify: `src/css/style.css` (replace placeholder with full stylesheet)

**Interfaces:**
- Consumes: the HTML class names from Task 1 (`.layout`, `.sidebar`, `.nav-link`, `.active`, `.content`, `.page-title`, `.prose`, `.rule`, `.social`) plus the classes used by later tasks (`.entry-list`, `.entry-row`, `.entry-head`, `.entry-title`, `.entry-date`, `.entry-desc`, `.entry`, `.entry-detail-head`, `.people-list`, `.quotes`, `.quote`, `blockquote`, `cite`). Styling these now means later tasks need no CSS changes.
- Produces: the finished visual style; no exported symbols.

- [ ] **Step 1: Replace `src/css/style.css` with the full stylesheet**

```css
:root {
  --bg: #faf9f6;
  --text: #1a1a1a;
  --muted: #a3a3a3;
  --rule: #e5e3dd;
  --serif: "Newsreader", Georgia, "Times New Roman", serif;
  --sans: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial,
    sans-serif;
  --content-width: 620px;
}

* {
  box-sizing: border-box;
}

html {
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: var(--sans);
  font-size: 15px;
  line-height: 1.65;
}

/* ---- Layout: sidebar + content ---- */
.layout {
  display: flex;
  gap: 2.5rem;
  max-width: 980px;
  margin: 0 auto;
  padding: 5.5rem 1.5rem 4rem;
  animation: fade-in 0.6s ease both;
}

.sidebar {
  flex: 0 0 110px;
  border-right: 1px solid var(--rule);
  padding-right: 1.5rem;
}

.sidebar ul {
  list-style: none;
  margin: 0;
  padding: 0;
  text-align: right;
}

.sidebar li {
  margin: 0 0 0.35rem;
}

.nav-link {
  font-family: var(--serif);
  font-style: italic;
  font-size: 1.05rem;
  color: var(--muted);
  text-decoration: none;
  transition: color 0.2s ease;
}

.nav-link:hover {
  color: var(--text);
}

.nav-link.active {
  color: var(--text);
}

.content {
  flex: 1 1 auto;
  max-width: var(--content-width);
  min-width: 0;
}

/* ---- Typography ---- */
.page-title {
  font-family: var(--sans);
  font-size: 1rem;
  font-weight: 700;
  margin: 0 0 1.5rem;
}

.prose p {
  text-align: justify;
  hyphens: auto;
  margin: 0 0 1.1rem;
}

a {
  color: var(--text);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.rule {
  border: none;
  border-top: 1px solid var(--rule);
  margin: 2rem 0 1.25rem;
}

.social a {
  font-size: 0.9rem;
}

/* ---- Shared list (experiences / projects / awards) ---- */
.entry-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.entry-row {
  margin: 0 0 1.1rem;
}

.entry-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
}

.entry-title {
  color: var(--text);
}

a.entry-title {
  text-decoration: none;
}

a.entry-title:hover {
  text-decoration: underline;
}

.entry-date {
  color: var(--muted);
  font-size: 0.9rem;
  white-space: nowrap;
}

.entry-desc {
  color: var(--muted);
  margin: 0.15rem 0 0;
  font-size: 0.92rem;
}

/* ---- Detail page (experiences / projects) ---- */
.entry-detail-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.entry-detail-head .page-title {
  margin: 0;
}

/* ---- Blockquotes (detail bodies + quotes page) ---- */
blockquote {
  border-left: 2px solid var(--rule);
  margin: 1.75rem 0;
  padding: 0.1rem 0 0.1rem 1.25rem;
  font-family: var(--serif);
  font-style: italic;
  font-size: 1.1rem;
  line-height: 1.55;
}

blockquote p {
  margin: 0 0 0.5rem;
  text-align: left;
}

blockquote cite {
  display: block;
  font-family: var(--sans);
  font-style: normal;
  font-size: 0.85rem;
  color: var(--muted);
}

/* ---- People page ---- */
.people-list {
  margin: 1.25rem 0 0;
  padding-left: 1.25rem;
}

.people-list li {
  margin: 0 0 0.35rem;
}

/* ---- Quotes page ---- */
.quotes blockquote {
  margin: 1.5rem 0;
}

/* ---- Responsive: stack on mobile ---- */
@media (max-width: 640px) {
  .layout {
    flex-direction: column;
    gap: 1.25rem;
    padding: 2.5rem 1.25rem 3rem;
  }

  .sidebar {
    flex: none;
    border-right: none;
    border-bottom: 1px solid var(--rule);
    padding: 0 0 1rem;
  }

  .sidebar ul {
    text-align: left;
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1.1rem;
  }

  .sidebar li {
    margin: 0;
  }

  .content {
    max-width: none;
  }

  .prose p {
    text-align: left;
    hyphens: manual;
  }
}

@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .layout {
    animation: none;
  }
}
```

- [ ] **Step 2: Verify the stylesheet builds through to output**

Run: `npx @11ty/eleventy`
Then: `grep -q "fade-in" _site/css/style.css && grep -q "max-width: 640px" _site/css/style.css && echo OK`
Expected: prints `OK`.

- [ ] **Step 3: Visual spot-check (manual)**

Run: `npm start`
Open `http://localhost:8080/`. Confirm: cream background, right-aligned italic-serif nav with `about` in solid black and others gray, thin vertical divider, justified body text, underlined inline link. Resize below 640px: nav moves to top as a horizontal row, divider becomes horizontal, body text left-aligns. Stop the server with Ctrl+C.

- [ ] **Step 4: Commit**

```bash
git add src/css/style.css
git commit -m "feat: full reference-matching styling and responsive layout"
```

---

### Task 3: Experiences section (list + detail pages)

**Files:**
- Create: `src/_includes/list.njk` (shared list layout for experiences/projects/awards)
- Create: `src/_includes/entry.njk` (shared detail layout for experiences/projects)
- Create: `src/experiences/experiences.json` (directory data)
- Create: `src/experiences/goodbye-procore.md` (sample item)
- Create: `src/experiences/founding-celest.md` (sample item)
- Create: `src/experiences.njk` (the `/experiences/` list page)

**Interfaces:**
- Consumes: `base.njk` layout and the `readableDate` filter (Task 1); list/detail CSS classes (Task 2).
- Produces:
  - `list.njk` layout: reads page front matter `collection` (string) and renders `collections[collection]` newest-first into `.entry-list`. Each row links to `item.url` only when truthy (awards items have `url === false`).
  - `entry.njk` layout: renders front matter `title` + `page.date` (via `readableDate`) + Markdown `content` into `.prose`.
  - Directory-data contract for content folders: each item carries front matter `title` (string), `date` (YYYY-MM-DD), `description` (string, one line); experiences/projects items also carry a Markdown body.

- [ ] **Step 1: Create `src/_includes/list.njk`**

```njk
---
layout: base.njk
---
<h1 class="page-title">{{ title }}</h1>
<ul class="entry-list">
  {% for item in collections[collection] | reverse %}
  <li class="entry-row">
    <div class="entry-head">
      {% if item.url %}
      <a class="entry-title" href="{{ item.url | url }}">{{ item.data.title }}</a>
      {% else %}
      <span class="entry-title">{{ item.data.title }}</span>
      {% endif %}
      <span class="entry-date">{{ item.date | readableDate }}</span>
    </div>
    {% if item.data.description %}
    <p class="entry-desc">{{ item.data.description }}</p>
    {% endif %}
  </li>
  {% endfor %}
</ul>
```

- [ ] **Step 2: Create `src/_includes/entry.njk`**

```njk
---
layout: base.njk
---
<article class="entry">
  <header class="entry-detail-head">
    <h1 class="page-title">{{ title }}</h1>
    <span class="entry-date">{{ page.date | readableDate }}</span>
  </header>
  <div class="prose">{{ content | safe }}</div>
</article>
```

- [ ] **Step 3: Create `src/experiences/experiences.json`**

```json
{
  "tags": "experiences",
  "layout": "entry.njk",
  "active": "experiences"
}
```

- [ ] **Step 4: Create `src/experiences/goodbye-procore.md`**

```markdown
---
title: Goodbye, Procore
date: 2021-11-21
description: Why I left a stable job to bet on myself.
---

This is placeholder detail copy for an experience. Replace it with your own
writing. Paragraphs are justified to match the reference.

A second paragraph, with an inline [link](https://example.com) to demonstrate
the underlined redirect style inside detail content.

> You cannot swim for new horizons until you have courage to lose sight of the
> shore.
>
> <cite>— William Faulkner</cite>

A closing paragraph after the styled blockquote.
```

- [ ] **Step 5: Create `src/experiences/founding-celest.md`**

```markdown
---
title: Why I Founded Celest
date: 2024-11-21
description: A short note on starting something of my own.
---

Placeholder detail copy for a second experience so the list has more than one
row and sorts newest-first correctly.
```

- [ ] **Step 6: Create `src/experiences.njk`**

```njk
---
layout: list.njk
active: experiences
title: Experiences
collection: experiences
---
```

- [ ] **Step 7: Verify the list page shows both items newest-first with descriptions**

Run: `npx @11ty/eleventy`
Then:
```bash
test -f _site/experiences/index.html \
  && grep -q "Why I Founded Celest" _site/experiences/index.html \
  && grep -q "Goodbye, Procore" _site/experiences/index.html \
  && grep -q "A short note on starting something of my own." _site/experiences/index.html \
  && echo OK
```
Expected: prints `OK`.

- [ ] **Step 8: Verify a detail page renders with title, date, and blockquote**

Run:
```bash
test -f _site/experiences/goodbye-procore/index.html \
  && grep -q "Goodbye, Procore" _site/experiences/goodbye-procore/index.html \
  && grep -q "Nov 21, 2021" _site/experiences/goodbye-procore/index.html \
  && grep -q "<blockquote>" _site/experiences/goodbye-procore/index.html \
  && echo OK
```
Expected: prints `OK`.

- [ ] **Step 9: Verify newest-first order (Celest 2024 appears before Procore 2021)**

Run: `awk '/Why I Founded Celest/{c=NR} /Goodbye, Procore/{p=NR} END{ if (c < p) print "OK"; else print "WRONG ORDER" }' _site/experiences/index.html`
Expected: prints `OK`.

- [ ] **Step 10: Commit**

```bash
git add src/_includes/list.njk src/_includes/entry.njk src/experiences/ src/experiences.njk
git commit -m "feat: experiences section with shared list and detail layouts"
```

---

### Task 4: Projects section (list + detail pages)

**Files:**
- Create: `src/projects/projects.json` (directory data)
- Create: `src/projects/core-ranger.md` (sample item)
- Create: `src/projects/this-website.md` (sample item)
- Create: `src/projects.njk` (the `/projects/` list page)

**Interfaces:**
- Consumes: `list.njk`, `entry.njk` (Task 3); same item front-matter contract.
- Produces: `collections.projects`; `/projects/` list page and `/projects/<slug>/` detail pages.

- [ ] **Step 1: Create `src/projects/projects.json`**

```json
{
  "tags": "projects",
  "layout": "entry.njk",
  "active": "projects"
}
```

- [ ] **Step 2: Create `src/projects/core-ranger.md`**

```markdown
---
title: Core Ranger
date: 2025-01-15
description: Building AI for wholesale.
---

Placeholder detail copy for a project. Replace with a real write-up. Same
layout and styling as experiences detail pages.
```

- [ ] **Step 3: Create `src/projects/this-website.md`**

```markdown
---
title: This Website
date: 2026-06-22
description: A modular personal site built with Eleventy.
---

Placeholder detail copy describing how this site was built.
```

- [ ] **Step 4: Create `src/projects.njk`**

```njk
---
layout: list.njk
active: projects
title: Projects
collection: projects
---
```

- [ ] **Step 5: Verify the projects list and a detail page build**

Run: `npx @11ty/eleventy`
Then:
```bash
test -f _site/projects/index.html \
  && grep -q "Core Ranger" _site/projects/index.html \
  && grep -q "Building AI for wholesale." _site/projects/index.html \
  && test -f _site/projects/this-website/index.html \
  && grep -q "Jun 22, 2026" _site/projects/this-website/index.html \
  && echo OK
```
Expected: prints `OK`.

- [ ] **Step 6: Commit**

```bash
git add src/projects/ src/projects.njk
git commit -m "feat: projects section reusing shared layouts"
```

---

### Task 5: Awards section (list only, no detail pages)

**Files:**
- Create: `src/awards/awards.json` (directory data, `permalink: false`)
- Create: `src/awards/dean-list.md` (sample item)
- Create: `src/awards/hackathon-winner.md` (sample item)
- Create: `src/awards.njk` (the `/awards/` list page)

**Interfaces:**
- Consumes: `list.njk` (Task 3). Awards items have NO body and `permalink: false`, so they appear in `collections.awards` with `url === false` and `list.njk` renders them as static (non-linked) rows.
- Produces: `collections.awards`; `/awards/` list page only (no per-item pages).

- [ ] **Step 1: Create `src/awards/awards.json`**

```json
{
  "tags": "awards",
  "active": "awards",
  "permalink": false
}
```

- [ ] **Step 2: Create `src/awards/dean-list.md`**

```markdown
---
title: Dean's List
date: 2019-05-01
description: Recognized for academic standing.
---
```

- [ ] **Step 3: Create `src/awards/hackathon-winner.md`**

```markdown
---
title: Hackathon Winner
date: 2023-09-10
description: First place, regional 24-hour hackathon.
---
```

- [ ] **Step 4: Create `src/awards.njk`**

```njk
---
layout: list.njk
active: awards
title: Awards
collection: awards
---
```

- [ ] **Step 5: Verify awards list builds and rows are NOT links**

Run: `npx @11ty/eleventy`
Then:
```bash
test -f _site/awards/index.html \
  && grep -q "Hackathon Winner" _site/awards/index.html \
  && grep -q "First place, regional 24-hour hackathon." _site/awards/index.html \
  && echo LIST_OK
```
Expected: prints `LIST_OK`.

- [ ] **Step 6: Verify NO detail pages were generated for awards**

Run: `test ! -e _site/awards/hackathon-winner && test ! -e _site/awards/dean-list && echo NO_DETAIL_OK`
Expected: prints `NO_DETAIL_OK`.

- [ ] **Step 7: Verify the award title is rendered as static text, not an anchor**

Run: `awk '/Hackathon Winner/{print}' _site/awards/index.html | grep -q "entry-title\">Hackathon Winner</span>" && echo STATIC_OK`
Expected: prints `STATIC_OK` (rendered inside a `<span class="entry-title">`, not an `<a>`).

- [ ] **Step 8: Commit**

```bash
git add src/awards/ src/awards.njk
git commit -m "feat: awards section as list-only (no detail pages)"
```

---

### Task 6: People page

**Files:**
- Create: `src/_data/people.json`
- Create: `src/people.njk`

**Interfaces:**
- Consumes: `base.njk` (Task 1), `.people-list` CSS (Task 2).
- Produces: `/people/` page rendering `people` global data. Each entry: `name` (string), `url` (string), optional `links` (array of `{label, url}`).

- [ ] **Step 1: Create `src/_data/people.json`**

```json
[
  {
    "name": "Albert Einstein",
    "url": "https://en.wikipedia.org/wiki/Albert_Einstein"
  },
  {
    "name": "Andy Matuschak",
    "url": "https://andymatuschak.org/",
    "links": [{ "label": "twitter", "url": "https://twitter.com/andy_matuschak" }]
  },
  {
    "name": "Carl Sagan",
    "url": "https://en.wikipedia.org/wiki/Carl_Sagan"
  }
]
```

- [ ] **Step 2: Create `src/people.njk`**

```njk
---
layout: base.njk
active: people
title: People
---
<h1 class="page-title">People</h1>
<div class="prose">
  <p>
    This list is a collection of the thinkers, writers, and builders who have
    influenced me. Replace with your own intro.
  </p>
</div>
<ul class="people-list">
  {% for p in people %}
  <li>
    <a href="{{ p.url }}">{{ p.name }}</a>{% if p.links %}{% for l in p.links %}
    (<a href="{{ l.url }}">{{ l.label }}</a>){% endfor %}{% endif %}
  </li>
  {% endfor %}
</ul>
```

- [ ] **Step 3: Verify people page builds with names and a secondary link**

Run: `npx @11ty/eleventy`
Then:
```bash
test -f _site/people/index.html \
  && grep -q "Albert Einstein" _site/people/index.html \
  && grep -q "andy_matuschak" _site/people/index.html \
  && grep -q "twitter" _site/people/index.html \
  && echo OK
```
Expected: prints `OK`.

- [ ] **Step 4: Commit**

```bash
git add src/_data/people.json src/people.njk
git commit -m "feat: people page rendered from data file"
```

---

### Task 7: Quotes page

**Files:**
- Create: `src/_data/quotes.json`
- Create: `src/quotes.njk`

**Interfaces:**
- Consumes: `base.njk` (Task 1), `blockquote`/`cite`/`.quotes` CSS (Task 2).
- Produces: `/quotes/` page rendering `quotes` global data. Each entry: `text` (string), `attribution` (string).

- [ ] **Step 1: Create `src/_data/quotes.json`**

```json
[
  {
    "text": "Be humble for you are made of earth. Be noble for you are made of stars.",
    "attribution": "Serbian proverb"
  },
  {
    "text": "If you can't explain it to a six year old, you don't understand it yourself.",
    "attribution": "Albert Einstein"
  }
]
```

- [ ] **Step 2: Create `src/quotes.njk`**

```njk
---
layout: base.njk
active: quotes
title: Quotes
---
<div class="quotes">
  {% for q in quotes %}
  <blockquote class="quote">
    <p>{{ q.text }}</p>
    <cite>— {{ q.attribution }}</cite>
  </blockquote>
  {% endfor %}
</div>
```

- [ ] **Step 3: Verify quotes page builds with text and attribution**

Run: `npx @11ty/eleventy`
Then:
```bash
test -f _site/quotes/index.html \
  && grep -q "made of stars" _site/quotes/index.html \
  && grep -q "Serbian proverb" _site/quotes/index.html \
  && grep -q "<blockquote" _site/quotes/index.html \
  && echo OK
```
Expected: prints `OK`.

- [ ] **Step 4: Commit**

```bash
git add src/_data/quotes.json src/quotes.njk
git commit -m "feat: quotes page rendered from data file"
```

---

### Task 8: GitHub Pages deployment + README

**Files:**
- Create: `.github/workflows/deploy.yml`
- Create: `README.md`

**Interfaces:**
- Consumes: `npm run build` (Task 1), `pathPrefix`/`PATH_PREFIX` wiring (Task 1).
- Produces: automated deploy to GitHub Pages on push to `main`.

- [ ] **Step 1: Create `.github/workflows/deploy.yml`**

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: npm
      - run: npm ci
      - run: npm run build
        env:
          # Project repo (served at /<repo-name>/). For a user/org site
          # (username.github.io) OR a custom domain, set this to "/" instead.
          PATH_PREFIX: /${{ github.event.repository.name }}/
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: _site

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Create `README.md`** (use 4-space-indented code blocks exactly as shown — no backtick fences)

```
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
```

- [ ] **Step 3: Verify the workflow file is valid YAML and the build still passes**

Run: `npm run build && python3 -c "import yaml,sys; yaml.safe_load(open('.github/workflows/deploy.yml')); print('YAML_OK')"`
Expected: build completes, prints `YAML_OK`.

- [ ] **Step 4: Verify a project-prefix build rewrites internal links correctly**

Run: `PATH_PREFIX=/Portfolio/ npx @11ty/eleventy && grep -q 'href="/Portfolio/experiences/"' _site/index.html && grep -q 'href="/Portfolio/css/style.css"' _site/index.html && echo PREFIX_OK`
Expected: prints `PREFIX_OK` (the `| url` filter applied the prefix to nav and CSS links).

- [ ] **Step 5: Reset the default-prefix build**

Run: `npx @11ty/eleventy`
Expected: build completes (restores root-prefix output for local use).

- [ ] **Step 6: Commit**

```bash
git add .github/workflows/deploy.yml README.md
git commit -m "ci: GitHub Pages deploy workflow and README"
```

---

## Post-implementation notes

- **Enable Pages:** after first push, go to repo Settings → Pages → Source → "GitHub Actions".
- **Repo type:** confirm whether this is a project repo (default, `/<repo>/` prefix) or a `username.github.io` / custom-domain site (set `PATH_PREFIX: "/"`).
- **Replace placeholder content:** about copy, social URLs in `site.js`, and the sample experiences/projects/awards/people/quotes with real content.
