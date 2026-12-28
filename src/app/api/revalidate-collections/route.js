import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { COLLECTIONS_TAG } from "@/app/lib/collections";

// Refreshes /collections/<slug> pages after a collection or its config is
// saved. Called by the collection editor on the other two stores (they share
// the `collection_seo` Redis key but each has its own cache), and usable as a
// backend webhook.
//
//   GET  /api/revalidate-collections?secret=YOUR_REVALIDATE_SECRET
//   POST /api/revalidate-collections   with header x-revalidate-secret
//
// The header form keeps the secret out of access logs. Products on those
// pages are refreshed by /api/revalidate-plp instead.
// See docs/reference/collection-pages.md §7.
function authorised(request) {
  const configured = process.env.REVALIDATE_SECRET;
  if (!configured) return false;
  const given =
    request.headers.get("x-revalidate-secret") || request.nextUrl.searchParams.get("secret");
  return given === configured;
}

function refresh(request) {
  if (!authorised(request)) {
    return NextResponse.json({ message: "Invalid secret" }, { status: 401 });
  }

  revalidateTag(COLLECTIONS_TAG, { expire: 0 });
  revalidatePath("/collections/[collection_slug]", "page");
  revalidatePath("/sitemap.xml");

  return NextResponse.json({
    revalidated: true,
    timestamp: new Date().toISOString(),
    message: "Collection list and collection pages refreshed. Pages re-render on their next visit.",
  });
}

export const GET = refresh;
export const POST = refresh;
