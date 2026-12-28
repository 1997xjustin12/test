#!/usr/bin/env node
/**
 * Step 2 of the public/ → Media library migration: upload + mapping.
 * See docs/reference/public-images-migration.md.
 *
 *   node scripts/media-migration/upload.mjs                 # dry run (default): what would happen
 *   node scripts/media-migration/upload.mjs --apply         # upload for real
 *   node scripts/media-migration/upload.mjs --apply --limit 5 --only migrate
 *   node scripts/media-migration/upload.mjs --env .env.bbq  # credentials from another env file
 *
 * Reads scripts/media-migration/manifest.json (run inventory.mjs first) and
 * uploads every "migrate" and "archive" file, under its folder-prefixed
 * library name. Idempotent:
 *   - a file already in the library (same original sha256) is reused, never re-uploaded;
 *   - a file already in mapping.json is skipped.
 * So a run can be stopped and resumed.
 *
 * After each upload it checks the CDN copy: answers 200, same width/height.
 * A file that fails is recorded with status "hold" and stays out of the
 * runtime map, so the site keeps serving it from public/.
 * Quality (re-encoding) is checked separately by verify-quality.mjs.
 *
 * Writes:
 *   scripts/media-migration/mapping.json  every uploaded path → { id, url, width, height, status }
 *   src/app/data/media-map.json           runtime map, only the slug folders read by
 *                                         lib/media-map.js (brand-logo, nav-item-images, categories)
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { imageSize } = require("next/dist/compiled/image-size");

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../..");
const MANIFEST = path.join(ROOT, "scripts/media-migration/manifest.json");
const MAPPING = path.join(ROOT, "scripts/media-migration/mapping.json");
const RUNTIME_MAP = path.join(ROOT, "src/app/data/media-map.json");
const SLUG_FOLDERS = /^\/images\/(brand-logo|nav-item-images|categories)\//;
// Test uploads the backend team has been asked to delete — never point the site at them.
const NEVER_REUSE = new Set(["probe.webp", "zeta-sample.webp"]);

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const APPLY = process.argv.includes("--apply");
const LIMIT = Number(arg("--limit", Infinity));
const ONLY = arg("--only", null); // "migrate" | "archive"
const envFile = arg("--env", ".env.solana");

const env = Object.fromEntries(
  fs.readFileSync(path.join(ROOT, envFile), "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
  }),
);
const BASE = (env.NEXT_SOLANA_BACKEND_URL || "").replace(/\/+$/, "");
const KEY = env.BACKEND_FILES_API_KEY;
if (!BASE || !KEY) {
  console.error(`No NEXT_SOLANA_BACKEND_URL / BACKEND_FILES_API_KEY in ${envFile}.`);
  process.exit(1);
}
const auth = { Authorization: `Api-Key ${KEY}` };

const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const mapping = fs.existsSync(MAPPING) ? JSON.parse(fs.readFileSync(MAPPING, "utf8")) : {};

// The library as it is now, keyed by the uploaded original's sha256.
async function libraryByOriginalSha() {
  const out = new Map();
  for (let offset = 0; ; offset += 100) {
    const r = await fetch(`${BASE}/api/files/?limit=100&offset=${offset}`, { headers: auth });
    if (!r.ok) throw new Error(`library list: HTTP ${r.status}`);
    const { count, results = [] } = await r.json();
    for (const f of results) {
      if (NEVER_REUSE.has(f.name) || NEVER_REUSE.has(f.original?.name)) continue;
      if (f.original?.sha256 && !out.has(f.original.sha256)) out.set(f.original.sha256, f);
    }
    if (offset + 100 >= count || !results.length) break;
  }
  return out;
}

const MIME = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", avif: "image/avif", svg: "image/svg+xml" };

async function upload(entry) {
  const abs = path.join(ROOT, "public", entry.path);
  const buf = fs.readFileSync(abs);
  const ext = entry.path.split(".").pop().toLowerCase();
  const form = new FormData();
  form.append("file", new Blob([buf], { type: MIME[ext] || "application/octet-stream" }), entry.libraryName);
  const r = await fetch(`${BASE}/api/files/`, { method: "POST", headers: auth, body: form });
  const body = await r.json().catch(() => null);
  if (!r.ok) throw new Error(body?.detail || `HTTP ${r.status}`);
  return body;
}

async function check(entry, stored) {
  const r = await fetch(stored.url);
  if (!r.ok) return `CDN answered HTTP ${r.status}`;
  if (!entry.width) return null; // svg/ico: no dimensions to compare
  try {
    const d = imageSize(Buffer.from(await r.arrayBuffer()));
    if (d.width !== entry.width || d.height !== entry.height) return `size changed ${entry.width}×${entry.height} → ${d.width}×${d.height}`;
  } catch (e) {
    return `CDN copy unreadable: ${e.message}`;
  }
  return null;
}

function writeOutputs() {
  const sorted = Object.fromEntries(Object.entries(mapping).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(MAPPING, JSON.stringify(sorted, null, 1) + "\n");
  const runtime = Object.fromEntries(
    Object.entries(sorted).filter(([p, m]) => SLUG_FOLDERS.test(p) && m.status === "ok").map(([p, m]) => [p, m.url]),
  );
  fs.writeFileSync(RUNTIME_MAP, JSON.stringify(runtime, null, 1) + "\n");
}

const todo = manifest.files
  .filter((f) => (ONLY ? f.action === ONLY : f.action === "migrate" || f.action === "archive"))
  .filter((f) => !mapping[f.path] || mapping[f.path].status !== "ok")
  .slice(0, LIMIT);

const library = await libraryByOriginalSha();
console.log(`${APPLY ? "APPLY" : "DRY RUN"} — ${todo.length} file(s) to process; library has ${library.size} original(s).`);

const tally = { reused: 0, uploaded: 0, hold: 0, failed: 0 };
for (const entry of todo) {
  const existing = library.get(entry.sha256);
  if (!APPLY) {
    console.log(`  ${existing ? "reuse " : "upload"} ${entry.path} → ${existing ? existing.url : entry.libraryName}`);
    existing ? tally.reused++ : tally.uploaded++;
    continue;
  }
  try {
    const stored = existing || (await upload(entry));
    const problem = await check(entry, stored);
    mapping[entry.path] = {
      id: stored.id,
      url: stored.url,
      name: stored.name,
      width: stored.width ?? null,
      height: stored.height ?? null,
      size: stored.size,
      originalSize: entry.size,
      action: entry.action,
      status: problem ? "hold" : "ok",
      ...(problem ? { problem } : {}),
    };
    existing ? tally.reused++ : tally.uploaded++;
    if (problem) tally.hold++;
    console.log(`  ${problem ? "HOLD " : "ok   "} ${entry.path} → ${stored.url}${problem ? `  (${problem})` : ""}`);
  } catch (e) {
    tally.failed++;
    console.log(`  FAIL  ${entry.path}: ${e.message}`);
  }
  writeOutputs(); // after every file, so an interrupted run loses nothing
}
if (APPLY) writeOutputs();
console.log(tally);
