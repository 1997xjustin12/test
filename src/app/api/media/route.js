import { NextResponse } from "next/server";
import { isAuthorizedAdminRequest } from "@/app/lib/admin-auth";
import { isMediaConfigured, parseMediaParams, queryMedia } from "@/app/lib/media";

/**
 * GET /api/media?q=&sort=&kind=&page=&per_page=
 *
 * One page of the media library, for the media picker (a client modal that
 * can't call the library directly). The Media admin page itself reads the
 * library on the server and doesn't use this. Uploads go through the
 * uploadMedia server action, not here.
 *
 * Admin-only: the list is the whole shared library of all three brands.
 */
export const dynamic = "force-dynamic";

export async function GET(request) {
  if (!(await isAuthorizedAdminRequest(request))) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }
  if (!isMediaConfigured()) {
    // Not an error for the caller to surface as one: the picker shows a setup
    // notice and the field keeps working with pasted URLs.
    return NextResponse.json(
      { code: "not_configured", error: "The media library isn't connected on this store yet." },
      { status: 503 },
    );
  }

  const params = Object.fromEntries(request.nextUrl.searchParams);
  const perPage = Math.min(60, Math.max(6, Number(params.per_page) || 24));
  try {
    const result = await queryMedia(parseMediaParams(params, { perPage }));
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[media] list failed:", error?.message || error);
    return NextResponse.json({ error: error?.message || "Couldn't load the media library." }, { status: 502 });
  }
}
