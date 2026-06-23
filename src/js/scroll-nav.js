// Desktop-only: navigate to the next/prev page on a DELIBERATE overscroll
// gesture while resting at the bottom/top. The fling that carries you to the
// edge (and its momentum) is ignored, so a hard scroll never teleports. No-op
// on touch / coarse-pointer.
(function () {
  if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) {
    return;
  }

  var body = document.body;
  var nextUrl = body.dataset.scrollNext || "";
  var prevUrl = body.dataset.scrollPrev || "";
  if (!nextUrl && !prevUrl) return;

  var EDGE_PX = 2; // px tolerance for "at the edge"
  var GESTURE_GAP_MS = 150; // idle gap that starts a new gesture
  var MAX_STEP = 40; // max px counted per wheel event
  var THRESHOLD = 80; // accumulated capped px to trigger
  var NAV_DELAY_MS = 200; // delay before navigating once armed + past threshold

  var accum = 0;
  var lastTs = 0;
  var armed = false;
  var restingAtEdge = false;
  var navigating = false;
  var navTimer = null;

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

  window.addEventListener(
    "wheel",
    function (e) {
      if (navigating) return;

      var now = e.timeStamp || 0;
      var newGesture = now - lastTs > GESTURE_GAP_MS;
      lastTs = now;

      var down = e.deltaY > 0;
      var up = e.deltaY < 0;
      var url = down ? nextUrl : up ? prevUrl : "";
      var atEdge = (down && nextUrl && atBottom()) || (up && prevUrl && atTop());

      if (!atEdge || !url) {
        accum = 0;
        armed = false;
        restingAtEdge = false;
        if (navTimer) {
          clearTimeout(navTimer);
          navTimer = null;
        }
        return;
      }

      // A new gesture only counts if we were already resting at this edge.
      if (newGesture) {
        armed = restingAtEdge;
        accum = 0;
      }
      restingAtEdge = true;

      if (armed) {
        accum += Math.min(Math.abs(e.deltaY), MAX_STEP);
        if (accum >= THRESHOLD && !navTimer) {
          navTimer = setTimeout(function () {
            go(url);
          }, NAV_DELAY_MS);
        }
      }
    },
    { passive: true }
  );
})();
