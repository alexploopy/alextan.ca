const { eleventyImageTransformPlugin } = require("@11ty/eleventy-img");
const fs = require("fs");
const path = require("path");
const img = require("./image.config.js");
const { disabledAssets } = require("./lib/disabled.js");

// Read a JSON file relative to this config, fresh each call (so `--serve`
// picks up edits), returning `fallback` if it's missing or invalid.
const readJSON = (rel, fallback) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(__dirname, rel), "utf8"));
  } catch {
    return fallback;
  }
};

module.exports = function (eleventyConfig) {
  // Section data lives next to each section, not in _data (only site.js is a
  // true global). These expose the same variable names the templates already
  // use, sourced from each section's own folder. Watched so edits live-reload.
  const SECTION_DATA = {
    photography: "content/photography/photography.json",
    people: "content/people/people.json",
    quotes: "content/quotes/quotes.json",
    awards: "content/awards/list.json",
    projectOrder: "content/projects/order.json",
  };
  for (const [name, rel] of Object.entries(SECTION_DATA)) {
    eleventyConfig.addGlobalData(name, () => readJSON(rel, []));
    eleventyConfig.addWatchTarget(rel);
  }
  // WebP-only responsive delivery: rewrite <img> in output HTML into responsive
  // WebP variants (no AVIF, no original-format fallback — the policy is webp
  // everywhere). Sources are already optimized .webp on disk (the pre-commit
  // hook converts + caps them). See image.config.js.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    extensions: "html",
    formats: ["webp"],
    widths: [...img.WIDTHS, "auto"],
    defaultAttributes: {
      loading: "lazy",
      decoding: "async",
      sizes: "(max-width: 700px) 100vw, 700px",
    },
    sharpWebpOptions: { quality: img.WEBP_QUALITY },
    // Leave SVGs as-is — vector logos must never be rasterized.
    svgShortCircuit: true,
  });

  // Static assets / machinery. Image sources live under content/img/ so their
  // on-disk paths mirror their /img/ URLs (required for the image transform to
  // resolve absolute <img src="/img/..."> references). The transform emits the
  // optimized variants; this passthrough also copies originals (fallback) and
  // SVGs verbatim.
  eleventyConfig.addPassthroughCopy({ "src/css": "css" });
  eleventyConfig.addPassthroughCopy({ "src/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/img": "img" });
  eleventyConfig.addPassthroughCopy({ "content/img": "img" });
  // Serve the root favicon.ico at the site root (/favicon.ico). Browsers and SEO
  // crawlers auto-request this exact path, so it must 200 from the build output
  // (the source .ico lives in the project root, outside content/, so without this
  // passthrough it never reaches _site/).
  eleventyConfig.addPassthroughCopy({ "favicon.ico": "favicon.ico" });

  // The content authoring guide is documentation, not a page.
  eleventyConfig.ignores.add("content/README.md");

  // Drop disabled sections from the sidebar, the prefetch hints, and the scroll
  // order. site.nav deliberately keeps the full list (label, url, position) so
  // re-enabling is a one-word edit — this filter is what hides them.
  eleventyConfig.addFilter("enabledOnly", (nav) =>
    (nav || []).filter((entry) => entry.enabled !== false)
  );

  // content/img is copied wholesale, so a disabled page's images would still
  // ship and stay fetchable at a guessable URL even though its HTML is gone.
  // Sweep those up once the build has written everything, but only when nothing
  // still on the site references them (a logo shared with a live entry stays).
  eleventyConfig.on("eleventy.after", ({ dir }) => {
    const candidates = disabledAssets(require("./content/_data/site.js"));
    if (!candidates.length) return;

    const html = [];
    const walk = (d) => {
      for (const item of fs.readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, item.name);
        if (item.isDirectory()) walk(full);
        else if (/\.(html|css|js)$/.test(item.name)) html.push(fs.readFileSync(full, "utf8"));
      }
    };
    walk(dir.output);
    const published = html.join("\n");

    for (const asset of candidates) {
      // The image transform emits hashed variants, so match on the basename to
      // catch a still-referenced original under any generated filename.
      const base = path.basename(asset, path.extname(asset));
      if (published.includes(asset) || published.includes(base)) continue;

      const onDisk = path.join(dir.output, asset.replace(/^\//, ""));
      if (fs.existsSync(onDisk)) {
        fs.rmSync(onDisk);
        console.log(`[11ty] Pruned asset of disabled page: ${asset}`);
      }
    }
  });

  // "2021-11-21" -> "Nov 21, 2021" (force UTC to avoid off-by-one).
  eleventyConfig.addFilter("readableDate", (dateObj) => {
    return new Date(dateObj).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  });

  // Section display order, shared by the list page and scroll navigation so
  // both agree. Projects follow an explicit, hand-maintained order list
  // (content/projects/order.json — an array of project filenames without
  // ".md"); anything not listed falls to the end, alphabetically by title.
  // Every other section is newest-first by date.
  const orderEntries = (items, name, order) => {
    const arr = (items || []).slice();
    if (name === "projects") {
      const ord = order || [];
      const rank = (item) => {
        const i = ord.indexOf(item.fileSlug);
        return i === -1 ? Infinity : i;
      };
      return arr.sort((a, b) => {
        const ra = rank(a);
        const rb = rank(b);
        if (ra !== rb) return ra - rb;
        return String(a.data.title).localeCompare(String(b.data.title));
      });
    }
    return arr.sort((a, b) => b.date - a.date);
  };
  eleventyConfig.addFilter("order", orderEntries);

  // Resolve a `{ "ref": "<slug>" }` awards-list entry to its collection item
  // (the .md file content/awards/<slug>.md) so detailed awards can be ordered
  // from list.json while their content lives in the .md. Returns undefined if
  // no match (the template then skips the entry).
  eleventyConfig.addFilter("findBySlug", (collection, slug) =>
    (collection || []).find((item) => item.fileSlug === slug)
  );

  // Per-page scroll navigation targets. Computed at render time (NOT in
  // eleventyComputed, where `collections` is not yet fully built).
  // Returns root-relative URLs ("" = stop); the template applies `| url`.
  eleventyConfig.addFilter("scrollNav", (url, collections, active, nav, projectOrder) => {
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

    // Detail page: traverse within its section in display order, returning to
    // the section list at either boundary.
    const listUrl = "/" + active + "/";
    const items = orderEntries((collections && collections[active]) || [], active, projectOrder);
    const i = items.findIndex((item) => item.url === url);
    if (i === -1) return { next: "", prev: "" };

    return {
      prev: i > 0 ? items[i - 1].url : listUrl,
      next: i < items.length - 1 ? items[i + 1].url : listUrl,
    };
  });

  // Standalone Markdown images become <figure> with an optional <figcaption>
  // (from the image title). Inline images stay plain <img>. No dependency.
  // We also capture the configured markdown-it instance so the `mdInline`
  // filter below renders short data-driven strings (quote attributions, etc.)
  // with the same inline Markdown rules as the page body.
  let mdLib;
  eleventyConfig.amendLibrary("md", (md) => {
    mdLib = md;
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
          const capClose = new Token("figcaption_close", "figcaption", -1);
          // Render the caption as inline Markdown so links and emphasis work —
          // e.g. `[text](url)` becomes a real <a>. parseInline returns a single
          // block token whose `.children` are the parsed inline tokens; splice
          // them between the figcaption open/close. (Note: the caption is the
          // image title, delimited by quotes, so use Markdown link syntax —
          // not raw <a href="…"> — to avoid breaking the title's quoting.)
          const parsed = md.parseInline(title, state.env);
          const capChildren = (parsed[0] && parsed[0].children) || [];
          inline.children.push(capOpen, ...capChildren, capClose);
          image.attrs = image.attrs.filter((a) => a[0] !== "title");
        }
      }
    });
  });

  // Render a short string as inline Markdown (no wrapping <p>), so data-driven
  // fields can contain links/emphasis — e.g. a quote attribution
  // "Alex Tan via [X](https://…)". Use with `| safe`. Falls back to the raw
  // string if the library isn't ready yet.
  eleventyConfig.addFilter("mdInline", (s) => {
    if (!s) return "";
    return mdLib ? mdLib.renderInline(String(s)) : String(s);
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
