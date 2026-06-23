// Single source of truth for image standardization, shared by the commit-time
// image tool (scripts/precommit-images.js) and the Eleventy build (.eleventy.js).
// Policy: every raster image is WebP — sources on disk and delivered variants.
module.exports = {
  // --- Source cap (enforced in place by the pre-commit hook) ---
  MAX_EDGE: 1600, // px; longest edge any committed raster image may have
  MAX_KB: 300, // per-image byte budget for committed sources
  QUALITY_FLOOR: 40, // don't compress WebP below this before shrinking edge
  QUALITY_STEP: 8, // quality decrement per budget-enforcement pass
  EDGE_SHRINK: 0.85, // edge multiplier once quality floor is hit
  MIN_EDGE: 600, // hard floor; stop shrinking here even if over budget

  // --- Delivery (responsive WebP variants generated at build time) ---
  WIDTHS: [400, 800, 1200, 1600],
  WEBP_QUALITY: 76,

  // Raster inputs the optimizer accepts; non-webp ones are converted to .webp.
  RASTER_EXT: [".jpg", ".jpeg", ".png", ".webp"],
};
