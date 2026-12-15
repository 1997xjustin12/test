import { NextResponse } from "next/server";
import { withRouteRateLimit } from "@/app/lib/rate-limit";
import { findExcludedProducts } from "@/app/lib/checkout/excluded-items";

/**
 * GET /api/cart/unavailable?ids=1,2,3 -> { unavailable: ["2"] }
 *
 * Which cart items belong to an excluded brand or collection, or are no longer
 * published (draft, archived, hidden), so the cart can
 * say so before the shopper reaches checkout. Items saved in a cart before
 * their brand was excluded are the reason: nothing else re-checks them.
 *
 * Advisory only. If the catalogue can't be read this answers 503 with an empty
 * list and the cart shows nothing; checkout refuses the order on its own.
 */
export const dynamic = "force-dynamic";

/** A cart this size is already unusual; it bounds a crafted request. */
const MAX_IDS = 100;

async function handler(request) {
  const ids = [
    ...new Set(
      (request.nextUrl.searchParams.get("ids") || "")
        .split(",")
        .map((id) => id.trim())
        .filter((id) => /^\d{1,20}$/.test(id)),
    ),
  ].slice(0, MAX_IDS);

  if (!ids.length) return NextResponse.json({ unavailable: [] });

  try {
    const excluded = await findExcludedProducts(ids);
    return NextResponse.json(
      { unavailable: excluded.map((p) => String(p.product_id)) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("cart/unavailable:", error?.message || error);
    return NextResponse.json({ unavailable: [], error: "unavailable" }, { status: 503 });
  }
}

export const GET = withRouteRateLimit(handler, "light");
