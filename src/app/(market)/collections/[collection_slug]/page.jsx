import "@/app/styles/product-pages.css";

// Same caching as the menu listings in [slug]/page.jsx, for the same reason:
// the grid's <InstantSearchNext> calls headers() on the server, which fails a
// page rendered at runtime unless the route is force-static. Nothing here
// reads the request; sort, filters and pagination are applied client-side.
export const revalidate = 86400;
export const dynamic = "force-static";
export const dynamicParams = true;

import { notFound, permanentRedirect } from "next/navigation";

import { ISBBQ, ISOKO } from "@/app/lib/helpers";
import {
  collectionContent,
  collectionFilterString,
  collectionMetadata,
  collectionPath,
  getCollectionPage,
  getIndexableCollections,
  textParagraphs,
} from "@/app/lib/collections";
import { getListingHits, toClientHits, toListingProducts } from "@/app/lib/listing-data";
import { buildBreadcrumbs, buildFaqPage, buildItemList, serializeJsonLd } from "@/app/lib/structured-data";
import { STORE_CONTACT } from "@/app/lib/store_constants";
import NewCollectionPlp from "@/app/components/new-design/page/CollectionPlp";
import BBQCollectionPlp from "@/app/components/bbq-design/page/CollectionPlp";
import OKOCollectionPlp from "@/app/components/oko-design/page/CollectionPlp";

/**
 * /collections/<slug>: one backend collection's products, with the PLP grid.
 * Rules (404s, the owning brand, noindex): lib/collections.js and
 * docs/reference/collection-pages.md.
 */

// Only the pages this brand indexes. Everything else renders on its first
// request. Never prebuild a page that may 404: a prebuilt 404 can't be
// re-rendered on demand here (see [slug]/page.jsx generateStaticParams), so a
// collection that later gains products would stay broken until a deploy.
export async function generateStaticParams() {
  try {
    const collections = await getIndexableCollections();
    return collections.map((c) => ({ collection_slug: c.slug }));
  } catch (error) {
    console.error("collections: generateStaticParams failed, prebuilding none:", error?.message || error);
    return [];
  }
}

export async function generateMetadata({ params }) {
  const { collection_slug } = await params;
  const page = await getCollectionPage(collection_slug);
  // A page that 404s or redirects advertises nothing.
  if (page.status !== "ok") return {};
  return collectionMetadata(page);
}

export default async function CollectionPage({ params }) {
  const { collection_slug } = await params;
  const page = await getCollectionPage(collection_slug);

  if (page.status === "redirect") permanentRedirect(collectionPath(page.slug));
  if (page.status !== "ok") notFound();
  // One address per collection: /collections/Broilmaster is the same page.
  if (decodeURIComponent(collection_slug) !== page.collection.slug) {
    permanentRedirect(collectionPath(page.collection.slug));
  }

  const { collection } = page;
  const content = collectionContent(collection);
  const filterString = collectionFilterString(collection);
  const filterType = collection.filter_type || "default";
  const path = collectionPath(collection.slug);

  const { hits } = await getListingHits(filterString);

  // Describes the first page of the grid to crawlers and agents; it must list
  // the products actually shown.
  const jsonLd = serializeJsonLd(
    buildBreadcrumbs([{ name: content.breadcrumb, url: path }]),
    buildItemList({ name: content.heading, url: path, products: toListingProducts(hits) }),
    // Only questions shown on the page; see the FAQ block in each template.
    buildFaqPage(content.faq),
  );

  const props = {
    content,
    lead: textParagraphs(content.lead),
    about: textParagraphs(content.about),
    filterType,
    initialFilterString: filterString,
    initialHits: toClientHits(hits),
    // Stands in for the menu entry the grid normally resolves.
    lockedDetails: {
      name: content.heading,
      url: path.slice(1),
      filter_type: filterType,
      contact_number: STORE_CONTACT,
    },
  };

  const Template = ISOKO ? OKOCollectionPlp : ISBBQ ? BBQCollectionPlp : NewCollectionPlp;
  const background = ISOKO || ISBBQ ? "bg-ash dark:bg-char" : "bg-white dark:bg-gray-950";

  return (
    <div className={`min-h-svh ${background}`}>
      {jsonLd && (
        // eslint-disable-next-line react/no-danger
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      )}
      <Template {...props} />
    </div>
  );
}
