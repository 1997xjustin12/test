"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath, updateTag } from "next/cache";
import { getAdminUser, isDevBypass } from "@/app/lib/admin-auth";
import { redis } from "@/app/lib/redis";
import { filter_types } from "@/app/lib/filter-helper";
import { STORE_LABELS, validateCollectionSeo } from "@/app/lib/collection-seo-shared";
import {
  COLLECTIONS_TAG,
  COLLECTION_SEO_KEY,
  CURRENT_STORE,
  getCollections,
  readCollectionSeo,
} from "@/app/lib/collections";

/**
 * Saves or clears one collection's page and SEO config (Redis hash
 * `collection_seo`, field = collection id). One field per collection, so a
 * save never touches another collection's config.
 *
 * Server Actions are reachable by a direct POST, so the admin check is here,
 * not only in the layout. Returns { ok, ... } and never throws to the client.
 *
 * The other two brands read the same key but keep their own caches, so a save
 * also asks them to refresh (refreshPeers). Without that they catch up within
 * an hour, and already-rendered pages within a day — long enough for a store
 * that just lost ownership of a collection to keep it indexed.
 */

/** Each store's public origin; the live domains, not localhost. */
const STORE_ORIGINS = {
  solana: "https://www.solanafireplaces.com",
  bbq: "https://bbqgrilloutlet.com",
  oko: "https://www.outdoorkitchenoutlet.com",
};

/**
 * The other stores to refresh: COLLECTION_PEER_ORIGINS (comma-separated) if
 * set, else the other two live stores — but only from production, so a save
 * on a local or preview build never touches the live sites.
 */
function peerOrigins() {
  const configured = (process.env.COLLECTION_PEER_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (configured.length) return configured.map((origin) => ({ label: origin.replace(/^https?:\/\//, ""), origin }));
  if (process.env.VERCEL_ENV !== "production") return [];
  return Object.entries(STORE_ORIGINS)
    .filter(([store]) => store !== CURRENT_STORE)
    .map(([store, origin]) => ({ label: STORE_LABELS[store], origin }));
}

/** Asks the other stores to drop their collection caches. Never throws. */
async function refreshPeers() {
  const secret = process.env.REVALIDATE_SECRET;
  const peers = peerOrigins();
  if (!peers.length || !secret) return [];
  const results = await Promise.allSettled(
    peers.map(({ origin }) =>
      fetch(`${origin}/api/revalidate-collections`, {
        method: "POST",
        headers: { "x-revalidate-secret": secret },
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      }),
    ),
  );
  return results.map((result, i) => {
    const ok = result.status === "fulfilled" && result.value.ok;
    if (!ok) {
      const why = result.status === "fulfilled" ? `answered ${result.value.status}` : result.reason?.message || "failed";
      console.warn(`[collections] couldn't refresh ${peers[i].origin}: ${why}`);
    }
    return { store: peers[i].label, ok };
  });
}

async function adminName() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  if (isDevBypass(headerStore.get("host"))) return "dev";
  return (await getAdminUser({ cookies: cookieStore })) || null;
}

function refresh() {
  updateTag(COLLECTIONS_TAG);
  // Every collection page, including old slugs that now redirect.
  revalidatePath("/collections/[collection_slug]", "page");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/collections");
}

async function findCollection(id) {
  const collections = await getCollections();
  return collections.find((c) => String(c.id) === String(id)) || null;
}

/**
 * @param id          collection id
 * @param input       the editor's values
 * @param baseUpdated the saved record's updated_at when the editor opened;
 *                    a save over someone else's newer save is refused
 */
export async function saveCollectionSeo(id, input, baseUpdated = null) {
  const user = await adminName();
  if (!user) return { ok: false, error: "Your admin session has expired. Sign in again." };

  try {
    const collection = await findCollection(id);
    if (!collection) return { ok: false, error: "That collection no longer exists in the backend." };

    const current = await readCollectionSeo(collection.id);
    if ((current?.updated_at || null) !== (baseUpdated || null)) {
      return {
        ok: false,
        conflict: true,
        error: `${current?.updated_by || "Someone"} saved this collection while you were editing. Reload to see their changes.`,
      };
    }

    const { ok, value, errors } = validateCollectionSeo(input, {
      filterTypes: Object.keys(filter_types),
      ownSlug: collection.slug,
    });
    if (!ok) return { ok: false, errors, error: "Some fields need fixing." };

    // An old URL can only redirect to one collection.
    if (value.previous_slugs?.length) {
      const all = await getCollections();
      const taken = value.previous_slugs.find((s) =>
        all.some((c) => c.id !== collection.id && (c.slug === s || c.previous_slugs?.includes(s))),
      );
      if (taken) {
        return { ok: false, errors: { previous_slugs: `"${taken}" is another collection's URL.` }, error: "Some fields need fixing." };
      }
    }

    const updated_at = new Date().toISOString();
    if (!Object.keys(value).length) {
      await redis.hdel(COLLECTION_SEO_KEY, String(collection.id));
    } else {
      await redis.hset(COLLECTION_SEO_KEY, {
        [String(collection.id)]: JSON.stringify({ ...value, updated_at, updated_by: user }),
      });
    }
    refresh();
    const peers = await refreshPeers();
    return { ok: true, updated_at: Object.keys(value).length ? updated_at : null, peers };
  } catch (error) {
    console.error("[collections] save failed:", error?.message || error);
    return { ok: false, error: "Couldn't save. Nothing was changed — try again." };
  }
}

/** Removes a collection's saved config; its page goes back to the fallbacks. */
export async function resetCollectionSeo(id) {
  const user = await adminName();
  if (!user) return { ok: false, error: "Your admin session has expired. Sign in again." };
  try {
    await redis.hdel(COLLECTION_SEO_KEY, String(id));
    refresh();
    const peers = await refreshPeers();
    return { ok: true, updated_at: null, peers };
  } catch (error) {
    console.error("[collections] reset failed:", error?.message || error);
    return { ok: false, error: "Couldn't reset. Try again." };
  }
}
