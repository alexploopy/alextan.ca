// Desktop-only: one scroll action moves one page, and a stop is required between
// pages. Navigation only happens on a DELIBERATE scroll gesture that begins
// while already resting at the edge — so:
//   - Long (scrollable) page: you must scroll to the bottom, let it stop, then
//     scroll again. A continuous scroll-through never advances.
//   - Short page (nothing to scroll): you're already at the edge, so one
//     deliberate scroll advances.
//   - Between pages: momentum can't chain. After a page loads, leftover inertia
//     arrives within a few ms (small timestamp ~= small gap) so it's treated as a
//     continuation, not a fresh gesture, and is ignored until you stop and scroll.
// No-op on touch / coarse-pointer.
(function () {
  if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) {
    return;
  }

  var body = document.body;
  var nextUrl = body.dataset.scrollNext || "";
  var prevUrl = body.dataset.scrollPrev || "";
  if (!nextUrl && !prevUrl) return;

  var EDGE_PX = 20; // px tolerance for "at the edge"
  var IDLE_GAP_MS = 150; // a stop: gap with no wheel events => a fresh gesture
  var MAX_STEP = 40; // max px counted per wheel event
  var THRESHOLD = 40; // accumulated px in the deliberate gesture to navigate

  var accum = 0;
  var lastTs = 0;
  var armed = false;
  var navigating = false;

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

      var now = e.timeStamp || 0;
      var newGesture = now - lastTs > IDLE_GAP_MS;
      lastTs = now;

      var down = e.deltaY > 0;
      var up = e.deltaY < 0;
      var url = down ? nextUrl : up ? prevUrl : "";
      var atEdge = (down && nextUrl && atBottom()) || (up && prevUrl && atTop());

      // Still scrolling page content (not at the relevant edge): disarm. This is
      // what forces a stop — a scroll-through reaches the edge mid-gesture (no
      // idle gap) so it never arms and cannot pass into the next page.
      if (!atEdge || !url) {
        accum = 0;
        armed = false;
        return;
      }

      // A fresh gesture that STARTS at the edge (i.e. after a stop) is deliberate.
      if (newGesture) {
        armed = true;
        accum = 0;
      }

      if (armed) {
        accum += Math.min(Math.abs(e.deltaY), MAX_STEP);
        if (accum >= THRESHOLD) go(url);
      }
    },
    { passive: true }
  );
})();
