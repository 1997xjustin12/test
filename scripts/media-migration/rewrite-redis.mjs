#!/usr/bin/env node
/**
 * Step 3d of the public/ → Media library migration: point saved admin configs
 * in Redis (menu, homepage, Get page, logos…) at the Media library.
 * See docs/reference/public-images-migration.md §4.3.
 *
 *   node scripts/media-migration/rewrite-redis.mjs                     # dry run: every change, nothing written
 *   node scripts/media-migration/rewrite-redis.mjs --apply             # back up, then write
 *   node scripts/media-migration/rewrite-redis.mjs --apply --revalidate https://a.com,https://b.com
 *   node scripts/media-migration/rewrite-redis.mjs --restore docs/reference/media-migration/redis-backup-<stamp>
 *
 * Only exact public/ paths that are in mapping.json with status "ok" are
 * replaced, and only where they stand as a whole value or URL (after a quote,
 * parenthesis or start, before a quote, parenthesis, "?", "#", whitespace or
 * end) — never as part of a longer URL. Paths not in the map are left alone,
 * so the site keeps loading them from public/.
 *
 * --apply first writes every changed key's original value to
 * docs/reference/media-migration/redis-backup-<stamp>/ (one JSON file per key,
 * with its TTL), then SETs the new value keeping the TTL. --restore writes a
 * backup back. --revalidate calls each storefront's /api/revalidate-all with
 * REVALIDATE_SECRET from the env file, so cached pages pick the change up.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../..");
const MAPPING = path.join(ROOT, "scripts/media-migration/mapping.json");
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const APPLY = process.argv.includes("--apply");
const RESTORE = arg("--restore", null);
const REVALIDATE = arg("--revalidate", "");
const envFile = arg("--env", ".env.solana");

const env = Object.fromEntries(
  fs.readFileSync(path.join(ROOT, envFile), "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => {
    const i = l.indexOf("=");
    return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
  }),
);
const cmd = async (...args) => {
  const r = await fetch(env.NEXT_UPSTASH_REDIS_REST_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.NEXT_UPSTASH_REDIS_REST_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const j = await r.json();
  if (j.error) throw new Error(`${args[0]}: ${j.error}`);
  return j.result;
};

async function revalidate() {
  if (!REVALIDATE) return;
  if (!env.REVALIDATE_SECRET) return console.warn("No REVALIDATE_SECRET in", envFile, "— clear caches from each admin's Cache screen instead.");
  for (const site of REVALIDATE.split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean)) {
    const r = await fetch(`${site}/api/revalidate-all?secret=${encodeURIComponent(env.REVALIDATE_SECRET)}`).catch((e) => ({ ok: false, status: e.message }));
    console.log(`revalidate ${site}: ${r.ok ? "ok" : `failed (${r.status})`}`);
  }
}

// ── restore ──────────────────────────────────────────────────────────────────
if (RESTORE) {
  const dir = path.resolve(ROOT, RESTORE);
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const { key, value, ttl } = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
    if (ttl > 0) await cmd("SET", key, value, "EX", String(ttl));
    else await cmd("SET", key, value);
    console.log(`restored ${key}`);
  }
  await revalidate();
  process.exit(0);
}

// ── rewrite ──────────────────────────────────────────────────────────────────
const mapping = JSON.parse(fs.readFileSync(MAPPING, "utf8"));
const entries = Object.entries(mapping).filter(([, m]) => m.status === "ok");
if (!entries.length) {
  console.log("mapping.json has no uploaded files yet — run upload.mjs --apply first.");
  process.exit(0);
}
// Longest first, so /images/feature/a-b.webp is replaced before a shorter path could match.
const variants = entries
  .flatMap(([p, m]) => [...new Set([p, encodeURI(p)])].map((v) => [v, m.url]))
  .sort((a, b) => b[0].length - a[0].length);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pattern = new RegExp(`(^|["'(\\s])(${variants.map(([v]) => escape(v)).join("|")})(?=$|["')?#\\s\\\\])`, "g");
const target = Object.fromEntries(variants);

const keys = [];
let cursor = "0";
do {
  const [next, batch] = await cmd("SCAN", cursor, "COUNT", "1000");
  keys.push(...batch);
  cursor = String(next);
} while (cursor !== "0");

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const backupDir = path.join(ROOT, "docs/reference/media-migration", `redis-backup-${stamp}`);
let changedKeys = 0, changedPaths = 0;
for (const key of keys.sort()) {
  const type = await cmd("TYPE", key);
  if (type !== "string") continue;
  const value = String((await cmd("GET", key)) ?? "");
  const changes = [];
  const next = value.replace(pattern, (whole, lead, p) => {
    changes.push(p);
    return lead + target[p];
  });
  if (!changes.length) continue;
  changedKeys++;
  changedPaths += changes.length;
  console.log(`${APPLY ? "write" : "would change"} ${key}: ${changes.length} path(s)`);
  for (const p of [...new Set(changes)].slice(0, 5)) console.log(`    ${p} → ${target[p]}`);
  if ([...new Set(changes)].length > 5) console.log(`    … ${[...new Set(changes)].length - 5} more`);
  if (APPLY) {
    const ttl = Number(await cmd("TTL", key));
    fs.mkdirSync(backupDir, { recursive: true });
    fs.writeFileSync(path.join(backupDir, `${key.replace(/[^\w.-]/g, "_")}.json`), JSON.stringify({ key, ttl, value }));
    if (ttl > 0) await cmd("SET", key, next, "EX", String(ttl));
    else await cmd("SET", key, next);
  }
}
console.log(`\n${APPLY ? "Changed" : "Would change"} ${changedPaths} path(s) in ${changedKeys} key(s) of ${keys.length}.`);
if (APPLY && changedKeys) {
  console.log(`Backup: ${path.relative(ROOT, backupDir)}  (undo: --restore ${path.relative(ROOT, backupDir)})`);
  await revalidate();
}
