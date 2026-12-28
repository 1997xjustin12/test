#!/usr/bin/env node
/**
 * Step 3c of the public/ → Media library migration: point literal public/
 * image paths in the code at the Media library.
 * See docs/reference/public-images-migration.md §4.3.
 *
 *   node scripts/media-migration/rewrite-code.mjs           # dry run: files and counts
 *   node scripts/media-migration/rewrite-code.mjs --apply   # edit the files (review with git diff)
 *
 * Replaces an exact path from mapping.json (status "ok") wherever it stands as
 * a whole string or CSS url() value — "…", '…', `…`, url(…) — never inside a
 * longer path. Covers .js/.jsx/.ts/.tsx/.json/.css under src/. Skips
 * lib/media-map.js and data/media-map.json (the runtime map).
 *
 * Paths the code builds from a slug are NOT literals and aren't touched here;
 * lib/media-map.js resolves those. References the inventory found only by
 * bare file name are listed at the end for a manual look.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../..");
const APPLY = process.argv.includes("--apply");
const mapping = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/media-migration/mapping.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/media-migration/manifest.json"), "utf8"));
const entries = Object.entries(mapping).filter(([, m]) => m.status === "ok");
if (!entries.length) {
  console.log("mapping.json has no uploaded files yet — run upload.mjs --apply first.");
  process.exit(0);
}

const variants = entries.flatMap(([p, m]) => [...new Set([p, encodeURI(p)])].map((v) => [v, m.url])).sort((a, b) => b[0].length - a[0].length);
const target = Object.fromEntries(variants);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pattern = new RegExp(`(["'\`(])(${variants.map(([v]) => escape(v)).join("|")})(?=["'\`)?#])`, "g");

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? (e.name === "node_modules" ? [] : walk(p)) : [p];
  });
const SKIP = /media-map\.(js|json)$/;
let files = 0, total = 0;
for (const abs of walk(path.join(ROOT, "src")).filter((p) => /\.(jsx?|tsx?|json|css)$/.test(p) && !SKIP.test(p))) {
  const text = fs.readFileSync(abs, "utf8");
  let n = 0;
  const next = text.replace(pattern, (whole, lead, p) => {
    n++;
    return lead + target[p];
  });
  if (!n) continue;
  files++;
  total += n;
  console.log(`${APPLY ? "edited" : "would edit"} ${path.relative(ROOT, abs).split(path.sep).join("/")}: ${n}`);
  if (APPLY) fs.writeFileSync(abs, next);
}
console.log(`\n${APPLY ? "Replaced" : "Would replace"} ${total} path(s) in ${files} file(s).`);

const byName = manifest.files.filter((f) => mapping[f.path]?.status === "ok" && f.refs.code.some((r) => r.match === "name"));
if (byName.length) {
  console.log(`\nCheck by hand — referenced by file name only, not as a full path (${byName.length}):`);
  for (const f of byName) console.log(`  ${f.path}  ← ${f.refs.code.filter((r) => r.match === "name").map((r) => r.file).join(", ")}`);
}
