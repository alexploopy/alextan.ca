/*
  ─────────────────────────────────────────────────────────────────────────────
  Page enable/disable (applies to every page, since `dir.input` is content/).

  A page is disabled when either:
    • its own front matter sets `enabled: false`, or
    • the nav entry whose `key` matches the page's `active` sets `enabled: false`
      (see content/_data/site.js).

  Disabled pages are not written at all, so the URL 404s rather than lingering
  as an unlinked-but-live page. They're also kept out of collections, so list
  pages, prefetch hints, and the scroll order skip them.

  Disabling a section cascades to its detail pages for free: every entry
  inherits `active` from its section's directory data (e.g. experiences.json),
  so turning off "experiences" also drops /experiences/shopify/ and siblings.

  To disable a whole section:  set enabled: false on its content/_data/site.js
                               nav entry (keeps label/url/position for re-enabling)
  To disable a single entry:   add `enabled: false` to that file's front matter

  Note: this controls what the built site serves. Source files stay in the repo,
  which is public — see docs/superpowers/specs for the full note.
  ─────────────────────────────────────────────────────────────────────────────
*/

// Shared with .eleventy.js so the asset prune uses the exact same rule.
const { isDisabled } = require("../lib/disabled.js");

module.exports = {
  eleventyComputed: {
    // Returning the existing value when enabled leaves Eleventy's default
    // permalink behaviour untouched (about.njk's explicit `permalink: /`
    // included); `false` suppresses output entirely.
    permalink: (data) => (isDisabled(data) ? false : data.permalink),
    eleventyExcludeFromCollections: (data) =>
      isDisabled(data) ? true : data.eleventyExcludeFromCollections,
  },
};
