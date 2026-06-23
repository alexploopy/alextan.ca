// Desktop-only: navigate to the next/prev page when you overscroll past the
// bottom/top. Simple accumulator — while resting at an edge, scrolling adds up
// until it passes a threshold, then navigates. Works the same for mouse wheel
// and trackpad. No-op on touch / coarse-pointer.
(function () {
  if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) {
    return;
  }

  var body = document.body;
  var nextUrl = body.dataset.scrollNext || "";
  var prevUrl = body.dataset.scrollPrev || "";
  if (!nextUrl && !prevUrl) return;

  var EDGE_PX = 20; // px tolerance for "at the edge"
  var THRESHOLD = 60; // accumulated overscroll px needed to navigate
  var RESET_MS = 200; // idle gap that resets the accumulator

  var accum = 0;
  var lastTs = 0;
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
      if (now - lastTs > RESET_MS) accum = 0;
      lastTs = now;

      var down = e.deltaY > 0;
      var up = e.deltaY < 0;
      var url = down ? nextUrl : up ? prevUrl : "";
      var atEdge = (down && nextUrl && atBottom()) || (up && prevUrl && atTop());

      if (!atEdge || !url) {
        accum = 0;
        return;
      }

      accum += Math.abs(e.deltaY);
      if (accum >= THRESHOLD) go(url);
    },
    { passive: true }
  );
})();
