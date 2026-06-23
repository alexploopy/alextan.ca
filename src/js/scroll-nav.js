// Desktop-only: navigate to the next/prev page on a single INTENTIONAL scroll
// while at the bottom/top. Uses Lethargy (the standard library for telling a
// real wheel scroll from an inertial/momentum tail) so one scroll = one page:
// the decaying momentum after a fling is ignored, and a genuine scroll reliably
// registers. No-op on touch / coarse-pointer.
(function () {
  if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) {
    return;
  }

  var body = document.body;
  var nextUrl = body.dataset.scrollNext || "";
  var prevUrl = body.dataset.scrollPrev || "";
  if (!nextUrl && !prevUrl) return;

  var EDGE_PX = 20; // px tolerance for "at the edge"

  var navigating = false;
  var lethargy = typeof Lethargy !== "undefined" ? new Lethargy() : null;

  function atBottom() {
    var y = window.scrollY || window.pageYOffset;
    return y + window.innerHeight >= document.documentElement.scrollHeight - EDGE_PX;
  }
  function atTop() {
    return (window.scrollY || window.pageYOffset) <= EDGE_PX;
  }

  function go(url) {
    if (!url || navigating) return;
    navigating = true;
    window.location.assign(url);
  }

  // Show the chevron only when the bottom of the page is actually in view (no
  // more normal scrolling left). A bottom sentinel watched by IntersectionObserver
  // (async, no scroll-event thrashing). The chevron defaults to visible in CSS,
  // so this only HIDES it away from the bottom — keeping the no-JS link working.
  var indicator = document.querySelector(".scroll-indicator");
  if (indicator) {
    indicator.classList.toggle("is-hidden", !atBottom());
    if ("IntersectionObserver" in window) {
      var sentinel = document.createElement("div");
      sentinel.setAttribute("aria-hidden", "true");
      sentinel.style.cssText = "width:100%;height:1px;";
      document.body.appendChild(sentinel);
      new IntersectionObserver(
        function (entries) {
          indicator.classList.toggle("is-hidden", !entries[0].isIntersecting);
        },
        { rootMargin: "0px 0px 24px 0px" }
      ).observe(sentinel);
    }
  }

  window.addEventListener(
    "wheel",
    function (e) {
      if (navigating) return;

      // Lethargy: 1 = intentional scroll up, -1 = intentional scroll down,
      // false = inertial/momentum (ignored). Fallback to raw direction if the
      // library failed to load.
      var dir = lethargy
        ? lethargy.check(e)
        : e.deltaY > 0
        ? -1
        : e.deltaY < 0
        ? 1
        : false;
      if (!dir) return;

      if (dir === -1 && nextUrl && atBottom()) {
        go(nextUrl);
      } else if (dir === 1 && prevUrl && atTop()) {
        go(prevUrl);
      }
    },
    { passive: true }
  );
})();
