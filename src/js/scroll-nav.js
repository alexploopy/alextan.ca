// Desktop-only: navigate to the next/prev page only on a DELIBERATE scroll made
// while already resting at the bottom/top — never from the inertia of the fling
// that carried you there. So on a long page you must scroll to the end, let it
// stop, then scroll again. This is the lethargy / fullPage.js approach to
// rejecting momentum scrolling (https://github.com/d4nyll/lethargy,
// https://github.com/alvarotrigo/fullPage.js/issues/2407): wheel input is split
// into gestures by idle gaps; the continuous fling+inertia stream that reaches
// the edge is one gesture that began mid-page, so it never arms. No-op on touch.
(function () {
  if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) {
    return;
  }

  var body = document.body;
  var nextUrl = body.dataset.scrollNext || "";
  var prevUrl = body.dataset.scrollPrev || "";
  if (!nextUrl && !prevUrl) return;

  var EDGE_PX = 20; // px tolerance for "at the edge"
  var IDLE_GAP_MS = 350; // gap with no wheel events => a new, deliberate gesture
  var MAX_STEP = 40; // max px counted per wheel event (caps a fast fling)
  var THRESHOLD = 35; // accumulated capped px needed to navigate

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
  // more normal scrolling left). Common pattern: a bottom sentinel watched by
  // IntersectionObserver (async, no scroll-event thrashing). The chevron
  // defaults to visible in CSS, so this only HIDES it when away from the bottom
  // — keeping the no-JS fallback (the chevron is still a working link).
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

      // Not at the relevant edge yet (still normal content scrolling): disarm.
      // This also disarms the fling on its way down, so when it reaches the edge
      // mid-stream (no idle gap) it stays unarmed and cannot pass through.
      if (!atEdge || !url) {
        accum = 0;
        armed = false;
        return;
      }

      // Arm only when a fresh gesture STARTS while already at the edge — i.e. the
      // page has come to rest at the end and you scroll again on purpose.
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
