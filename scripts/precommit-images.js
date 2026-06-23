#!/usr/bin/env node
// The single commit-time image tool. On commit it:
//   1. compresses + converts each staged raster image to an optimized .webp
//      (capped to MAX_EDGE / MAX_KB, metadata stripped), replacing the original;
//   2. rewrites staged references (.jpg/.jpeg/.png -> .webp) when the matching
//      .webp exists, re-staging the changed files.
//
// Soft by design: per-file problems are reported but never block the commit,
// and non-webp images still build fine. Build-time responsive WebP variants are
// produced separately by @11ty/eleventy-img (see .eleventy.js) — this script
// only standardizes the committed source files and their references. Config is
// shared via image.config.js.
//
// Invoked by .husky/pre-commit. Usage: node scripts/precommit-images.js

const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const cfg = require("../image.config.js");

const ROOT = path.resolve(__dirname, "..");
const KB = 1024;
const IMG_ROOTS = ["content", "src"].map((d) => path.join(ROOT, d));
const TEXT_EXT = new Set([".md", ".njk", ".json"]);
// /img/<base>.<rasterext> — base captured so we can swap the extension.
const RASTER_REF = /(\/img\/[^\s"')]+?)\.(jpe?g|png)\b/gi;

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" });
}

function stagedFiles() {
  return git(["diff", "--cached", "--name-only", "--diff-filter=ACM", "-z"])
    .split("\0")
    .filter(Boolean);
}

const kb = (bytes) => Math.round(bytes / KB) + "KB";

// ─── 1. compress + convert staged images to .webp ──────────────────────────

function isRaster(file) {
  return cfg.RASTER_EXT.includes(path.extname(file).toLowerCase());
}

// Same name, .webp extension.
function webpPath(absPath) {
  return path.join(
    path.dirname(absPath),
    path.basename(absPath, path.extname(absPath)) + ".webp"
  );
}

function encode(input, { quality, edge }) {
  return sharp(input)
    .rotate() // honor EXIF orientation before metadata is stripped
    .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
    .webp({ quality })
    .toBuffer({ resolveWithObject: true });
}

// Drive quality/edge down until under the byte budget or hard floors are hit.
async function compressToBudget(input, startEdge) {
  let edge = startEdge;
  let quality = cfg.WEBP_QUALITY;
  let best = await encode(input, { quality, edge });
  while (best.data.length > cfg.MAX_KB * KB) {
    if (quality - cfg.QUALITY_STEP >= cfg.QUALITY_FLOOR) {
      quality -= cfg.QUALITY_STEP;
    } else if (Math.round(edge * cfg.EDGE_SHRINK) >= cfg.MIN_EDGE) {
      edge = Math.round(edge * cfg.EDGE_SHRINK);
      quality = cfg.WEBP_QUALITY; // reset on shrink
    } else {
      break; // hard floor reached; accept the smallest we produced
    }
    best = await encode(input, { quality, edge });
  }
  return best;
}

// Returns { skipped } or { out, converted, before, after }.
async function optimizeImage(absPath) {
  const isWebp = path.extname(absPath).toLowerCase() === ".webp";
  const outPath = webpPath(absPath);
  const original = await fs.promises.readFile(absPath);
  const meta = await sharp(original).metadata();
  const longest = Math.max(meta.width || 0, meta.height || 0);

  // Idempotency: an already-webp file within both budgets is left alone.
  if (isWebp && longest <= cfg.MAX_EDGE && original.length <= cfg.MAX_KB * KB) {
    return { skipped: true };
  }

  const result = await compressToBudget(original, Math.min(longest, cfg.MAX_EDGE));
  if (isWebp && result.data.length >= original.length) return { skipped: true };

  // Atomic write (temp → rename), then drop the original if the name changed.
  const tmp = path.join(
    path.dirname(outPath),
    `.${path.basename(outPath)}.tmp-${process.pid}`
  );
  await fs.promises.writeFile(tmp, result.data);
  await fs.promises.rename(tmp, outPath);
  const converted = outPath !== absPath;
  if (converted) await fs.promises.unlink(absPath);

  return { out: outPath, converted, before: original.length, after: result.data.length };
}

async function convertStagedImages(staged) {
  for (const file of staged.filter(isRaster)) {
    const abs = path.join(ROOT, file);
    if (!fs.existsSync(abs)) continue; // staged then deleted — handled
    try {
      const r = await optimizeImage(abs);
      if (r.skipped) continue;
      if (r.converted) {
        const out = path.relative(ROOT, r.out);
        git(["rm", "-f", "--cached", "--quiet", "--", file]); // drop original from index
        git(["add", "--", out]); // stage the new .webp
        console.log(`  webp  ${file} -> ${out}  (${kb(r.before)} -> ${kb(r.after)})`);
      } else {
        git(["add", "--", file]); // re-stage the optimized .webp
        console.log(`  opt   ${file}  (${kb(r.before)} -> ${kb(r.after)})`);
      }
    } catch (err) {
      console.error(`  skip  ${file} (${err.message})`); // soft: never blocks
    }
  }
}

// ─── 2. rewrite staged references to .webp ──────────────────────────────────

function refResolves(ref) {
  const rel = ref.replace(/^\//, "");
  return IMG_ROOTS.some((r) => fs.existsSync(path.join(r, rel)));
}

function isTextTarget(file) {
  if (path.basename(file) === "README.md") return false;
  if (!TEXT_EXT.has(path.extname(file))) return false;
  return file.startsWith("content/") || file.startsWith("src/");
}

// BEFORE check lives here: only rewrite when the .webp twin already exists, so a
// reference is never repointed at an image that was never there.
function rewriteChunk(chunk, onRewrite) {
  return chunk.replace(RASTER_REF, (match, base) => {
    const webpRef = base + ".webp";
    if (!refResolves(webpRef)) return match;
    onRewrite(match, webpRef);
    return webpRef;
  });
}

// For .njk, protect comment blocks — only rewrite the non-comment chunks.
function rewrite(text, isNjk, onRewrite) {
  if (!isNjk) return rewriteChunk(text, onRewrite);
  return text
    .split(/(\{#[\s\S]*?#\})/g)
    .map((part, i) => (i % 2 === 0 ? rewriteChunk(part, onRewrite) : part))
    .join("");
}

function convertStagedRefs(staged) {
  for (const file of staged.filter(isTextTarget)) {
    const abs = path.join(ROOT, file);
    if (!fs.existsSync(abs)) continue;

    const before = fs.readFileSync(abs, "utf8");
    const changes = [];
    const after = rewrite(before, file.endsWith(".njk"), (from, to) =>
      changes.push([from, to])
    );
    if (after === before) continue;

    fs.writeFileSync(abs, after);

    // AFTER check: re-read the saved file and confirm each new ref resolves.
    const saved = fs.readFileSync(abs, "utf8");
    if (changes.some(([, to]) => !saved.includes(to) || !refResolves(to))) {
      console.error(`  skip  ${file} (rewrite verification failed)`);
      continue; // don't stage a file we couldn't verify
    }

    git(["add", "--", file]);
    for (const [from, to] of changes) console.log(`  ref   ${file}: ${from} -> ${to}`);
  }
}

async function main() {
  const staged = stagedFiles();
  if (!staged.length) return;
  await convertStagedImages(staged); // step 1: images exist as .webp on disk
  convertStagedRefs(staged); // step 2: references now point at them
}

// Soft: report any unexpected failure but never block the commit.
main().catch((err) => console.error(`image pipeline warning: ${err.message}`));
