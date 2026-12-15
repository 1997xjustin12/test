/**
 * Turns a product handle into a search for products like it, for the
 * "no longer available" page.
 *
 *   napoleon-prestige-500-built-in-propane-gas-grill-...-bipro500rbpss-3
 *     -> "napoleon prestige 500 built in propane"
 *
 * The handle is all the page has: not-found.jsx gets no props, and the product
 * it named is unpublished or gone. Handles open with the brand and the model
 * name and end in model codes and variant numbers, so the first few plain
 * words describe the product and the rest only narrow the search to the one
 * that is missing. Model codes (letters and digits mixed) are dropped for the
 * same reason. Search returns only published, non-excluded products, so
 * whatever it finds can be bought.
 */
const MAX_WORDS = 6;

export function similarSearchQuery(handle) {
  let decoded = "";
  try {
    decoded = decodeURIComponent(String(handle ?? ""));
  } catch {
    decoded = String(handle ?? "");
  }
  return decoded
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !(/\d/.test(word) && /[a-z]/.test(word)))
    .slice(0, MAX_WORDS)
    .join(" ");
}

/** The search page URL for that query, or the plain search page. */
export function similarSearchHref(handle) {
  const query = similarSearchQuery(handle);
  return query ? `/search?query=${encodeURIComponent(query)}` : "/search";
}
