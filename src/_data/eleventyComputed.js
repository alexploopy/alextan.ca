// Computes per-page scroll navigation targets.
// Returns root-relative URLs (templates apply the `| url` filter). "" = stop.
module.exports = {
  scrollNav: (data) => {
    const url = data.page.url;
    if (!url) return { next: "", prev: "" }; // permalink:false pages (awards items)

    const navUrls = (data.site.nav || []).map((n) => n.url);
    const navIdx = navUrls.indexOf(url);

    // Main nav page: linear, stop at both ends.
    if (navIdx !== -1) {
      return {
        prev: navIdx > 0 ? navUrls[navIdx - 1] : "",
        next: navIdx < navUrls.length - 1 ? navUrls[navIdx + 1] : "",
      };
    }

    // Detail page: traverse within its section in display order (newest-first).
    const active = data.active;
    const listUrl = "/" + active + "/";
    const items = ((data.collections && data.collections[active]) || [])
      .slice()
      .reverse();
    const i = items.findIndex((item) => item.url === url);
    if (i === -1) return { next: "", prev: "" };

    return {
      prev: i > 0 ? items[i - 1].url : listUrl,
      next: i < items.length - 1 ? items[i + 1].url : listUrl,
    };
  },
};
