import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAuthorizedAdminRequest } from "@/app/lib/admin-auth";
import { getGetPage, saveGetPage, GET_PAGE_TAG } from "@/app/lib/get-page/store";

/**
 * Admin API for the Get page (/admin/get-page). Admin only.
 *
 * GET  this brand's Get page record.
 * PUT  any of { enabled, template, seo, settings, sections }; what is left out
 *      keeps its stored value. Purges the page so the change shows at once.
 */
export const dynamic = "force-dynamic";

const fail = (error, status) => NextResponse.json({ status: "error", error }, { status });

async function guard(request) {
  if (await isAuthorizedAdminRequest(request)) return null;
  return fail("Unauthorized", 401);
}

export async function GET(request) {
  const denied = await guard(request);
  if (denied) return denied;
  return NextResponse.json({ status: "ok", getPage: await getGetPage() });
}

export async function PUT(request) {
  const denied = await guard(request);
  if (denied) return denied;

  let body;
  try {
    body = await request.json();
  } catch {
    return fail("Body must be JSON", 400);
  }
  if (body?.sections !== undefined && !Array.isArray(body.sections)) return fail("sections must be a list", 400);
  if (body?.seo !== undefined && (typeof body.seo !== "object" || body.seo === null)) return fail("seo must be an object", 400);

  let saved;
  try {
    saved = await saveGetPage(body);
  } catch (error) {
    console.error("get-page save failed:", error);
    return fail("Couldn't save: the settings store isn't answering. Nothing was changed.", 503);
  }

  // The admin saved it and expects to see it on the next load.
  revalidateTag(GET_PAGE_TAG, { expire: 0 });
  revalidatePath("/get");

  return NextResponse.json({ status: "ok", getPage: saved });
}
