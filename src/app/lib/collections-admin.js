import { getCatalogExclusions } from "@/app/lib/catalog-exclusions";
import {
  CURRENT_STORE,
  collectionPath,
  countProducts,
  getCollections,
  hasNoindex,
  pageAllowed,
  seoComplete,
} from "@/app/lib/collections";
import { STORE_LABELS, localiseCopy, seoChecks } from "@/app/lib/collection-seo-shared";

export { STORE_LABELS, seoChecks };

/**
 * Data for /admin/collections: every collection with what its page does on
 * this brand and how complete its SEO is. Read-only — the copy is edited in
 * the backend. See docs/reference/collection-pages.md §6.
 */

export const COLLECTION_STATUSES = {
  all: "Any status",
  indexed: "Indexed",
  noindex: "Live, noindex",
  nopage: "No page",
};

export const COLLECTION_OWNERS = {
  all: "Any owner",
  here: "Owned by this store",
  other: "Owned by another store",
  none: "No owner",
};

export const COLLECTION_SORTS = {
  name: "Name A–Z",
  products: "Most products",
  score: "Lowest SEO score",
  updated: "Recently updated",
};

/**
 * What /collections/<slug> does on this brand, and why.
 *   { status: "indexed" | "noindex" | "nopage", reason }
 */
function pageState(c, count, excluded) {
  if (!c.is_active) return { status: "nopage", reason: "Inactive in the backend" };
  if (!pageAllowed(c)) return { status: "nopage", reason: "Page turned off (page_enabled)" };
  if (excluded.includes(c.name)) return { status: "nopage", reason: "Excluded in Catalogue Exclusions" };
  if (!count) return { status: "nopage", reason: "No published products" };
  if (!c.index_store) return { status: "noindex", reason: "No owning store chosen" };
  if (c.index_store !== CURRENT_STORE) {
    return { status: "noindex", reason: `Indexed by ${STORE_LABELS[c.index_store] || c.index_store} instead` };
  }
  if (!seoComplete(c)) return { status: "noindex", reason: "Meta title or description missing" };
  if (hasNoindex(c.robots)) return { status: "noindex", reason: "Robots set to noindex" };
  return { status: "indexed", reason: "Owned by this store, SEO complete" };
}

export function parseCollectionParams(raw = {}, { perPage = 25 } = {}) {
  const pick = (value, allowed, fallback) => (typeof value === "string" && value in allowed ? value : fallback);
  const page = Math.max(1, Number.parseInt(raw.page, 10) || 1);
  return {
    q: typeof raw.q === "string" ? raw.q.trim().slice(0, 100) : "",
    status: pick(raw.status, COLLECTION_STATUSES, "all"),
    owner: pick(raw.owner, COLLECTION_OWNERS, "all"),
    sort: pick(raw.sort, COLLECTION_SORTS, "name"),
    page,
    perPage,
  };
}

export function collectionsHref(params = {}, overrides = {}) {
  const merged = { ...params, ...overrides };
  const search = new URLSearchParams();
  if (merged.q) search.set("q", merged.q);
  if (merged.status && merged.status !== "all") search.set("status", merged.status);
  if (merged.owner && merged.owner !== "all") search.set("owner", merged.owner);
  if (merged.sort && merged.sort !== "name") search.set("sort", merged.sort);
  if (merged.page > 1) search.set("page", String(merged.page));
  if (merged.c) search.set("c", String(merged.c));
  const qs = search.toString();
  return `/admin/collections${qs ? `?${qs}` : ""}`;
}

/** Every collection with its count, page state and SEO score on this brand. */
export async function getCollectionsOverview() {
  const [collections, { collections: excluded }] = await Promise.all([getCollections(), getCatalogExclusions()]);
  const counts = await countProducts(collections.map((c) => c.id));

  const tally = (field) => {
    const seen = new Map();
    for (const c of collections) {
      const value = localiseCopy(c[field]).toLowerCase();
      if (value) seen.set(value, (seen.get(value) || 0) + 1);
    }
    return (c) => (seen.get(localiseCopy(c[field]).toLowerCase()) || 0) > 1;
  };
  const dupTitle = tally("meta_title");
  const dupDescription = tally("meta_description");

  return collections.map((c) => {
    const count = counts.get(String(c.id)) || 0;
    return {
      collection: c,
      count,
      path: collectionPath(c.slug),
      ...pageState(c, count, excluded),
      seo: seoChecks(c, { duplicateTitle: dupTitle(c), duplicateDescription: dupDescription(c) }),
    };
  });
}

/** Filter, sort and paginate the overview for the URL's params. */
export function queryCollections(rows, params) {
  const words = params.q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = rows.filter(({ collection: c, status }) => {
    if (params.status !== "all" && status !== params.status) return false;
    if (params.owner === "here" && c.index_store !== CURRENT_STORE) return false;
    if (params.owner === "other" && (!c.index_store || c.index_store === CURRENT_STORE)) return false;
    if (params.owner === "none" && c.index_store) return false;
    if (words.length) {
      const hay = `${c.name} ${c.slug} ${c.focus_keyphrase || ""}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  const byName = (a, b) => a.collection.name.localeCompare(b.collection.name);
  const sorters = {
    name: byName,
    products: (a, b) => b.count - a.count || byName(a, b),
    score: (a, b) => a.seo.score - b.seo.score || b.count - a.count,
    updated: (a, b) => String(b.collection.updated_at || "").localeCompare(String(a.collection.updated_at || "")),
  };
  matches.sort(sorters[params.sort]);

  const pages = Math.max(1, Math.ceil(matches.length / params.perPage));
  const page = Math.min(params.page, pages);
  const summary = { indexed: 0, noindex: 0, nopage: 0 };
  for (const row of rows) summary[row.status] += 1;

  return {
    items: matches.slice((page - 1) * params.perPage, page * params.perPage),
    total: matches.length,
    libraryTotal: rows.length,
    page,
    pages,
    summary,
  };
}
