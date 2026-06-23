// Desktop-only: navigate to the next/prev page when you overscroll past the
// bottom/top. A short pause at the edge absorbs the arriving fling, and
// sensitivity is tuned PER INPUT TYPE: mouse wheels (chunky, infrequent) trigger
// easily; trackpads (many tiny events) need a deliberate, sustained push.
// No-op on touch / coarse-pointer.
(function () {
  if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) {
    return;
  }

  var body = document.body;
  var nextUrl = body.dataset.scrollNext || "";
  var prevUrl = body.dataset.scrollPrev || "";
  if (!nextUrl && !prevUrl) return;

  var EDGE_PX = 5; // px tolerance for "at the edge"
  var EDGE_PAUSE_MS = 250; // ignore overscroll briefly after reaching the edge
  var RESET_MS = 250; // idle gap that resets the accumulator

  // Mouse wheel: large discrete deltas -> sensitive (count full delta, low bar).
  var MOUSE_THRESHOLD = 50;
  // Trackpad: small continuous deltas -> less sensitive (cap each, high bar).
  var TRACK_MAX_STEP = 18;
  var TRACK_THRESHOLD = 220;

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

      // Mouse wheels report line mode or large pixel deltas; trackpads report
      // small pixel deltas. Tune sensitivity accordingly.
      var isMouse = e.deltaMode !== 0 || Math.abs(e.deltaY) >= 50;
      if (isMouse) {
        accum += Math.abs(e.deltaY);
        if (accum >= MOUSE_THRESHOLD) go(url);
      } else {
        accum += Math.min(Math.abs(e.deltaY), TRACK_MAX_STEP);
        if (accum >= TRACK_THRESHOLD) go(url);
      }
    },
    { passive: true }
  );
})();
