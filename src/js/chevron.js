// Shows the next-page chevron only when the bottom of the page is actually in
// view (no normal scrolling left). A bottom sentinel watched by
// IntersectionObserver (async, no scroll-event thrashing). The chevron defaults
// to visible in CSS, so this only HIDES it away from the bottom — keeping the
// no-JS link working.
(function () {
  var EDGE_PX = 25; // px tolerance for "at the bottom"

  function atBottom() {
    var y = window.scrollY || window.pageYOffset;
    return y + window.innerHeight >= document.documentElement.scrollHeight - EDGE_PX;
  }

  var indicator = document.querySelector(".scroll-indicator");
  if (!indicator) return;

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
})();
