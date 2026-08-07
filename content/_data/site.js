/*
  ─────────────────────────────────────────────────────────────────────────────
  Site-wide settings (the live config is below).

  Fields:
    Required:  name     — your name; home <h1> and the browser-tab <title> (every page)
               tagline  — short tagline for the site
               nav      — sidebar links AND the order pages scroll through;
                          each entry is { key, label, url } where:
                            key   — matches a page's `active:` to highlight the link
                            label — text shown in the sidebar
                            url   — link target (root-relative)
               social   — links rendered on the About page; each entry is
                          { label, url } where:
                            label — link text
                            url   — link target

    Optional:  enabled  — set `enabled: false` on a nav entry to take that
                          section off the site: the page isn't built (the URL
                          404s), it leaves the sidebar, prefetch hints and
                          scroll order, its detail pages go too, and any images
                          only it used are pruned from the output. Omit to keep
                          the section live. The entry stays here either way, so
                          re-enabling is deleting one word. A single entry can
                          also be switched off with `enabled: false` in its own
                          front matter — see content/content.11tydata.js.

  Reference shape:

    module.exports = {
      name: "Alex Tan",
      tagline: "Personal website",
      nav: [
        { key: "about", label: "about", url: "/" },
      ],
      social: [
        { label: "X", url: "https://x.com/alexploopy" },
      ],
    };
  ─────────────────────────────────────────────────────────────────────────────
*/
module.exports = {
  name: "Alex Tan",
  tagline: "Personal website",
  nav: [
    { key: "about", label: "about", url: "/" },
    { key: "experiences", label: "experiences", url: "/experiences/" },
    { key: "projects", label: "projects", url: "/projects/" },
    { key: "awards", label: "awards", url: "/awards/" },
    { key: "people", label: "people", url: "/people/", enabled: false },
    { key: "photography", label: "photography", url: "/photography/" },
    { key: "quotes", label: "quotes", url: "/quotes/", enabled: false },
  ],
  social: [
    { label: "X", url: "https://x.com/alexploopy" },
    { label: "GitHub", url: "https://github.com/alexploopy" },
    { label: "LinkedIn", url: "https://linkedin.com/in/alexploopy" },
  ],
};
