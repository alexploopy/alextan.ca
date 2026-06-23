# Inline Images + Remove Photo Link + Compacter Nav Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Support captioned images embedded in detail-page Markdown bodies, remove the click-to-expand link on photography images, and tighten the left-nav spacing further.

**Architecture:** A dependency-free markdown-it core rule (added via `amendLibrary`) turns standalone Markdown images into `<figure>`/`<figcaption>`; CSS makes embedded images responsive. Photography images become plain `<img>`. Small CSS spacing changes for the nav.

**Tech Stack:** Eleventy 3.x (CommonJS `.eleventy.js`), markdown-it (bundled with Eleventy), Nunjucks, plain CSS.

## Global Constraints

- **No new dependencies.** Use the markdown-it instance Eleventy already bundles, via `eleventyConfig.amendLibrary("md", …)`.
- **Config:** `.eleventy.js` CommonJS. Internal URLs use the `| url` filter.
- **Authoring:** images via standard Markdown — `![alt](/img/…)`; optional caption via the image title — `![alt](/img/… "Caption")`.
- **Figure rule:** only a paragraph whose sole inline child is one image becomes a `<figure>`; inline (mid-sentence) images stay plain `<img>`.
- **Testing philosophy:** no JS test runner; verify via `npx @11ty/eleventy` build + `grep`/`test` on `_site/`, plus a visual screenshot.
- **Commit after every task.** Conventional commit messages.

---

### Task 1: markdown-it figure rule for standalone images

**Files:**
- Modify: `.eleventy.js`

**Interfaces:**
- Consumes: the markdown-it instance via `amendLibrary`.
- Produces: standalone Markdown images render as `<figure class="figure"><img …>[<figcaption>title</figcaption>]</figure>`; the image's `title` attribute is removed when used as a caption.

- [ ] **Step 1: Add the `amendLibrary` figure rule in `.eleventy.js`**

Insert immediately before the `return {` configuration block:

```js
  // Standalone Markdown images become <figure> with an optional <figcaption>
  // (from the image title). Inline images stay plain <img>. No dependency.
  eleventyConfig.amendLibrary("md", (md) => {
    md.core.ruler.before("linkify", "image_figures", (state) => {
      const tokens = state.tokens;
      for (let i = 1; i < tokens.length - 1; i++) {
        const inline = tokens[i];
        const open = tokens[i - 1];
        const close = tokens[i + 1];
        if (inline.type !== "inline") continue;
        if (open.type !== "paragraph_open" || close.type !== "paragraph_close")
          continue;
        if (!inline.children || inline.children.length !== 1) continue;
        const image = inline.children[0];
        if (image.type !== "image") continue;

        open.type = "figure_open";
        open.tag = "figure";
        open.attrSet("class", "figure");
        close.type = "figure_close";
        close.tag = "figure";

        const title = image.attrGet("title");
        if (title) {
          const Token = state.Token;
          const capOpen = new Token("figcaption_open", "figcaption", 1);
          const capText = new Token("text", "", 0);
          capText.content = title;
          const capClose = new Token("figcaption_close", "figcaption", -1);
          inline.children.push(capOpen, capText, capClose);
          image.attrs = image.attrs.filter((a) => a[0] !== "title");
        }
      }
    });
  });

```

- [ ] **Step 2: Verify the build still succeeds**

Run: `npx @11ty/eleventy 2>&1 | tail -2`
Expected: `Wrote 11 files` (or similar), no errors. (Render is exercised in Task 2.)

- [ ] **Step 3: Commit**

```bash
git add .eleventy.js
git commit -m "feat: markdown figure rule for standalone images with captions"
```

---

### Task 2: Sample embedded images + figure/image styling

**Files:**
- Modify: `src/experiences/goodbye-procore.md` (add a captioned image + an inline image)
- Modify: `src/css/style.css` (append figure/img styles)

**Interfaces:**
- Consumes: the figure rule (Task 1); existing placeholder SVGs under `/img/photography/`.
- Produces: a verifiable captioned figure and a plain inline image in the
  experiences detail; responsive image styling.

- [ ] **Step 1: Append a captioned image and an inline image to `src/experiences/goodbye-procore.md`**

At the very end of the file, add:

```markdown

![A placeholder photo](/img/photography/photo-1.svg "A captioned placeholder image")

Here is an inline image ![tiny](/img/photography/photo-2.svg) sitting within a sentence.
```

- [ ] **Step 2: Append figure/image styles to `src/css/style.css`**

Add at the end of the file:

```css
/* ---- Inline images in prose ---- */
.prose img {
  max-width: 100%;
  height: auto;
  display: block;
}

.figure {
  margin: 1.75rem 0;
}

.figure img {
  width: 100%;
}

.figure figcaption {
  color: var(--muted);
  font-size: 0.85rem;
  margin-top: 0.4rem;
}
```

- [ ] **Step 3: Build and verify the captioned figure renders**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
F=_site/experiences/goodbye-procore/index.html
grep -q '<figure class="figure">' "$F" \
  && grep -q '<figcaption>A captioned placeholder image</figcaption>' "$F" \
  && echo FIGURE_OK
```
Expected: prints `FIGURE_OK`.

- [ ] **Step 4: Verify the captioned image has no leftover `title` attribute**

Run:
```bash
F=_site/experiences/goodbye-procore/index.html
# The figure's img must not carry a title= attribute.
grep -o '<figure class="figure">.*photo-1.svg[^>]*>' "$F" | grep -q 'title=' && echo "HAS_TITLE_FAIL" || echo NO_TITLE_OK
```
Expected: prints `NO_TITLE_OK`.

- [ ] **Step 5: Verify the inline image stays a plain `<img>` (not a figure)**

The inline image (`photo-2.svg`) sits inside a sentence, so it must render as a
normal `<img>` within a `<p>`, NOT inside a `<figure>`.

Run:
```bash
F=_site/experiences/goodbye-procore/index.html
grep -q 'sitting within a sentence' "$F" \
  && grep -q '<p>Here is an inline image <img[^>]*photo-2.svg' "$F" \
  && echo INLINE_OK
```
Expected: prints `INLINE_OK`.

- [ ] **Step 6: Verify the CSS is present**

Run:
```bash
grep -q '.prose img' _site/css/style.css \
  && grep -q '.figure figcaption' _site/css/style.css \
  && echo CSS_OK
```
Expected: prints `CSS_OK`.

- [ ] **Step 7: Commit**

```bash
git add src/experiences/goodbye-procore.md src/css/style.css
git commit -m "feat: responsive embedded images + captioned figure sample"
```

---

### Task 3: Remove click-to-expand on photography

**Files:**
- Modify: `src/photography.njk`
- Modify: `src/css/style.css` (replace `.photo` link styles)

**Interfaces:**
- Consumes: `photography` data; `.photo-grid` (existing).
- Produces: non-interactive photography grid (plain `<img class="photo">`).

- [ ] **Step 1: Replace the linked photo with a plain image in `src/photography.njk`**

Replace this block:

```njk
  <a class="photo" href="{{ p.src | url }}" target="_blank" rel="noopener">
    <img src="{{ p.src | url }}" alt="{{ p.alt }}" loading="lazy" />
  </a>
```

with:

```njk
  <img class="photo" src="{{ p.src | url }}" alt="{{ p.alt }}" loading="lazy" />
```

- [ ] **Step 2: Update the `.photo` CSS in `src/css/style.css`**

Replace this block:

```css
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

with:

```css
.photo {
  display: block;
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
}
```

- [ ] **Step 3: Build and verify photography images are not links**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
P=_site/photography/index.html
grep -q '<img class="photo"' "$P" \
  && ! grep -q '<a class="photo"' "$P" \
  && echo PHOTO_OK
```
Expected: prints `PHOTO_OK`.

- [ ] **Step 4: Commit**

```bash
git add src/photography.njk src/css/style.css
git commit -m "feat: photography images no longer click-to-expand"
```

---

### Task 4: More compact left nav

**Files:**
- Modify: `src/css/style.css`

**Interfaces:**
- Consumes: existing `.sidebar li`, `.nav-link`, mobile `.sidebar ul` rules.
- Produces: tighter nav spacing.

- [ ] **Step 1: Remove the nav item bottom margin**

In `src/css/style.css`, replace:

```css
.sidebar li {
  margin: 0 0 0.1rem;
}
```

with:

```css
.sidebar li {
  margin: 0;
}
```

- [ ] **Step 2: Tighten the nav-link line-height**

In `src/css/style.css`, replace:

```css
.nav-link {
  font-family: var(--serif);
  font-style: italic;
  font-size: 1.05rem;
  color: var(--muted);
  text-decoration: none;
  transition: color 0.2s ease;
}
```

with:

```css
.nav-link {
  font-family: var(--serif);
  font-style: italic;
  font-size: 1.05rem;
  line-height: 1.3;
  color: var(--muted);
  text-decoration: none;
  transition: color 0.2s ease;
}
```

- [ ] **Step 3: Tighten the mobile nav gap**

In `src/css/style.css`, inside the `@media (max-width: 640px)` block, replace:

```css
  .sidebar ul {
    text-align: left;
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.1rem;
  }
```

with:

```css
  .sidebar ul {
    text-align: left;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.1rem;
  }
```

- [ ] **Step 4: Build and verify the nav spacing changes**

Run: `npx @11ty/eleventy 2>&1 | tail -1`
Then:
```bash
grep -q "line-height: 1.3;" _site/css/style.css \
  && grep -q "gap: 0.4rem 1.1rem;" _site/css/style.css \
  && echo NAV_OK
```
Expected: prints `NAV_OK`.

- [ ] **Step 5: Commit**

```bash
git add src/css/style.css
git commit -m "style: tighten left-nav spacing further"
```

---

### Task 5: Visual verification

**Files:**
- None (verification only).

- [ ] **Step 1: Serve and screenshot the detail page (figure) and nav**

```bash
cd _site && python3 -m http.server 8126 >/tmp/imgtest.log 2>&1 &
echo $! > /tmp/imgtest.pid
cd ..
sleep 1
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p /tmp/shots
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1100,760 --screenshot=/tmp/shots/detail-image.png "http://localhost:8126/experiences/goodbye-procore/" >/dev/null 2>&1
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1100,640 --screenshot=/tmp/shots/compact-nav.png "http://localhost:8126/" >/dev/null 2>&1
echo "screenshots saved"
kill $(cat /tmp/imgtest.pid) 2>/dev/null; rm -f /tmp/imgtest.pid
echo stopped
```
Expected: prints `screenshots saved` then `stopped`. Inspect `/tmp/shots/detail-image.png` (captioned figure renders in the body) and `/tmp/shots/compact-nav.png` (tighter nav).

---

## Post-implementation notes

- Authoring images: `![alt](/img/<section>/<file>)`; add `"Caption"` after the
  path for a caption. Put image files under `src/img/` (passthrough-copied).
- The sample image added to `goodbye-procore.md` uses an existing placeholder SVG;
  replace or remove as desired.
- Known limitation: Markdown image `src` values are root-relative and are NOT
  rewritten by `pathPrefix` (unlike templated `| url` links). This is fine for a
  root-domain / `username.github.io` deploy; for a project-repo subpath deploy,
  author detail-body image paths accordingly.
