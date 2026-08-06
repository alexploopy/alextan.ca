/*
  ─────────────────────────────────────────────────────────────────────────────
  The single definition of "disabled", shared by the two places that need it:

    • content/content.11tydata.js — stops disabled pages being written
    • .eleventy.js                — prunes assets those pages left behind

  Keeping one implementation means the build can't disagree with itself about
  what is and isn't published.
  ─────────────────────────────────────────────────────────────────────────────
*/

const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");

const CONTENT_DIR = path.join(__dirname, "..", "content");

/** Nav keys switched off in content/_data/site.js. */
const disabledSections = (site) =>
  new Set(
    ((site && site.nav) || [])
      .filter((entry) => entry.enabled === false)
      .map((entry) => entry.key)
  );

/**
 * Is this page disabled? Takes an Eleventy data object, so `site` and `active`
 * arrive via the normal data cascade — no file reads, no require cache to bust.
 */
const isDisabled = (data) => {
  if (!data) return false;
  if (data.enabled === false) return true;
  return disabledSections(data.site).has(data.active);
};

/** Every content file, recursively (.md and .njk). */
const contentFiles = (dir = CONTENT_DIR) => {
  const out = [];
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) out.push(...contentFiles(full));
    else if (/\.(md|njk)$/.test(item.name)) out.push(full);
  }
  return out;
};

/**
 * Site-root-absolute /img/... paths belonging to pages that won't be built.
 *
 * Re-reads front matter rather than recording during render, because disabled
 * pages are never rendered — there's no hook to capture them from. Covers the
 * `logo:` field and any /img/ reference in the body (Markdown, HTML, or bare).
 */
const disabledAssets = (site) => {
  const sections = disabledSections(site);
  const assets = new Set();

  for (const file of contentFiles()) {
    const { data, content } = matter(fs.readFileSync(file, "utf8"));

    // `active` is usually inherited from the section's directory data rather
    // than written in the file, so fall back to the containing folder name.
    const section = data.active || path.basename(path.dirname(file));
    if (data.enabled !== false && !sections.has(section)) continue;

    if (typeof data.logo === "string") assets.add(data.logo);
    for (const match of content.matchAll(/\/img\/[\w./-]+/g)) assets.add(match[0]);
  }

  return [...assets].filter((asset) => asset.startsWith("/img/"));
};

module.exports = { isDisabled, disabledSections, disabledAssets, contentFiles };
