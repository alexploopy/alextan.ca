module.exports = function (eleventyConfig) {
  // Static assets / machinery live outside the content dir; map them to clean
  // output paths. Photography images live in content/ but are served from /img.
  eleventyConfig.addPassthroughCopy({ "src/css": "css" });
  eleventyConfig.addPassthroughCopy({ "src/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/img": "img" });
  eleventyConfig.addPassthroughCopy({ "content/photography": "img/photography" });
  eleventyConfig.addPassthroughCopy({ "content/logos": "img/logos" });

  // The content authoring guide is documentation, not a page.
  eleventyConfig.ignores.add("content/README.md");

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

  // Standalone Markdown images become <figure> with an optional <figcaption>
  // (from the image title). Inline images stay plain <img>. No dependency.
  eleventyConfig.amendLibrary("md", (md) => {
    md.core.ruler.before("linkify", "image_figures", (state) => {
      const tokens = state.tokens;
      for (let i = 1; i < tokens.length - 1; i++) {
        const inline = tokens[i];
        const open = tokens[i - 1];
        const close = tokens[i + 1];
        if (inline.type !== "inline") continue;
        if (open.type !== "paragraph_open" || close.type !== "paragraph_close")
          continue;
        if (!inline.children || inline.children.length !== 1) continue;
        const image = inline.children[0];
        if (image.type !== "image") continue;

        open.type = "figure_open";
        open.tag = "figure";
        open.attrSet("class", "figure");
        close.type = "figure_close";
        close.tag = "figure";

        const title = image.attrGet("title");
        if (title) {
          const Token = state.Token;
          const capOpen = new Token("figcaption_open", "figcaption", 1);
          const capText = new Token("text", "", 0);
          capText.content = title;
          const capClose = new Token("figcaption_close", "figcaption", -1);
          inline.children.push(capOpen, capText, capClose);
          image.attrs = image.attrs.filter((a) => a[0] !== "title");
        }
      }
    });
  });

  return {
    dir: {
      input: "content",
      includes: "../src/_includes",
      data: "_data",
      output: "_site",
    },
    // Set per repo type at deploy time via env (see deploy task). Defaults to root.
    pathPrefix: process.env.PATH_PREFIX || "/",
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
};
