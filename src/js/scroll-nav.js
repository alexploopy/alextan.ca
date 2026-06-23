// Desktop-only: navigate to the next/prev page when the user overscrolls
// past the bottom/top of the document. No-op on touch / coarse-pointer.
(function () {
  if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) {
    return;
  }

  var body = document.body;
  var nextUrl = body.dataset.scrollNext || "";
  var prevUrl = body.dataset.scrollPrev || "";
  if (!nextUrl && !prevUrl) return;

  var EDGE_PX = 2; // how close to an edge counts as "at the edge"
  var THRESHOLD = 120; // accumulated overscroll px needed to trigger
  var RESET_MS = 200; // idle time after which the accumulator resets

  var accum = 0;
  var lastTs = 0;
  var navigating = false;

  function atBottom() {
    var scrollY = window.scrollY || window.pageYOffset;
    return (
      scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - EDGE_PX
    );
  }

  function atTop() {
    return (window.scrollY || window.pageYOffset) <= EDGE_PX;
  }

  function go(url) {
    if (!url || navigating) return;
    navigating = true;
    window.location.assign(url);
  }

  window.addEventListener(
    "wheel",
    function (e) {
      if (navigating) return;

      var now = e.timeStamp || 0;
      if (now - lastTs > RESET_MS) accum = 0;
      lastTs = now;

      if (e.deltaY > 0 && nextUrl && atBottom()) {
        accum += e.deltaY;
        if (accum >= THRESHOLD) go(nextUrl);
      } else if (e.deltaY < 0 && prevUrl && atTop()) {
        accum += -e.deltaY;
        if (accum >= THRESHOLD) go(prevUrl);
      } else {
        accum = 0;
      }
    },
    { passive: true }
  );
})();
