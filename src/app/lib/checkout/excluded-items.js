import { ES_INDEX } from "@/app/lib/helpers";
import { getCatalogExclusions } from "@/app/lib/catalog-exclusions";

/**
 * The checkout's backstop for catalogue exclusions.
 *
 * Exclusions are applied in the catalogue queries, so nothing a shopper browses
 * offers an excluded product. But checkout only receives product ids, and the
 * backend resolves those from its own records, which know nothing about the
 * exclusion list. So anything that reached the cart another way still sold:
 * a cart saved before the brand was excluded, "Buy again" on an old order, the
 * chat's add-to-cart, or a request posted by hand. All four were confirmed on
 * production on 8 December 2026 (docs/reference/catalog-exclusions.md).
 *
 * This looks the ordered ids up in the catalogue and reports any that belong
 * to an excluded brand or collection, or that aren't published (draft,
 * archived, or hidden from the store) — the same rule the product page and the
 * chat apply, added 15 Dec 2026. It throws when the catalogue can't be
 * read: an excluded brand is one we can't support, so the caller refuses the
 * order rather than letting it through unchecked.
 */

const LOOKUP_TIMEOUT_MS = 8000;

/** Product ids from an order body, as strings, de-duplicated. */
export const orderProductIds = (items) =>
  [...new Set(
    (Array.isArray(items) ? items : [])
      .map((item) => item?.product_id)
      .filter((id) => id !== undefined && id !== null && String(id).trim() !== "")
      .map((id) => String(id).trim()),
  )];

/**
 * Which of `ids` can't be sold: [{ product_id, title, brand, reason }], where
 * reason is "unpublished" or "excluded".
 *
 * An id the catalogue doesn't know is not reported. It can't be matched to a
 * brand, and the backend already refuses ids it can't resolve.
 */
export async function findExcludedProducts(ids) {
  if (!ids?.length) return [];

  const { brands, collections } = await getCatalogExclusions();
  // Unpublished applies whatever the exclusion lists hold, so there is always
  // a lookup now. product_id is unique in the index (checked 15 Dec 2026), so
  // one unpublished document means the product itself is unpublished.
  const unpublished = { bool: { must_not: [{ term: { published: true } }] } };
  const should = [unpublished];
  if (brands.length) should.push({ terms: { "brand.keyword": brands } });
  if (collections.length) should.push({ terms: { "collections.name.keyword": collections } });

  const response = await fetch(`${process.env.NEXT_ES_URL}/${ES_INDEX}/_search`, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: `apiKey ${process.env.NEXT_ES_API_KEY}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      size: ids.length,
      _source: ["product_id", "title", "brand", "published"],
      query: {
        bool: {
          filter: [{ terms: { product_id: ids } }],
          should,
          minimum_should_match: 1,
        },
      },
    }),
    signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`catalogue lookup failed: HTTP ${response.status}`);

  const data = await response.json();
  return (data?.hits?.hits ?? []).map(({ _source: p }) => ({
    product_id: p?.product_id,
    title: p?.title || `Product ${p?.product_id}`,
    brand: p?.brand ?? null,
    reason: p?.published === true ? "excluded" : "unpublished",
  }));
}

/**
 * The refusal, shaped like the checkout's other errors so the page lists it,
 * or null when the order may go ahead.
 *
 *   { status: 409, body: { success: false, code: "ITEMS_UNAVAILABLE", error, errors, unavailable } }
 *   { status: 503, body: { success: false, code: "ITEMS_UNVERIFIED", error } }
 */
export async function excludedItemsRefusal(items, log = console) {
  const ids = orderProductIds(items);
  let excluded;
  try {
    excluded = await findExcludedProducts(ids);
  } catch (error) {
    log.error?.("[checkout] couldn't check the order against catalogue exclusions:", error?.message || error);
    return {
      status: 503,
      body: {
        success: false,
        code: "ITEMS_UNVERIFIED",
        error: "We couldn't confirm your items are available right now. Please try again in a moment, or call us to complete your order.",
      },
    };
  }
  if (!excluded.length) return null;

  log.warn?.("[checkout] refused excluded items:", excluded.map((p) => `${p.product_id} (${p.reason === "unpublished" ? "unpublished" : p.brand})`).join(", "));
  return {
    status: 409,
    body: {
      success: false,
      code: "ITEMS_UNAVAILABLE",
      error: "Some items in your cart are no longer available. Please remove them to continue.",
      errors: excluded.map((p) => `${p.title} is no longer available. Please remove it from your cart.`),
      unavailable: excluded.map((p) => p.product_id),
    },
  };
}
