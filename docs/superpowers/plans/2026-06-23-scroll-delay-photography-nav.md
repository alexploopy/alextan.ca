# Scroll Delay + Photography Page + Nav Compression Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a deliberate scroll delay (no instant teleport), a photography grid page, and tighter left-nav spacing to the existing Eleventy site.

**Architecture:** Gesture-based wheel handling in the existing `scroll-nav.js`; a new data-driven photography nav page rendered as a responsive CSS grid; a small CSS spacing change. Photography is a normal nav page, so the existing `scrollNav` filter handles its scroll order.

**Tech Stack:** Eleventy 3.x (CommonJS `.eleventy.js`), Nunjucks, plain CSS, vanilla JS.

## Global Constraints

- **No new dependencies.** Vanilla JS / CSS only.
- **Config:** `.eleventy.js` CommonJS. Internal URLs use the `| url` filter.
- **Nav order (exact, updated):** about, experiences, projects, awards, people, photography, quotes.
- **Desktop-only scroll-nav** guard unchanged (`matchMedia('(pointer: fine)')`).
- **Scroll constants (tunable, top of `scroll-nav.js`):** `EDGE_PX = 2`, `GESTURE_GAP_MS = 150`, `MAX_STEP = 40`, `THRESHOLD = 80`, `NAV_DELAY_MS = 200`.
- **Photography click target:** `target="_blank" rel="noopener"`, image opens full.
- **Testing philosophy:** no JS test runner; verify via `npx @11ty/eleventy` build + `grep`/`test` on `_site/`, plus headless behavioral checks.
- **Commit after every task.** Conventional commit messages.

---

### Task 1: Gesture-based scroll delay

**Files:**
- Modify: `src/js/scroll-nav.js` (replace the wheel-handling logic)

**Interfaces:**
- Consumes: `document.body.dataset.scrollNext` / `scrollPrev`; `window.matchMedia`.
- Produces: navigation only on a deliberate gesture while resting at an edge.

- [ ] **Step 1: Replace the entire contents of `src/js/scroll-nav.js`**

```js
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
```

- [ ] **Step 2: Build and confirm the script asset updates**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
grep -q "GESTURE_GAP_MS" _site/js/scroll-nav.js \
  && grep -q "MAX_STEP" _site/js/scroll-nav.js \
  && grep -q "restingAtEdge" _site/js/scroll-nav.js \
  && echo JS_OK
```
Expected: prints `JS_OK`.

- [ ] **Step 3: Commit**

```bash
git add src/js/scroll-nav.js
git commit -m "feat: gesture-based scroll delay (no instant teleport)"
```

---

### Task 2: Photography nav entry + data + placeholder images

**Files:**
- Modify: `src/_data/site.js` (insert `photography` before `quotes`)
- Create: `src/_data/photography.json`
- Create: `src/img/photography/photo-1.svg`
- Create: `src/img/photography/photo-2.svg`
- Create: `src/img/photography/photo-3.svg`
- Modify: `.eleventy.js` (passthrough copy `src/img`)

**Interfaces:**
- Consumes: nothing new.
- Produces: nav item `{ key: "photography", label: "photography", url: "/photography/" }`;
  `photography` global data = array of `{ src, alt }`; copied images under `_site/img/photography/`.

- [ ] **Step 1: Insert the photography nav item in `src/_data/site.js`**

Replace this block:

```js
    { key: "people", label: "people", url: "/people/" },
    { key: "quotes", label: "quotes", url: "/quotes/" },
```

with:

```js
    { key: "people", label: "people", url: "/people/" },
    { key: "photography", label: "photography", url: "/photography/" },
    { key: "quotes", label: "quotes", url: "/quotes/" },
```

- [ ] **Step 2: Create `src/_data/photography.json`**

```json
[
  { "src": "/img/photography/photo-1.svg", "alt": "Placeholder photo one" },
  { "src": "/img/photography/photo-2.svg", "alt": "Placeholder photo two" },
  { "src": "/img/photography/photo-3.svg", "alt": "Placeholder photo three" }
]
```

- [ ] **Step 3: Create the three placeholder SVG images**

`src/img/photography/photo-1.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <rect width="600" height="600" fill="#e7e4dd"/>
  <text x="300" y="310" font-family="Georgia, serif" font-size="40" fill="#a3a3a3" text-anchor="middle">photo 1</text>
</svg>
```

`src/img/photography/photo-2.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <rect width="600" height="600" fill="#ded9cf"/>
  <text x="300" y="310" font-family="Georgia, serif" font-size="40" fill="#a3a3a3" text-anchor="middle">photo 2</text>
</svg>
```

`src/img/photography/photo-3.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
  <rect width="600" height="600" fill="#e9e6df"/>
  <text x="300" y="310" font-family="Georgia, serif" font-size="40" fill="#a3a3a3" text-anchor="middle">photo 3</text>
</svg>
```

- [ ] **Step 4: Add the image passthrough copy in `.eleventy.js`**

Replace:

```js
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/js");
```

with:

```js
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.addPassthroughCopy("src/js");
  eleventyConfig.addPassthroughCopy("src/img");
```

- [ ] **Step 5: Build and verify nav + images (page comes in Task 3)**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
test -f _site/img/photography/photo-1.svg \
  && grep -q '/photography/' _site/index.html \
  && echo DATA_OK
```
Expected: prints `DATA_OK` (image copied; nav link to /photography/ present on built pages).

- [ ] **Step 6: Commit**

```bash
git add src/_data/site.js src/_data/photography.json src/img .eleventy.js
git commit -m "feat: photography nav entry, data, and placeholder images"
```

---

### Task 3: Photography page template + grid styling

**Files:**
- Create: `src/photography.njk`
- Modify: `src/css/style.css` (append photo-grid styles)

**Interfaces:**
- Consumes: `photography` global data (Task 2); `base.njk`; `| url` filter.
- Produces: `/photography/` page with a responsive grid; `scrollNav` handles its
  scroll order automatically (it is a nav page).

- [ ] **Step 1: Create `src/photography.njk`**

```njk
---
layout: base.njk
active: photography
title: Photography
---
<h1 class="page-title">Photography</h1>
<div class="photo-grid">
  {% for p in photography %}
  <a class="photo" href="{{ p.src | url }}" target="_blank" rel="noopener">
    <img src="{{ p.src | url }}" alt="{{ p.alt }}" loading="lazy" />
  </a>
  {% endfor %}
</div>
```

- [ ] **Step 2: Append photo-grid styles to `src/css/style.css`**

Add at the end of the file:

```css
/* ---- Photography grid ---- */
.photo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 0.5rem;
  margin-top: 1.25rem;
}

.photo {
  display: block;
  text-decoration: none;
}

.photo img {
  display: block;
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  transition: opacity 0.2s ease;
}

.photo:hover img {
  opacity: 0.85;
}
```

- [ ] **Step 3: Build and verify the page + grid + scroll order**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
test -f _site/photography/index.html \
  && grep -q 'class="photo-grid"' _site/photography/index.html \
  && grep -q '<img src="/img/photography/photo-1.svg"' _site/photography/index.html \
  && grep -q 'class="photo-grid"' _site/css/style.css \
  && echo PAGE_OK
```
Expected: prints `PAGE_OK`.

- [ ] **Step 4: Verify photography sits between people and quotes in scroll order**

Run:
```bash
grep -q 'data-scroll-next="/photography/"' _site/people/index.html \
  && grep -q 'data-scroll-prev="/people/"' _site/photography/index.html \
  && grep -q 'data-scroll-next="/quotes/"' _site/photography/index.html \
  && grep -q 'data-scroll-prev="/photography/"' _site/quotes/index.html \
  && echo ORDER_OK
```
Expected: prints `ORDER_OK`.

- [ ] **Step 5: Commit**

```bash
git add src/photography.njk src/css/style.css
git commit -m "feat: photography grid page"
```

---

### Task 4: Compress left-nav spacing

**Files:**
- Modify: `src/css/style.css`

**Interfaces:**
- Consumes: existing `.sidebar li` / `.sidebar ul` rules.
- Produces: tighter vertical nav spacing (desktop and mobile).

- [ ] **Step 1: Reduce the desktop nav item gap**

In `src/css/style.css`, replace:

```css
.sidebar li {
  margin: 0 0 0.35rem;
}
```

with:

```css
.sidebar li {
  margin: 0 0 0.1rem;
}
```

- [ ] **Step 2: Tighten the mobile nav vertical gap**

In `src/css/style.css`, inside the `@media (max-width: 640px)` block, replace:

```css
  .sidebar ul {
    text-align: left;
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1.1rem;
  }
```

with:

```css
  .sidebar ul {
    text-align: left;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.1rem;
  }
```

- [ ] **Step 3: Build and verify the spacing change**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
grep -q "margin: 0 0 0.1rem;" _site/css/style.css \
  && grep -q "gap: 0.5rem 1.1rem;" _site/css/style.css \
  && echo NAV_OK
```
Expected: prints `NAV_OK`.

- [ ] **Step 4: Commit**

```bash
git add src/css/style.css
git commit -m "style: compress left-nav vertical spacing"
```

---

### Task 5: Headless behavioral verification

**Files:**
- None (verification only).

- [ ] **Step 1: Serve the built site**

```bash
cd _site && python3 -m http.server 8125 >/tmp/scrolltest2.log 2>&1 &
echo $! > /tmp/scrolltest2.pid
cd ..
sleep 1
curl -s -o /dev/null -w "%{http_code}" http://localhost:8125/ && echo " up"
```
Expected: prints `200 up`.

- [ ] **Step 2: Verify an arrival fling does NOT navigate, but a deliberate gesture does**

This injects two phases against the real `scroll-nav.js`: (a) one continuous
burst of wheel events (the "arrival" gesture) — must NOT navigate; (b) after a
gap, a second deliberate burst — must navigate. Uses a `#hash` target so
`location.assign` fires `hashchange` without leaving the page.

```bash
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
cat > _site/scrollcheck2.html <<'EOF'
<!doctype html><meta charset=utf-8>
<script>window.matchMedia = function(){ return { matches: true }; };</script>
<body data-scroll-next="#went" data-scroll-prev="">
<div style="height:40px">short page</div>
<pre id=out>pending</pre>
<script src="/js/scroll-nav.js"></script>
<script>
var phase = 'arrival';
addEventListener('hashchange', function(){ document.getElementById('out').textContent = 'NAV-' + phase; });
function burst(n){ for (var i=0;i<n;i++){ window.dispatchEvent(new WheelEvent('wheel',{deltaY:200})); } }
addEventListener('load', function(){
  // Phase A: arrival fling (continuous, no gap) — should be ignored.
  burst(6);
  setTimeout(function(){
    if (location.hash) { document.getElementById('out').textContent = 'FAIL-arrival-navigated'; return; }
    // Phase B: deliberate gesture after a gap — should navigate.
    phase = 'deliberate';
    setTimeout(function(){ burst(6); }, 10);
  }, 400);
});
</script>
EOF
"$CHROME" --headless=new --disable-gpu --virtual-time-budget=3000 --dump-dom "http://localhost:8125/scrollcheck2.html" 2>/dev/null \
  | grep -o 'NAV-deliberate\|FAIL-arrival-navigated\|NAV-arrival'
rm -f _site/scrollcheck2.html
```
Expected: prints `NAV-deliberate` (arrival ignored; deliberate gesture navigated). Any `FAIL-` or `NAV-arrival` output is a failure.

- [ ] **Step 3: Screenshot the photography page and compressed nav**

```bash
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1100,640 --screenshot=/tmp/shots/photography.png "http://localhost:8125/photography/" >/dev/null 2>&1
echo "screenshot saved"
```
Expected: prints `screenshot saved` (inspect `/tmp/shots/photography.png` for the grid + tighter nav).

- [ ] **Step 4: Stop the server**

```bash
kill $(cat /tmp/scrolltest2.pid) 2>/dev/null; rm -f /tmp/scrolltest2.pid /tmp/scrollcheck2.html
echo stopped
```
Expected: prints `stopped`.

---

## Post-implementation notes

- Scroll feel tunables live at the top of `src/js/scroll-nav.js`.
- Replace the placeholder SVGs in `src/img/photography/` with real photos and
  update `src/_data/photography.json` (`src` + `alt`).
- Photography is a normal nav page; no detail pages and no extra scroll wiring.
