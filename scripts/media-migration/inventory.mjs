#!/usr/bin/env node
/**
 * Step 1 of the public/ → Media library migration: a READ-ONLY inventory.
 * See docs/reference/public-images-migration.md.
 *
 *   node scripts/media-migration/inventory.mjs [--env .env.solana]
 *
 * For every file in public/ it records size, sha256, dimensions and every
 * reference to it, then decides an action:
 *   keep     stays in public/ (favicons, non-images, decisions in the plan §6)
 *   migrate  referenced by code, Redis or a slug lookup
 *   archive  no reference found — uploaded as "archive-…" so its old URL can redirect
 *   drop     create-next-app leftovers, deleted outright
 *
 * Sources: src/** + next.config.ts + tailwind.config.ts (literal, URL-encoded,
 * bare file name), every Redis key (SCAN/TYPE/GET/HGETALL/LRANGE only), backend
 * blog posts for all three stores, product descriptions in Elasticsearch.
 *
 * Writes scripts/media-migration/manifest.json. Nothing is changed anywhere.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { imageSize } = require("next/dist/compiled/image-size");

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../..");
const OUT = path.join(ROOT, "scripts/media-migration/manifest.json");
const envFile = process.argv.includes("--env") ? process.argv[process.argv.indexOf("--env") + 1] : ".env.solana";

// Plan §6 decisions (18/28 Dec 2026).
const KEEP = [
  /^\/favicon\.ico$/, // browsers request it at the root
  /^\/favicon\//, // favicons stay in public/
  /^\/logo-s1\.webp$/, // Solana's default favicon (metadata.jsx)
  /^\/oko-favicon\.ico$/, /^\/bbq-favicon\.ico$/,
  /^\/data\//, // not images (feed generator)
];
const DROP = [/^\/(next|vercel|file|globe|window)\.svg$/];
const SLUG_FOLDERS = /^\/images\/(brand-logo|nav-item-images|categories)\//;
const IMAGE_EXT = /\.(webp|png|jpe?g|gif|avif|svg|ico)$/i;

const readEnv = (file) =>
  Object.fromEntries(
    fs.readFileSync(path.join(ROOT, file), "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
  );
const env = readEnv(envFile);

const walk = (dir, skip = []) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) return skip.includes(e.name) ? [] : walk(p, skip);
        return [p];
      })
    : [];
const rel = (p, base = ROOT) => path.relative(base, p).split(path.sep).join("/");

// ── public/ files ────────────────────────────────────────────────────────────
const publicDir = path.join(ROOT, "public");
const files = walk(publicDir).map((abs) => {
  const pub = "/" + rel(abs, publicDir);
  const buf = fs.readFileSync(abs);
  let dims = null;
  if (IMAGE_EXT.test(pub) && !/\.ico$/i.test(pub)) {
    try {
      const d = imageSize(buf);
      dims = { width: d.width, height: d.height, type: d.type };
    } catch {}
  }
  return {
    path: pub,
    size: buf.length,
    sha256: crypto.createHash("sha256").update(buf).digest("hex"),
    ...dims,
    refs: { code: [], redis: [], blogs: [], products: 0, slug: SLUG_FOLDERS.test(pub) },
  };
});
const byPath = new Map(files.map((f) => [f.path, f]));
const lookup = (p) => {
  if (byPath.has(p)) return byPath.get(p);
  try {
    return byPath.get(decodeURI(p));
  } catch {
    return undefined;
  }
};

// ── code ─────────────────────────────────────────────────────────────────────
const codeFiles = [
  ...walk(path.join(ROOT, "src"), ["node_modules"]).filter((p) => /\.(jsx?|tsx?|mjs|css|scss|json)$/.test(p) && !p.endsWith("media-map.json")),
  ...["next.config.ts", "tailwind.config.ts"].map((f) => path.join(ROOT, f)).filter(fs.existsSync),
];
for (const abs of codeFiles) {
  const text = fs.readFileSync(abs, "utf8");
  for (const f of files) {
    const name = f.path.split("/").pop();
    const literal = [f.path, encodeURI(f.path), f.path.slice(1)].some((n) => text.includes(n));
    const bare = !literal && name.length > 8 && (text.includes(`/${name}`) || text.includes(`/${encodeURIComponent(name)}`));
    if (literal || bare) f.refs.code.push({ file: rel(abs), match: literal ? "path" : "name" });
  }
}

// ── Redis (read-only) ────────────────────────────────────────────────────────
const PATH_RE = /(\/(?:images|logo|favicon|icons|data)\/[^"'\s)?#\\]+|\/[A-Za-z0-9 @%._-]+\.(?:webp|png|jpe?g|svg|ico|avif|gif))/g;
async function scanRedis() {
  const url = env.NEXT_UPSTASH_REDIS_REST_URL;
  const token = env.NEXT_UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return console.warn("Redis: no credentials in", envFile);
  const cmd = async (...args) => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(args) });
    const j = await r.json();
    if (j.error) throw new Error(j.error);
    return j.result;
  };
  const keys = [];
  let cursor = "0";
  do {
    const [next, batch] = await cmd("SCAN", cursor, "COUNT", "1000");
    keys.push(...batch);
    cursor = String(next);
  } while (cursor !== "0");
  for (const key of keys) {
    const type = await cmd("TYPE", key);
    let text;
    if (type === "string") text = String((await cmd("GET", key)) ?? "");
    else if (type === "hash") text = JSON.stringify(await cmd("HGETALL", key));
    else if (type === "list") text = JSON.stringify(await cmd("LRANGE", key, "0", "-1"));
    else continue;
    for (const m of text.matchAll(PATH_RE)) {
      const f = lookup(m[1]);
      if (f && !f.refs.redis.includes(key)) f.refs.redis.push(key);
    }
  }
  console.log(`Redis: ${keys.length} keys scanned`);
}

// ── backend blog posts (all three stores) ────────────────────────────────────
async function scanBlogs() {
  const base = (env.NEXT_SOLANA_BACKEND_URL || "").replace(/\/+$/, "");
  const key = env.NEXT_SOLANA_COLLECTIONS_KEY;
  if (!base || !key) return console.warn("Blogs: no backend credentials in", envFile);
  for (const store of ["solanafireplaces.com", "bbqgrilloutlet.com", "outdoorkitchenoutlet.com"]) {
    let count = 0;
    for (let page = 1; page < 100; page += 1) {
      const r = await fetch(`${base}/api/blogs/?store=${store}&page=${page}&page_size=50`, { headers: { Authorization: `Api-Key ${key}`, Accept: "application/json" } });
      if (!r.ok) break;
      const data = await r.json();
      const posts = data?.results || [];
      count += posts.length;
      const text = JSON.stringify(posts);
      for (const m of text.matchAll(PATH_RE)) {
        const f = lookup(m[1]);
        if (f && !f.refs.blogs.includes(store)) f.refs.blogs.push(store);
      }
      if (!data?.next || !posts.length) break;
    }
    console.log(`Blogs: ${store} ${count} posts scanned`);
  }
}

// ── product descriptions ─────────────────────────────────────────────────────
async function scanProducts() {
  const es = env.NEXT_ES_URL, apiKey = env.NEXT_ES_API_KEY;
  if (!es || !apiKey) return console.warn("Products: no ES credentials in", envFile);
  const folders = [...new Set(files.map((f) => f.path.split("/").slice(1, -1).join("/")).filter(Boolean))];
  const query = folders.map((f) => `"${f}"`).join(" OR ");
  const r = await fetch(`${es}/solana_updated_product_index/_search`, {
    method: "POST",
    headers: { Authorization: `ApiKey ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ size: 50, _source: ["handle", "body_html"], query: { query_string: { query, fields: ["body_html"] } } }),
  });
  const hits = (await r.json())?.hits?.hits || [];
  for (const h of hits) for (const m of String(h._source?.body_html || "").matchAll(PATH_RE)) {
    const f = lookup(m[1]);
    if (f) f.refs.products += 1;
  }
  console.log(`Products: ${hits.length} descriptions mention a public/ folder name`);
}

await Promise.all([scanRedis(), scanBlogs(), scanProducts()]);

// ── decide ───────────────────────────────────────────────────────────────────
for (const f of files) {
  const r = f.refs;
  const referenced = r.code.length || r.redis.length || r.blogs.length || r.products || r.slug;
  f.action = KEEP.some((re) => re.test(f.path)) || !IMAGE_EXT.test(f.path)
    ? "keep"
    : DROP.some((re) => re.test(f.path))
      ? "drop"
      : referenced
        ? "migrate"
        : "archive";
  // Library name: folder-prefixed so the flat library stays searchable.
  const parts = f.path.split("/").filter(Boolean);
  const folder = parts.slice(0, -1).filter((p) => p !== "images").join("-");
  const stem = (folder ? `${folder}-` : "") + parts.at(-1).replace(/\s+/g, "-");
  f.libraryName = f.action === "archive" ? `archive-${stem}` : stem;
}

const summary = {};
for (const f of files) {
  summary[f.action] ??= { files: 0, mb: 0 };
  summary[f.action].files += 1;
  summary[f.action].mb = +(summary[f.action].mb + f.size / 1e6).toFixed(2);
}
fs.writeFileSync(OUT, JSON.stringify({ generated: new Date().toISOString(), summary, files }, null, 1) + "\n");
console.log("\nSummary:", summary);
console.log("Wrote", rel(OUT));
