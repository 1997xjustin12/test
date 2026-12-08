import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAuthorizedAdminRequest } from "@/app/lib/admin-auth";
import { fetchBrands } from "@/app/lib/fn_server";
import {
  CATALOG_EXCLUSIONS_TAG,
  DEFAULT_EXCLUSIONS,
  SNAPSHOT_INFO,
  getCatalogExclusions,
  normalizeList,
  saveCatalogExclusions,
} from "@/app/lib/catalog-exclusions";

/**
 * GET  /api/catalog-exclusions  -> current lists, plus the brands to choose from
 * PUT  /api/catalog-exclusions  -> replace both lists
 *
 * Admin-only, like the rest of the admin API. The lists are global rather than
 * store-scoped, so a save from any brand's admin changes all three storefronts
 * — the screen says so, and so does lib/catalog-exclusions.js.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Tags that carry product data filtered by these lists. A change here alters
 * what every listing, search and feed is allowed to return, so leaving them
 * cached would mean an operator excludes a brand, sees it still on the
 * storefront, and reasonably concludes the setting is broken.
 */
const DEPENDENT_TAGS = [
  CATALOG_EXCLUSIONS_TAG,
  "layout-data",
  "categories",
  "home-products",
  "plp-initial-hits",
  "collections-count",
  "pdp",
  "ymal",
  "blogs",
  // Every grid's Elasticsearch responses (app/api/es/searchkit/route.js), keyed
  // by a hash of the request body. The trap: the body does not change when the
  // exclusion list does, so without this the same cached response keeps serving
  // results computed under the previous list. They were Redis keys
  // (searchkit:*) that had to be SCANned and deleted; now a tag.
  "searchkit",
];

const fail = (error, status) =>
  NextResponse.json({ status: "error", error }, { status });

async function guard(request) {
  if (await isAuthorizedAdminRequest(request)) return null;
  return fail("Unauthorized", 401);
}

const sameList = (a = [], b = []) => {
  const x = [...a].sort();
  const y = [...b].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

export async function GET(request) {
  const denied = await guard(request);
  if (denied) return denied;

  const current = await getCatalogExclusions();

  // The catalogue's own brand list, so the screen offers real values to pick
  // from rather than a free-text box. A typo in this list does not fail loudly
  // — it silently excludes nothing — so choosing from the catalogue is worth
  // the extra request.
  //
  // Note fetchBrands already applies the exclusions, so anything currently
  // excluded is absent from it. The two are merged below, otherwise an excluded
  // brand would vanish from the very screen used to un-exclude it.
  let available = [];
  try {
    available = (await fetchBrands()).map((b) => b.name).filter(Boolean);
  } catch (error) {
    console.error("catalog-exclusions: brand list unavailable:", error?.message);
  }

  const options = [...new Set([...available, ...current.brands])].sort((a, b) =>
    a.localeCompare(b),
  );

  return NextResponse.json({
    status: "ok",
    ...current,
    options,
    defaults: DEFAULT_EXCLUSIONS,
    // The bundled copy the storefront falls back on if Redis fails. It is
    // refreshed at build time, so after a save it lags until the next deploy;
    // the screen says so rather than letting anyone assume the fallback moved.
    snapshot: {
      ...SNAPSHOT_INFO,
      inSync:
        current.source === "redis" &&
        sameList(current.brands, DEFAULT_EXCLUSIONS.brands) &&
        sameList(current.collections, DEFAULT_EXCLUSIONS.collections),
    },
    // Global on purpose; the UI warns with it rather than hardcoding the claim.
    shared: true,
  });
}

export async function PUT(request) {
  const denied = await guard(request);
  if (denied) return denied;

  let body;
  try {
    body = await request.json();
  } catch {
    return fail("Body must be JSON.", 400);
  }

  // Absent means "leave this list alone"; an empty array means "exclude
  // nothing". Conflating the two would let a screen that only edits brands
  // silently wipe the collections list.
  const current = await getCatalogExclusions();
  const brands =
    body?.brands === undefined ? current.brands : normalizeList(body.brands);
  const collections =
    body?.collections === undefined
      ? current.collections
      : normalizeList(body.collections);

  if (brands === null || collections === null) {
    return fail("brands and collections must be arrays of strings.", 400);
  }

  try {
    const saved = await saveCatalogExclusions({ brands, collections });
    DEPENDENT_TAGS.forEach((tag) => revalidateTag(tag, { expire: 0 }));
    // The navigation is built in the market layout, so every prerendered page
    // carries a copy of it. Busting the data tags alone refreshes what the next
    // render reads, not the renders already on disk — un-excluding a brand left
    // its menu entry missing from every cached page until that page's own
    // revalidation came round. Same reason /api/header and /api/footer do this.
    revalidatePath("/", "layout");

    return NextResponse.json({
      status: "ok",
      ...saved,
      revalidated: DEPENDENT_TAGS,
      revalidatedPaths: ["/ (layout)"],
      // Honest about the limit of what a save can reach: Pages Router routes
      // read Redis per request and are fine, and the market layout's pages are
      // revalidated above — but each deployed instance keeps its own cache, so
      // a page already in flight can still be a moment behind.
      note: "Storefront pages are revalidated; one already in flight may be a moment behind.",
    });
  } catch (error) {
    console.error("catalog-exclusions: save failed:", error?.message || error);
    return fail("Couldn't save. The list is unchanged.", 502);
  }
}
