import { unstable_cache } from "next/cache";

import { BASE_URL, ISBBQ, ISOKO } from "@/app/lib/helpers";
import { STORE_NAME } from "@/app/lib/store_constants";
import { getCatalogExclusions } from "@/app/lib/catalog-exclusions";
import { fetchCollectionsCount } from "@/app/lib/fn_server";
import { readOrLastKnownGood } from "@/app/lib/upstream";
import { redis } from "@/app/lib/redis";
import {
  SEO_FIELD_NAMES,
  collectionContent,
  collectionSnippet,
  localiseCopy,
} from "@/app/lib/collection-seo-shared";

export { collectionContent, localiseCopy };

/**
 * Collection landing pages: /collections/<slug>.
 * Plan and rules: docs/reference/collection-pages.md.
 *
 * The backend's collection list is the source of collections. Their page and
 * SEO config is edited in /admin/collections and stored in Redis (one shared
 * hash, `collection_seo`, field = collection id), because the backend's
 * collection API is read-only. A value the backend sends for the same field —
 * flat on the collection or under `seo` — is used when Redis has none, so the
 * config can move to the backend later without a frontend change.
 *
 * Collections are shared by all three brands (the list is identical for every
 * X-Store-Domain), so each names a single owning brand, `index_store`. Only
 * that brand lets search engines index the page; on the other two it still
 * renders for shoppers but is always noindex and never in the sitemap.
 * Otherwise one collection would be three pages with the same products on
 * three domains, each claiming to be the original.
 */

export const COLLECTIONS_TAG = "collections";
export const COLLECTIONS_PATH = "/collections";

/** Shared by all three brands on purpose: one owner per collection. */
export const COLLECTION_SEO_KEY = "collection_seo";

/** This deployment's brand, as `index_store` names it. */
export const CURRENT_STORE = ISOKO ? "oko" : ISBBQ ? "bbq" : "solana";

const backendConfigured = () =>
  Boolean(process.env.NEXT_SOLANA_BACKEND_URL && process.env.NEXT_SOLANA_COLLECTIONS_KEY);

let warnedUnconfigured = false;

/** One collection, trimmed to what a page, its metadata and the sitemap read. */
function slimCollection(raw) {
  const seo = raw?.seo && typeof raw.seo === "object" ? raw.seo : {};
  const out = {
    id: raw.id,
    name: String(raw.name ?? "").trim(),
    slug: String(raw.slug ?? "").trim(),
    image: raw.image || null,
    description: typeof raw.description === "string" ? raw.description.trim() : "",
    is_active: raw.is_active !== false,
    updated_at: raw.updated_at || null,
  };
  for (const field of SEO_FIELD_NAMES) {
    const value = seo[field] ?? raw[field];
    if (value !== undefined && value !== null && value !== "") out[field] = value;
  }
  return out;
}

/**
 * Throws on a backend failure, so the cache never stores one and the caller
 * can fall back to the last good list.
 */
async function fetchCollectionList() {
  if (!backendConfigured()) {
    if (!warnedUnconfigured) {
      console.warn("collections: NEXT_SOLANA_BACKEND_URL or NEXT_SOLANA_COLLECTIONS_KEY is unset — no collection pages");
      warnedUnconfigured = true;
    }
    return [];
  }
  const res = await fetch(`${process.env.NEXT_SOLANA_BACKEND_URL}/api/collections/collection-list`, {
    headers: {
      "Content-Type": "application/json",
      "X-Store-Domain": process.env.NEXT_PUBLIC_STORE_DOMAIN,
      Authorization: `Api-Key ${process.env.NEXT_SOLANA_COLLECTIONS_KEY}`,
    },
    // The slimmed list is cached below; the raw ~460 KB response is not.
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`collection-list answered ${res.status}`);
  const data = await res.json();
  const list = Array.isArray(data) ? data : data?.results;
  if (!Array.isArray(list)) throw new Error("collection-list: unexpected response shape");
  return list.filter((c) => c && c.id != null && c.slug).map(slimCollection);
}

const getCachedCollections = unstable_cache(fetchCollectionList, ["collections-list-v1"], {
  revalidate: 3600,
  tags: [COLLECTIONS_TAG],
});

const parseRecord = (value) => {
  if (!value) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

/** Every saved config, { "<collection id>": { ...fields, updated_at, updated_by } }. */
const getCachedSeo = unstable_cache(
  async () => {
    const stored = (await redis.hgetall(COLLECTION_SEO_KEY)) || {};
    const out = {};
    for (const [id, value] of Object.entries(stored)) {
      const record = parseRecord(value);
      if (record) out[id] = record;
    }
    return out;
  },
  ["collection-seo-v1"],
  { revalidate: 3600, tags: [COLLECTIONS_TAG] },
);

/**
 * The saved configs. The last good copy if Redis fails; throws when there is
 * none. Not an empty fallback: rendering without the config would publish an
 * owned, indexed page as noindex — and ISR would cache that for a day — where
 * a throw keeps serving the page already rendered.
 */
export async function getCollectionSeoMap() {
  return (await readOrLastKnownGood("collection-seo", getCachedSeo)) || {};
}

/** Saved config for one collection, read fresh (for the admin editor). */
export async function readCollectionSeo(id) {
  return parseRecord(await redis.hget(COLLECTION_SEO_KEY, String(id)));
}

/**
 * Every collection with its config applied. Redis values win over the
 * backend's for the same field; the rest of the record is the backend's.
 */
export async function getCollections() {
  const [list, seo] = await Promise.all([
    readOrLastKnownGood("collections", getCachedCollections),
    getCollectionSeoMap(),
  ]);
  if (!Array.isArray(list)) return [];
  return list.map((c) => {
    const saved = seo[String(c.id)];
    if (!saved) return c;
    const merged = { ...c, seo_updated_at: saved.updated_at || null, seo_updated_by: saved.updated_by || null };
    for (const field of SEO_FIELD_NAMES) {
      if (saved[field] !== undefined) merged[field] = saved[field];
    }
    return merged;
  });
}

export const hasNoindex = (robots) => typeof robots === "string" && /noindex/i.test(robots);
const hasNofollow = (robots) => typeof robots === "string" && /nofollow/i.test(robots);

/** Has the copy a page needs before search engines see it. */
export const seoComplete = (c) => Boolean(c.meta_title && c.meta_description);

/** Whether this brand lets search engines index the collection's page. */
export const isIndexableHere = (c) =>
  c.index_store === CURRENT_STORE && seoComplete(c) && !hasNoindex(c.robots);

/** May have a page at all (before product counts and exclusions). */
export const pageAllowed = (c) => c.is_active && c.page_enabled !== false;

/** Product counts for collection ids, published products only. */
export async function countProducts(ids) {
  if (!ids.length) return new Map();
  const res = await fetchCollectionsCount(ids);
  if (!res) throw new Error("collection product counts unavailable");
  const buckets = res?.aggregations?.counts_per_collection?.buckets || [];
  return new Map(buckets.map((b) => [String(b.key), b.doc_count]));
}

/**
 * What /collections/<slug> should do.
 *
 *   { status: "notFound" }
 *   { status: "redirect", slug }            an old slug (previous_slugs)
 *   { status: "ok", collection, count, indexable }
 *
 * 404 for an unknown, inactive, disabled or excluded collection, and for one
 * with no published products: an empty grid under a heading reads as a broken
 * store and stays indexable.
 */
export async function getCollectionPage(slug) {
  const wanted = String(slug ?? "").trim().toLowerCase();
  if (!wanted) return { status: "notFound" };

  const collections = await getCollections();
  const collection = collections.find((c) => c.slug === wanted);

  if (!collection) {
    const renamed = collections.find(
      (c) => Array.isArray(c.previous_slugs) && c.previous_slugs.includes(wanted),
    );
    return renamed ? { status: "redirect", slug: renamed.slug } : { status: "notFound" };
  }
  if (!pageAllowed(collection)) return { status: "notFound" };

  const { collections: excluded } = await getCatalogExclusions();
  if (excluded.includes(collection.name)) return { status: "notFound" };

  const count = (await countProducts([collection.id])).get(String(collection.id)) || 0;
  if (!count) return { status: "notFound" };

  return { status: "ok", collection, count, indexable: isIndexableHere(collection) };
}

/**
 * The collections this brand indexes: owned here, copy written, not noindex,
 * not excluded, with published products. For the sitemap and prebuilding.
 */
export async function getIndexableCollections() {
  const collections = await getCollections();
  const { collections: excluded } = await getCatalogExclusions();
  const candidates = collections.filter(
    (c) => pageAllowed(c) && isIndexableHere(c) && !excluded.includes(c.name),
  );
  if (!candidates.length) return [];
  const counts = await countProducts(candidates.map((c) => c.id));
  return candidates.filter((c) => counts.get(String(c.id)) > 0);
}

export const collectionPath = (slug) => `${COLLECTIONS_PATH}/${slug}`;

/** The searchkit filter for a collection's grid. See lib/searchkit-search.js. */
export const collectionFilterString = (c) =>
  `collection:${c.id}:${c.filter_type || "default"}:${collectionPath(c.slug).slice(1)}`;

const absolute = (url) => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

const paragraphs = (text) =>
  String(text || "")
    .split(/\n\s*\n|\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

export { paragraphs as textParagraphs };

/** generateMetadata for a collection page. */
export function collectionMetadata({ collection: c, indexable }) {
  const path = collectionPath(c.slug);
  const { heading } = collectionContent(c);
  const { title, description } = collectionSnippet(c, STORE_NAME);

  // A custom canonical is the owner's call; elsewhere the page is noindex and
  // points at itself.
  const canonical = (indexable && absolute(c.canonical)) || `${BASE_URL}${path}`;

  const keywords = [
    ...(c.focus_keyphrase ? [c.focus_keyphrase] : []),
    ...(Array.isArray(c.keywords)
      ? c.keywords
      : typeof c.keywords === "string"
        ? c.keywords.split(",")
        : []),
  ]
    .map((k) => String(k).trim())
    .filter(Boolean);

  const ogTitle = localiseCopy(c.og_title) || title;
  const ogDescription = localiseCopy(c.og_description) || description;
  const ogImage = absolute(c.og_image) || absolute(c.banner_image) || absolute(c.image);
  const ogAlt = localiseCopy(c.og_image_alt) || heading;

  return {
    title,
    description,
    ...(keywords.length && { keywords: [...new Set(keywords)] }),
    alternates: { canonical },
    robots: indexable
      ? {
          index: true,
          follow: !hasNofollow(c.robots),
          googleBot: { index: true, follow: !hasNofollow(c.robots), "max-image-preview": "large", "max-snippet": -1 },
        }
      : { index: false, follow: !hasNofollow(c.robots) },
    openGraph: {
      type: "website",
      url: canonical,
      title: ogTitle,
      description: ogDescription,
      siteName: STORE_NAME,
      locale: "en_US",
      ...(ogImage && { images: [{ url: ogImage, alt: ogAlt }] }),
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title: localiseCopy(c.twitter_title) || ogTitle,
      description: localiseCopy(c.twitter_description) || ogDescription,
      ...(ogImage && { images: [{ url: ogImage, alt: ogAlt }] }),
    },
  };
}
