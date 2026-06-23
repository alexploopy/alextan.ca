// Desktop-only: navigate to the next/prev page when you overscroll past the
// bottom/top. Single accumulator with a short pause at the edge so a fast fling
// doesn't jump instantly. One shared parameter set — mouse and trackpad respond
// differently to it (mouse deltas are large and chunky, trackpad deltas small
// and frequent). No-op on touch / coarse-pointer.
(function () {
  if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) {
    return;
  }

  var body = document.body;
  var nextUrl = body.dataset.scrollNext || "";
  var prevUrl = body.dataset.scrollPrev || "";
  if (!nextUrl && !prevUrl) return;

  var EDGE_PX = 5; // px tolerance for "at the edge"
  var EDGE_PAUSE_MS = 200; // ignore overscroll briefly after reaching the edge
  var MAX_STEP = 40; // max px counted per wheel event (caps a fast fling)
  var THRESHOLD = 100; // accumulated capped px needed to navigate
  var RESET_MS = 200; // idle gap that resets the accumulator

  var accum = 0;
  var lastTs = 0;
  var edgeSince = 0;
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
        edgeSince = 0;
        return;
      }

      // Short pause when you first reach the edge: absorbs the fling (or trackpad
      // inertia) that carried you here so it doesn't jump instantly.
      if (edgeSince === 0) edgeSince = now;
      if (now - edgeSince < EDGE_PAUSE_MS) {
        accum = 0;
        return;
      }

      accum += Math.min(Math.abs(e.deltaY), MAX_STEP);
      if (accum >= THRESHOLD) go(url);
    },
    { passive: true }
  );
})();
