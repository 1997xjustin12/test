import { fetchUniqueCategories } from "@/app/lib/fn_server";
import { ISBBQ, ISOKO } from "@/app/lib/helpers";
import NewProductNotFound from "@/app/components/new-design/sections/sp/ProductNotFound";
import BBQProductNotFound from "@/app/components/bbq-design/sections/sp/ProductNotFound";
import OKOProductNotFound from "@/app/components/oko-design/sections/sp/ProductNotFound";

/**
 * What a product page shows when it calls notFound(): the product doesn't
 * exist, isn't published, or belongs to an excluded brand. Replaces the
 * generic (market)/not-found.jsx for this route only.
 *
 * Most people who land here followed an old search result, ad or saved link
 * to one specific product, so the page offers a way on rather than a bare
 * "404": a search for products like it (from the URL, see
 * lib/product-not-found.js), the phone, and the categories. Next still adds
 * `noindex`, so these addresses drop out of search engines.
 *
 * A 404 page must never fail, so a failed category lookup only hides the
 * tiles.
 */
const MAX_CATEGORIES = 10;

export default async function ProductNotFound() {
  const categories = await fetchUniqueCategories()
    .then((list) => (Array.isArray(list) ? list.slice(0, MAX_CATEGORIES) : []))
    .catch(() => []);

  const Design = ISOKO ? OKOProductNotFound : ISBBQ ? BBQProductNotFound : NewProductNotFound;
  return <Design categories={categories} />;
}
