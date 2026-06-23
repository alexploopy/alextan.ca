# Scroll-to-Next-Page Transition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add overscroll-to-navigate (desktop only) plus a minimal animated chevron indicating a next page exists, on the existing Eleventy site.

**Architecture:** A build-time computed-data file gives every page a `scrollNav = {next, prev}` (root-relative URLs). The base layout writes these to `<body>` data attributes and conditionally renders a chevron link. A small desktop-only script navigates on qualifying wheel-overscroll. Cross-page crossfade comes from CSS `@view-transition`.

**Tech Stack:** Eleventy 3.x (CommonJS `.eleventy.js`), Nunjucks, plain CSS, vanilla JS (no libraries).

## Global Constraints

- **No new dependencies.** Vanilla JS only; no libraries.
- **Config file:** `.eleventy.js` CommonJS (`module.exports`). Do NOT add `"type": "module"`.
- **Internal links/assets:** every internal URL passes through the `| url` filter (pathPrefix support).
- **Desktop only:** scroll-transition + chevron active only on fine-pointer / non-touch devices.
- **Stops at both ends:** no wrap-around (`about` has no prev; `quotes` has no next).
- **Detail-page boundaries:** past the last item OR before the first item returns to the section list (`/<active>/`).
- **Display order for detail traversal:** `collections[active]` reversed (newest-first), matching the list page.
- **Accessibility:** chevron is a real `<a>` (works without JS, keyboard-focusable); bounce animation disabled under `prefers-reduced-motion: reduce`.
- **Testing philosophy:** no JS test runner (consistent with project). Verify by building (`npx @11ty/eleventy`) and asserting `_site/` output with `grep`/`test`, plus a headless behavioral check.
- **Commit after every task.** Conventional commit messages.

---

### Task 1: `scrollNav` traversal filter

**Files:**
- Modify: `.eleventy.js`

**Note:** A render-time filter is used rather than `src/_data/eleventyComputed.js`
because `collections` is NOT fully populated during the computed-data phase
(only the first-built collection appears), which breaks detail-page traversal.
The filter runs during template rendering, when `collections` is complete.

**Interfaces:**
- Consumes: filter args — `url` (string or false), `collections` (object of arrays; items have `.url`), `active` (string), `nav` (array of `{key,label,url}`).
- Produces: filter `scrollNav` returning `{ next: string, prev: string }` (empty string = no target). Invoked in templates as `page.url | scrollNav(collections, active, site.nav)`.

- [ ] **Step 1: Add the `scrollNav` filter to `.eleventy.js`**

Immediately after the `readableDate` filter block, add:

```js
  // Per-page scroll navigation targets. Computed at render time (NOT in
  // eleventyComputed, where `collections` is not yet fully built).
  // Returns root-relative URLs ("" = stop); the template applies `| url`.
  eleventyConfig.addFilter("scrollNav", (url, collections, active, nav) => {
    if (!url) return { next: "", prev: "" };

    const navUrls = (nav || []).map((n) => n.url);
    const navIdx = navUrls.indexOf(url);

    // Main nav page: linear, stop at both ends.
    if (navIdx !== -1) {
      return {
        prev: navIdx > 0 ? navUrls[navIdx - 1] : "",
        next: navIdx < navUrls.length - 1 ? navUrls[navIdx + 1] : "",
      };
    }

    // Detail page: traverse within its section in display order (newest-first),
    // returning to the section list at either boundary.
    const listUrl = "/" + active + "/";
    const items = ((collections && collections[active]) || [])
      .slice()
      .reverse();
    const i = items.findIndex((item) => item.url === url);
    if (i === -1) return { next: "", prev: "" };

    return {
      prev: i > 0 ? items[i - 1].url : listUrl,
      next: i < items.length - 1 ? items[i + 1].url : listUrl,
    };
  });
```

- [ ] **Step 2: Verify the build still succeeds**

Run: `npx @11ty/eleventy 2>&1 | tail -2`
Expected: `Wrote 10 files` (or similar), no errors. (Output is wired up in Task 2.)

- [ ] **Step 3: Commit**

```bash
git add .eleventy.js
git commit -m "feat: add scrollNav traversal filter"
```

---

### Task 2: Render data attributes + chevron in base layout

**Files:**
- Modify: `src/_includes/base.njk`

**Interfaces:**
- Consumes: the `scrollNav` filter (Task 1); the `| url` filter (existing).
- Produces: `<body data-scroll-next data-scroll-prev>` and a conditional
  `<a class="scroll-indicator" href=…>` chevron read by Task 4's script and
  styled by Task 3.

- [ ] **Step 1a: Compute `scrollNav` at the top of `src/_includes/base.njk`**

Add as the very first line of the file (the `{%- -%}` trims whitespace so no
blank line precedes the doctype):

```njk
{%- set scrollNav = page.url | scrollNav(collections, active, site.nav) -%}
<!doctype html>
```

(The existing first line `<!doctype html>` becomes the second line.)

- [ ] **Step 1: Add data attributes to the `<body>` tag**

In `src/_includes/base.njk`, replace the line:

```njk
  <body>
```

with:

```njk
  <body
    data-scroll-next="{{ scrollNav.next | url if scrollNav.next else '' }}"
    data-scroll-prev="{{ scrollNav.prev | url if scrollNav.prev else '' }}"
  >
```

- [ ] **Step 2: Add the chevron indicator before `</main>`'s closing wrapper**

In `src/_includes/base.njk`, replace this block:

```njk
      <main class="content">{{ content | safe }}</main>
    </div>
  </body>
```

with:

```njk
      <main class="content">{{ content | safe }}</main>
    </div>
    {% if scrollNav.next %}
    <a
      class="scroll-indicator"
      href="{{ scrollNav.next | url }}"
      aria-label="Next page"
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <polyline points="6 9 12 15 18 9"></polyline>
      </svg>
    </a>
    {% endif %}
  </body>
```

- [ ] **Step 3: Build and verify data attributes + chevron on the home page**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
grep -q 'data-scroll-next="/experiences/"' _site/index.html \
  && grep -q 'data-scroll-prev=""' _site/index.html \
  && grep -q 'class="scroll-indicator"' _site/index.html \
  && echo HOME_OK
```
Expected: prints `HOME_OK`.

- [ ] **Step 4: Verify the last nav page (quotes) has no next and no chevron**

Run:
```bash
grep -q 'data-scroll-next=""' _site/quotes/index.html \
  && ! grep -q 'class="scroll-indicator"' _site/quotes/index.html \
  && echo QUOTES_OK
```
Expected: prints `QUOTES_OK`.

- [ ] **Step 5: Verify a detail page points to its section siblings / list**

The experiences list display order is newest-first: "Why I Founded Celest"
(2024) then "Goodbye, Procore" (2021). So the FIRST item (`founding-celest`)
has `prev` = the list `/experiences/` and `next` = `/experiences/goodbye-procore/`.

Run:
```bash
grep -q 'data-scroll-prev="/experiences/"' _site/experiences/founding-celest/index.html \
  && grep -q 'data-scroll-next="/experiences/goodbye-procore/"' _site/experiences/founding-celest/index.html \
  && echo FIRST_DETAIL_OK
```
Expected: prints `FIRST_DETAIL_OK`.

- [ ] **Step 6: Verify the LAST detail item returns to the list on next**

The last item (`goodbye-procore`, oldest) has `next` = `/experiences/` and
`prev` = `/experiences/founding-celest/`.

Run:
```bash
grep -q 'data-scroll-next="/experiences/"' _site/experiences/goodbye-procore/index.html \
  && grep -q 'data-scroll-prev="/experiences/founding-celest/"' _site/experiences/goodbye-procore/index.html \
  && echo LAST_DETAIL_OK
```
Expected: prints `LAST_DETAIL_OK`.

- [ ] **Step 7: Commit**

```bash
git add src/_includes/base.njk
git commit -m "feat: render scroll data attributes and chevron indicator"
```

---

### Task 3: Indicator styling, view-transition, reduced-motion, touch-hide

**Files:**
- Modify: `src/css/style.css`

**Interfaces:**
- Consumes: `.scroll-indicator` element + `--muted`/`--text` CSS variables (existing).
- Produces: the finished indicator visuals + cross-page crossfade opt-in.

- [ ] **Step 1: Append the scroll-indicator and view-transition styles to `src/css/style.css`**

Add at the end of the file:

```css
/* ---- Scroll-to-next indicator ---- */
.scroll-indicator {
  position: fixed;
  left: 50%;
  bottom: 1.25rem;
  transform: translateX(-50%);
  color: var(--muted);
  text-decoration: none;
  line-height: 0;
  animation: chevron-bounce 1.8s ease-in-out infinite;
  transition: color 0.2s ease;
  z-index: 10;
}

.scroll-indicator:hover {
  color: var(--text);
}

@keyframes chevron-bounce {
  0%,
  100% {
    transform: translateX(-50%) translateY(0);
  }
  50% {
    transform: translateX(-50%) translateY(5px);
  }
}

/* Cross-document crossfade where supported. */
@view-transition {
  navigation: auto;
}

/* Desktop only: hide the affordance on touch / coarse-pointer devices. */
@media (hover: none), (pointer: coarse) {
  .scroll-indicator {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .scroll-indicator {
    animation: none;
  }
}
```

- [ ] **Step 2: Build and verify the styles are present in output**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
grep -q "scroll-indicator" _site/css/style.css \
  && grep -q "@view-transition" _site/css/style.css \
  && grep -q "chevron-bounce" _site/css/style.css \
  && echo CSS_OK
```
Expected: prints `CSS_OK`.

- [ ] **Step 3: Commit**

```bash
git add src/css/style.css
git commit -m "feat: style scroll chevron, view-transition, reduced-motion, touch-hide"
```

---

### Task 4: Overscroll behavior script + Eleventy passthrough

**Files:**
- Create: `src/js/scroll-nav.js`
- Modify: `.eleventy.js`
- Modify: `src/_includes/base.njk`

**Interfaces:**
- Consumes: `document.body.dataset.scrollNext` / `scrollPrev` (Task 2);
  `window.matchMedia`.
- Produces: runtime navigation on qualifying wheel overscroll; the
  `_site/js/scroll-nav.js` asset.

- [ ] **Step 1: Create `src/js/scroll-nav.js`**

```js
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
    return scrollY + window.innerHeight >= document.documentElement.scrollHeight - EDGE_PX;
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
```

- [ ] **Step 2: Add JS passthrough copy in `.eleventy.js`**

In `.eleventy.js`, replace the line:

```js
  eleventyConfig.addPassthroughCopy("src/css");
```

with:

```js
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/js");
```

- [ ] **Step 3: Load the script in `src/_includes/base.njk`**

In `src/_includes/base.njk`, replace the closing block:

```njk
    {% endif %}
  </body>
</html>
```

with:

```njk
    {% endif %}
    <script src="{{ '/js/scroll-nav.js' | url }}" defer></script>
  </body>
</html>
```

- [ ] **Step 4: Build and verify the script is copied and referenced**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
test -f _site/js/scroll-nav.js \
  && grep -q 'src="/js/scroll-nav.js"' _site/index.html \
  && grep -q "pointer: fine" _site/js/scroll-nav.js \
  && echo JS_OK
```
Expected: prints `JS_OK`.

- [ ] **Step 5: Commit**

```bash
git add src/js/scroll-nav.js .eleventy.js src/_includes/base.njk
git commit -m "feat: desktop overscroll-to-navigate script"
```

---

### Task 5: Headless behavioral verification

**Files:**
- None (verification only).

**Interfaces:**
- Consumes: the built `_site/` from Tasks 1–4; local HTTP server; headless Chrome.

- [ ] **Step 1: Serve the built site**

```bash
cd _site && python3 -m http.server 8124 >/tmp/scrolltest.log 2>&1 &
echo $! > /tmp/scrolltest.pid
cd ..
sleep 1
curl -s -o /dev/null -w "%{http_code}" http://localhost:8124/ && echo " up"
```
Expected: prints `200 up`.

- [ ] **Step 2: Confirm the chevron is a real link to the next page (no-JS path)**

Run:
```bash
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --dump-dom "http://localhost:8124/" 2>/dev/null \
  | grep -o 'class="scroll-indicator" href="[^"]*"' | head -1
```
Expected: prints `class="scroll-indicator" href="/experiences/"`.

- [ ] **Step 3: Confirm wheel-overscroll triggers navigation (hash capture)**

Force the desktop path by stubbing `matchMedia` before the script runs, point
`data-scroll-next` at a `#hash` so `location.assign` fires a `hashchange`
(no real navigation, no fragile `window.location` override), then dispatch
enough overscroll to cross the threshold. Run:

```bash
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
cat > _site/scrollcheck.html <<'EOF'
<!doctype html><meta charset=utf-8>
<script>window.matchMedia = function(){ return { matches: true }; };</script>
<body data-scroll-next="#went" data-scroll-prev="">
<div style="height:40px">short page</div>
<pre id=out>pending</pre>
<script src="/js/scroll-nav.js"></script>
<script>
addEventListener('hashchange', function(){ document.getElementById('out').textContent = 'NAV ' + location.hash; });
addEventListener('load', function(){
  setTimeout(function(){ for (var i=0;i<5;i++){ window.dispatchEvent(new WheelEvent('wheel',{deltaY:40})); } }, 50);
});
</script>
EOF
"$CHROME" --headless=new --disable-gpu --virtual-time-budget=2000 --dump-dom "http://localhost:8124/scrollcheck.html" 2>/dev/null \
  | grep -o 'NAV #went'
rm -f _site/scrollcheck.html
```
Expected: prints `NAV #went` (accumulated overscroll of 200px ≥ THRESHOLD 120px triggered `go()`).

- [ ] **Step 4: Stop the server**

```bash
kill $(cat /tmp/scrolltest.pid) 2>/dev/null; rm -f /tmp/scrolltest.pid /tmp/scrollcheck.html
echo stopped
```
Expected: prints `stopped`.

- [ ] **Step 5: Commit (if any verification artifacts were added — none expected)**

No source changes in this task. If `git status` is clean, skip. Otherwise:
```bash
git status --short
```
Expected: clean (verification only).

---

## Post-implementation notes

- Tunables live in `src/js/scroll-nav.js` (`THRESHOLD`, `EDGE_PX`, `RESET_MS`).
- The crossfade depends on browser support for cross-document `@view-transition`
  (Chrome/Edge); other browsers fall back to the existing `.layout` fade-in.
- Touch devices intentionally get no chevron and no scroll-transition.
