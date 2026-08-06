/*
  ─────────────────────────────────────────────────────────────────────────────
  The single definition of "disabled", used by content/content.11tydata.js to
  decide which pages get written.

  Assets belonging to disabled pages are handled separately, by the unreferenced
  image sweep in .eleventy.js — that sweep is a superset of "assets of disabled
  pages", so there's nothing image-related to track here.
  ─────────────────────────────────────────────────────────────────────────────
*/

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

module.exports = { isDisabled, disabledSections };
