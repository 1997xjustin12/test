#!/usr/bin/env node
/**
 * Refreshes the bundled copy of the catalogue exclusion lists.
 *
 *   node scripts/snapshot-catalog-exclusions.mjs            (uses process.env, then .env.local)
 *   node scripts/snapshot-catalog-exclusions.mjs --env .env.solana
 *   node scripts/snapshot-catalog-exclusions.mjs --check    (report only, exit 1 if out of date)
 *
 * Runs as `prebuild`, so every deploy ships with the lists as they were in
 * Redis at build time. The bundled copy is what the site falls back on when
 * Redis is down or the key is missing: see src/app/lib/catalog-exclusions.js
 * and docs/reference/catalog-exclusions.md.
 *
 * It never fails a build. If Redis can't be reached, or answers with nothing
 * usable, the committed snapshot is left as it is and the build carries on
 * with it. The file is only rewritten when the lists themselves changed, so a
 * build doesn't touch it for nothing.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SNAPSHOT = path.join(root, "src/app/data/catalog-exclusions.snapshot.json");
const KEY = "catalog_exclusions";
const TIMEOUT_MS = 5000;

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const envArg = args.includes("--env") ? args[args.indexOf("--env") + 1] : null;

const readEnvFile = (file) => {
  try {
    return Object.fromEntries(
      fs.readFileSync(path.resolve(root, file), "utf8")
        .split(/\r?\n/)
        .map((line) => line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/))
        .filter(Boolean)
        .map(([, k, v]) => [k, v.replace(/^["']|["']$/g, "")]),
    );
  } catch {
    return {};
  }
};

const env = envArg ? readEnvFile(envArg) : { ...readEnvFile(".env.local"), ...process.env };
const url = env.NEXT_UPSTASH_REDIS_REST_URL;
const token = env.NEXT_UPSTASH_REDIS_REST_TOKEN;

const log = (msg) => console.log(`[exclusions snapshot] ${msg}`);
const clean = (list) =>
  Array.isArray(list) ? [...new Set(list.map((v) => String(v ?? "").trim()).filter(Boolean))] : null;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const current = JSON.parse(fs.readFileSync(SNAPSHOT, "utf8"));

async function main() {
  if (!url || !token) {
    log("no Redis credentials; keeping the committed snapshot.");
    return;
  }

  let stored;
  try {
    // Command as a JSON body to the root, the way @upstash/redis sends it: the
    // self-hosted server answers 404 to the path form (/get/<key>).
    const res = await fetch(url.replace(/\/$/, ""), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["GET", KEY]),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { result } = await res.json();
    stored = typeof result === "string" ? JSON.parse(result) : result;
  } catch (error) {
    log(`Redis unavailable (${error.message}); keeping the committed snapshot.`);
    return;
  }

  const brands = clean(stored?.brands);
  const collections = clean(stored?.collections);
  if (!brands || !collections) {
    // A missing key is exactly the case the snapshot exists for. Never replace
    // a good list with "nothing".
    log(`"${KEY}" is missing or malformed in Redis; keeping the committed snapshot.`);
    return;
  }

  if (same(brands, current.brands) && same(collections, current.collections)) {
    log(`up to date (${brands.length} brands, ${collections.length} collections).`);
    return;
  }

  if (checkOnly) {
    log("OUT OF DATE: Redis and the bundled snapshot differ.");
    log(`  Redis:    brands ${JSON.stringify(brands)} collections ${JSON.stringify(collections)}`);
    log(`  snapshot: brands ${JSON.stringify(current.brands)} collections ${JSON.stringify(current.collections)}`);
    process.exitCode = 1;
    return;
  }

  const next = {
    brands,
    collections,
    updatedAt: stored.updatedAt ?? null,
    snapshotAt: new Date().toISOString(),
  };
  fs.writeFileSync(SNAPSHOT, `${JSON.stringify(next, null, 2)}\n`);
  log(`updated: ${brands.length} brands, ${collections.length} collections (saved ${next.updatedAt}).`);
}

main().catch((error) => {
  // Belt and braces: whatever happens, the build goes on with the committed file.
  log(`unexpected error (${error.message}); keeping the committed snapshot.`);
});
