module.exports = function (eleventyConfig) {
  // Copy the CSS folder through to the output verbatim.
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/js");
  eleventyConfig.addPassthroughCopy("src/img");

  // "2021-11-21" -> "Nov 21, 2021" (force UTC to avoid off-by-one).
  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return new Date(dateObj).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  });

  // Per-page scroll navigation targets. Computed at render time (NOT in
  // eleventyComputed, where `collections` is not yet fully built).
  // Returns root-relative URLs ("" = stop); the template applies `| url`.
  eleventyConfig.addFilter("scrollNav", (url, collections, active, nav) => {
    if (!url) return { next: "", prev: "" };

    const navUrls = (nav || []).map((n) => n.url);
    const navIdx = navUrls.indexOf(url);

    // Main nav page: linear, stop at both ends.
    if (navIdx !== -1) {
      return {
        prev: navIdx > 0 ? navUrls[navIdx - 1] : "",
        next: navIdx < navUrls.length - 1 ? navUrls[navIdx + 1] : "",
      };
    }

    // Detail page: traverse within its section in display order (newest-first),
    // returning to the section list at either boundary.
    const listUrl = "/" + active + "/";
    const items = ((collections && collections[active]) || [])
      .slice()
      .reverse();
    const i = items.findIndex((item) => item.url === url);
    if (i === -1) return { next: "", prev: "" };

    return {
      prev: i > 0 ? items[i - 1].url : listUrl,
      next: i < items.length - 1 ? items[i + 1].url : listUrl,
    };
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
