#!/usr/bin/env node
/**
 * Step 4 of the public/ → Media library migration: is anything still loading
 * an image from public/? Must report zero (apart from the "keep" files) before
 * any file is deleted. See docs/reference/public-images-migration.md §4.6.
 *
 *   node scripts/media-migration/crawl-check.mjs https://www.solanafireplaces.com [https://… …] [--sitemap 40]
 *
 * Fetches a fixed set of pages per site plus the first N URLs of its sitemap,
 * and lists every src / srcset / CSS url() / next/image URL that still points
 * at a public/ image path. Plain HTML, so it also sees the server-rendered
 * parts of client components. Read-only. Exit code 1 when something is found.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../..");
const args = process.argv.slice(2);
const SITEMAP_N = args.includes("--sitemap") ? Number(args[args.indexOf("--sitemap") + 1]) : 40;
const sites = args.filter((a, i) => /^https?:\/\//.test(a) && args[i - 1] !== "--sitemap").map((s) => s.replace(/\/+$/, ""));
if (!sites.length) {
  console.log("Usage: crawl-check.mjs <site url> [more…] [--sitemap N]");
  process.exit(2);
}

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/media-migration/manifest.json"), "utf8"));
const keep = new Set(manifest.files.filter((f) => f.action === "keep").map((f) => f.path));
const FIXED = ["/", "/brands", "/categories", "/search", "/get", "/cart", "/checkout", "/blogs", "/order-status/demo",
  "/brand/bbq-grill-outlet", "/brand/eloquence", "/brand/solana-bbq-grills", "/product/this-product-does-not-exist"];

// Root-relative or same-site paths to public/ folders or root image files, raw or inside /_next/image?url=.
const RE = /(?:url=)(%2F(?:images|logo|icons)%2F[^&"'\s\\]+)|(?:["'(\s,]|^)(\/(?:images|logo|icons)\/[^"'\s)?#,\\]+|\/[A-Za-z0-9@%._-]+\.(?:webp|png|jpe?g|svg|avif|gif))(?=[\s"')?#,]|$)/g;

async function sitemapUrls(site) {
  try {
    const xml = await (await fetch(`${site}/sitemap.xml`)).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const nested = locs.filter((l) => l.endsWith(".xml"));
    if (nested.length) {
      const inner = await Promise.all(nested.slice(0, 3).map(async (l) => [...(await (await fetch(l)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])));
      return inner.flat().slice(0, SITEMAP_N);
    }
    return locs.slice(0, SITEMAP_N);
  } catch {
    return [];
  }
}

let found = 0;
for (const site of sites) {
  const urls = [...new Set([...FIXED.map((p) => site + p), ...(await sitemapUrls(site)).map((u) => u.replace(/^https?:\/\/[^/]+/, site))])];
  const hits = new Map();
  for (const url of urls) {
    const html = await fetch(url, { redirect: "follow" }).then((r) => r.text()).catch(() => "");
    for (const m of html.matchAll(RE)) {
      let p = m[1] ? decodeURIComponent(m[1]) : m[2];
      try { p = decodeURI(p); } catch {}
      if (keep.has(p) || p.startsWith("/_next/") || p.startsWith("/api/")) continue;
      if (!hits.has(p)) hits.set(p, new Set());
      hits.get(p).add(url.replace(site, "") || "/");
    }
  }
  console.log(`\n${site}: ${urls.length} pages, ${hits.size} public/ image path(s) still in use`);
  for (const [p, pages] of [...hits].sort()) console.log(`  ${p}  ← ${[...pages].slice(0, 3).join(", ")}${pages.size > 3 ? ` +${pages.size - 3}` : ""}`);
  found += hits.size;
}
process.exit(found ? 1 : 0);
