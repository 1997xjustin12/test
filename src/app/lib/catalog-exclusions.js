import { unstable_cache } from "next/cache";
import { keys, redis } from "@/app/lib/redis";
import snapshot from "@/app/data/catalog-exclusions.snapshot.json";

/**
 * Brands and collections suppressed across the whole catalogue.
 *
 * These were static arrays in helpers.js, so hiding a brand meant editing code
 * and shipping a deploy — and, because the value is inlined at build time, a
 * half-updated dev server could serve one list from the App Router and another
 * from Pages. They now live in Redis and are editable at
 * /admin/catalog-exclusions.
 *
 * DELIBERATELY GLOBAL, not store-scoped. Every other Redis key in this app goes
 * through storeKey() so brands cannot read each other's data; this one does the
 * opposite on purpose, because the exclusion list describes the shared
 * catalogue rather than a brand's presentation of it. One list, three
 * storefronts — which also means an edit here changes all three, and the admin
 * screen says so.
 *
 * WHY THE FALLBACK MATTERS. A brand is excluded because we can no longer
 * support it, so it must not be sold. If a Redis outage made the list read as
 * empty, every unsupported brand would be back on sale on all three sites at
 * once. So the list never fails open:
 *
 *   1. Redis, the live list the admin edits.
 *   2. If Redis fails, times out or has no record: everything excluded by
 *      EITHER this instance's last live read OR the bundled snapshot.
 *   3. On a cold instance with no live read yet: the bundled snapshot.
 *
 * The bundled snapshot (src/app/data/catalog-exclusions.snapshot.json) is
 * refreshed from Redis by scripts/snapshot-catalog-exclusions.mjs, which runs
 * as `prebuild`, so each deploy carries the list as it was at build time.
 * Taking the union in step 2 errs toward hiding: a brand re-included since the
 * last deploy stays hidden during an outage, and a brand excluded since then
 * stays hidden too. Hiding a supported brand for a few minutes is the cheap
 * mistake; selling an unsupported one is not. See
 * docs/reference/catalog-exclusions.md.
 */

/** Shared by all brands — no storeKey(). See the note above. */
export const CATALOG_EXCLUSIONS_KEY = "catalog_exclusions";

/** Cache tag, so a save busts every read immediately. */
export const CATALOG_EXCLUSIONS_TAG = "catalog-exclusions";

/**
 * The lists bundled with this build: the fallback, and the seed for a first
 * save. Frozen so no caller can edit the fallback in place.
 */
export const DEFAULT_EXCLUSIONS = Object.freeze({
  brands: Object.freeze([...(snapshot.brands ?? [])]),
  collections: Object.freeze([...(snapshot.collections ?? [])]),
});

/** When the bundled lists were last saved in the admin, and when bundled. */
export const SNAPSHOT_INFO = Object.freeze({
  updatedAt: snapshot.updatedAt ?? null,
  snapshotAt: snapshot.snapshotAt ?? null,
});

/** Trimmed, de-duplicated, empties dropped. Order is preserved for the UI. */
export function normalizeList(value) {
  if (!Array.isArray(value)) return null;
  return [...new Set(value.map((v) => String(v ?? "").trim()).filter(Boolean))];
}

/**
 * The live exclusion lists, straight from Redis.
 *
 * A stored array wins even when it is empty: that is the admin saying "exclude
 * nothing", and it must not be mistaken for "nothing saved yet", which is why
 * the check is Array.isArray rather than a truthiness test on length.
 *
 * A missing or unusable record THROWS instead of returning the defaults. A
 * missing key is a Redis problem (it is what production saw after the move to
 * the self-hosted server), so it takes the same fail-safe path as an outage.
 * A thrown read is not cached, so the key is picked up as soon as it is back.
 */
const readCatalogExclusions = unstable_cache(
  async () => {
    const stored = await redis.get(CATALOG_EXCLUSIONS_KEY);
    const brands = normalizeList(stored?.brands);
    const collections = normalizeList(stored?.collections);
    if (!brands || !collections) {
      throw new Error(`"${CATALOG_EXCLUSIONS_KEY}" is missing or malformed in Redis`);
    }
    return { brands, collections };
  },
  // No STORE_ID in the cache key, unlike store-settings: one list serves every
  // brand, so one cache entry should too.
  ["catalog-exclusions"],
  { revalidate: 86400, tags: [CATALOG_EXCLUSIONS_TAG] },
);

/** Everything either set of lists excludes. */
export const unionExclusions = (a, b) => ({
  brands: [...new Set([...(a?.brands ?? []), ...(b?.brands ?? [])])],
  collections: [...new Set([...(a?.collections ?? []), ...(b?.collections ?? [])])],
});

/** This instance's last successful read from Redis. */
let lastLive = null;
let lastLoggedAt = 0;

/**
 * The exclusion lists, never failing open. See the note at the top.
 *
 * The catch is outside unstable_cache on purpose: catching inside it would
 * cache the fallback for 24 hours after one blip. It has its own fallback
 * rather than readOrDegrade, because the answer here is not "last good OR the
 * fallback" but both at once.
 *
 * `source` says which path answered ("redis" or "fallback"), for the admin
 * screen and for logs.
 */
export async function getCatalogExclusions() {
  try {
    const live = await readCatalogExclusions();
    lastLive = live;
    return { ...live, source: "redis" };
  } catch (error) {
    const now = Date.now();
    if (now - lastLoggedAt > 60_000) {
      lastLoggedAt = now;
      console.error(
        `[catalog-exclusions] Redis read failed, serving ${lastLive ? "last live read + bundled snapshot" : "bundled snapshot"}:`,
        error?.message || error,
      );
    }
    return { ...unionExclusions(lastLive, DEFAULT_EXCLUSIONS), source: "fallback" };
  }
}

/** Test seam: forget this instance's last live read. */
export function forgetLastLiveExclusions() {
  lastLive = null;
  lastLoggedAt = 0;
}

/** Writes both lists. Callers are responsible for busting the cache tag. */
export async function saveCatalogExclusions({ brands, collections } = {}) {
  const record = {
    brands: normalizeList(brands) ?? [],
    collections: normalizeList(collections) ?? [],
    updatedAt: new Date().toISOString(),
  };
  await redis.set(CATALOG_EXCLUSIONS_KEY, record);
  return record;
}

/**
 * Every menu url that belongs to an excluded brand — its own page, and
 * everything beneath it.
 *
 * Excluding a brand removed its links but left its pages reachable: /sole-gourmet
 * and its six sub-collections each answered 200 with a heading, no products and
 * no noindex, and the sub-collections were still in sitemap.xml. Found on 13
 * October 2026 on all three storefronts, so not a deployment quirk — the
 * navigation was filtered and the router was not.
 *
 * Matching happens at the brand node and the subtree is taken whole, rather
 * than testing each descendant. That is the only way it can work: the children
 * are named "Sole Gourmet Grills", "Sole Gourmet Storage" and so on, and the
 * exclusion list holds "Sole Gourmet". A name test on each node matches the
 * parent and misses every child — which is exactly what the sitemap walk did.
 *
 * Still an exact match on the brand itself, for the reason it always was: a
 * looser one would take "American Fyre Designs" down with "American Fire Glass".
 */
export function excludedMenuUrls(menu = [], excludedBrands = []) {
  const urls = new Set();
  if (!Array.isArray(menu) || excludedBrands.length === 0) return urls;

  const takeSubtree = (items = []) => {
    for (const item of items) {
      const url = typeof item?.url === "string" ? item.url.trim() : "";
      if (url) urls.add(url);
      takeSubtree(item?.children);
    }
  };

  const walk = (items = []) => {
    for (const item of items) {
      if (isExcludedBrand(item, excludedBrands)) {
        takeSubtree([item]);
        continue;
      }
      walk(item?.children);
    }
  };

  walk(menu);
  return urls;
}

/** Whether a menu node is one of the excluded brands. */
export const isExcludedBrand = (item, excludedBrands = []) =>
  excludedBrands.includes(item?.origin_name) || excludedBrands.includes(item?.name);

/**
 * Whether a product belongs to an excluded brand.
 *
 * Separate from hiding a menu entry, which deliberately leaves products on sale
 * — see the note in /[slug]. An exclusion says the brand is out of the
 * catalogue, so its products go with it.
 */
export const isExcludedProductBrand = (brand, excludedBrands = []) =>
  Boolean(brand) && excludedBrands.includes(String(brand).trim());

/**
 * The menu, for working out which search terms belong to an excluded brand.
 *
 * Its own cached read rather than the one in /[slug], so the two API routes
 * that need it do not have to import a page. Same "nav-menu" tag, so a menu
 * edit busts both.
 */
const readMenuForExclusions = unstable_cache(
  async () => {
    const stored = await redis.get(keys.dev_shopify_menu.value);
    const menu = typeof stored === "string" ? JSON.parse(stored) : stored;
    return Array.isArray(menu) ? menu : [];
  },
  ["exclusions-menu"],
  { revalidate: 86400, tags: ["nav-menu"] },
);

const normalizeTerm = (value) =>
  String(value ?? "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * A test for whether a search term belongs to an excluded brand.
 *
 * The popular-searches list is free text people typed, so the exact-name rule
 * used everywhere else does not reach it: excluding "Bull Outdoor Products"
 * has to catch "bull storage", "bull open box" and plain "bull", none of which
 * contain the brand's name.
 *
 * Two rules, and the second is the one that needs care:
 *
 *   the brand's full name, anywhere in the term
 *   the brand's first word, at the start of the term — but only when nothing
 *   we still sell begins with that word
 *
 * That condition is what makes the prefix rule safe, and it is derived from the
 * menu rather than assumed. Measured on 13 October 2026: "bull", "sole" and
 * "cedar" begin no menu entry outside their own excluded subtree, so they are
 * usable; "american" begins nine — American Outdoor Grill, American Fyre
 * Designs and their collections — so excluding "American Fire Glass" falls back
 * to full-name matching and leaves searches for the others alone. A hardcoded
 * list of prefixes would have got that wrong, and would get it wrong again the
 * first time two brands share a first word.
 *
 * Names inside an excluded brand's own subtree are not counted as collisions —
 * "Bull Grills" must not be what stops "bull" being usable.
 */
export function buildExcludedTermTest(menu = [], excludedBrands = []) {
  if (!Array.isArray(menu) || excludedBrands.length === 0) return () => false;

  const names = new Set();
  for (const brand of excludedBrands) {
    const name = normalizeTerm(brand);
    if (name) names.add(name);
  }

  // Menu names split by whether they sit inside an excluded brand's subtree.
  const stillSold = new Set();
  const withdrawn = new Set();
  const collect = (items = [], within = false) => {
    for (const item of items) {
      const inside = within || isExcludedBrand(item, excludedBrands);
      const name = normalizeTerm(item?.name);
      if (name) (inside ? withdrawn : stillSold).add(name);
      if (inside) {
        const origin = normalizeTerm(item?.origin_name);
        if (origin) names.add(origin);
      }
      collect(item?.children, inside);
    }
  };
  collect(menu);

  const prefixes = new Set();
  for (const brand of excludedBrands) {
    const first = normalizeTerm(brand).split(" ")[0];
    // Two characters is not a brand, it is a coincidence waiting to happen.
    if (!first || first.length < 3) continue;

    // Nothing we still sell may begin with it.
    const collides = [...stillSold].some(
      (name) => name === first || name.startsWith(`${first} `),
    );
    if (collides) continue;

    // And the catalogue must show the word standing for the brand on its own:
    // at least one collection inside the brand's subtree has to begin with it.
    // Without this the rule reads a brand's first word as its property whether
    // or not the shop ever uses it that way — "Cedar Creek Fireplaces" has no
    // collections at all, so "cedar" would have swallowed "cedar plank", an
    // ordinary grilling search with nothing to do with the brand.
    const standsAlone = [...withdrawn].some((name) => name.startsWith(`${first} `));
    if (standsAlone) prefixes.add(first);
  }

  return (term) => {
    const value = normalizeTerm(term);
    if (!value) return false;
    for (const name of names) if (name && value.includes(name)) return true;
    for (const prefix of prefixes) {
      if (value === prefix || value.startsWith(`${prefix} `)) return true;
    }
    return false;
  };
}

/**
 * The same test, reading the menu and the exclusion list for you.
 *
 * Degrades to "nothing is excluded" rather than throwing: a search box that
 * shows one brand too many is a smaller failure than one that shows nothing.
 */
export async function getExcludedTermTest() {
  try {
    const [menu, { brands }] = await Promise.all([
      readMenuForExclusions(),
      getCatalogExclusions(),
    ]);
    return buildExcludedTermTest(menu, brands);
  } catch (error) {
    console.error("catalog-exclusions: term test unavailable:", error?.message || error);
    return () => false;
  }
}
