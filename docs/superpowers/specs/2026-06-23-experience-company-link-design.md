# Experience detail page: link company name to company site

## Goal

On an experience **detail page**, let visitors reach the company's website
natively by clicking the company name. The list page is unchanged (the name
there still navigates to the detail page).

## Data

Add an optional `website:` field to experience front matter:

```yaml
website: https://www.shopify.com
```

- `website` (not `url`) because `url` is reserved by Eleventy for the page's
  own permalink.
- Optional. Experiences without it render exactly as today (plain heading).

## Template — `src/_includes/entry.njk`

Extract a small `linkedTitle(logo, title, website)` macro that renders the
logo (if any) followed by the title. When `website` is set, the **title text**
is wrapped in an external anchor:

```html
<a class="entry-company-link" href="{{ website }}"
   target="_blank" rel="noopener noreferrer">{{ title }}</a>
```

The logo stays outside the link. Both header branches (the experience grid and
the generic `else` branch) use the macro, so the same `website` field would
work for project detail pages later — but no project gets it unless requested.

When `website` is absent, the title renders as the plain `<h1>` it is now.

## Styling — `src/css/style.css`

Mirror the existing list-link affordance (`a.entry-title` with its persistent
`→` and hover nudge), but signal "off-site":

- Persistent external glyph **↗** (`\2197`) after the company name, in
  `--muted`, for always-visible discoverability.
- Subtle hover cue: heading color at rest → link color + underline, glyph
  shifts to `--text` with a small `translate` nudge.

This distinguishes off-site links (`↗`) from in-site list links (`→`).

## Behavior decisions

- Opens in a **new tab** (`target="_blank"` + `rel="noopener noreferrer"`),
  since the destination leaves the portfolio.
- Only the company name is interactive on the detail page.

## Content

Add `website:` to experiences with an obvious public site (Shopify, Digitera,
Storytellers.ai, WATonomous). Endex already links inline in its body; add the
field there too for consistency.

## Out of scope

- No changes to the list page.
- No `website` field added to projects (the template supports it; content
  does not opt in yet).
