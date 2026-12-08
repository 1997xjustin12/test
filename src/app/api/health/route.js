import { NextResponse } from "next/server";
import { isAuthorizedAdminRequest } from "@/app/lib/admin-auth";
import { healthSummary, publicHealthChecks, runHealthChecks } from "@/app/lib/health";

/**
 * GET /api/health          -> {status, time, uptimeSeconds, commit, store}
 * GET /api/health?checks   -> ...plus checks: {redis, elasticsearch, backend}
 *
 * See lib/health.js. With ?checks, a failed check makes the status "degraded"
 * and the response a 503, so an uptime monitor pointed here alerts without
 * having to parse the body. An admin gets each check's error and detail, and
 * always a fresh round; everyone else gets {ok, ms} from a shared round.
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request) {
  const body = healthSummary();
  const url = request.nextUrl ?? new URL(request.url);

  if (!url.searchParams.has("checks")) {
    return NextResponse.json(body, { headers: NO_STORE });
  }

  const admin = await isAuthorizedAdminRequest(request);
  body.checks = admin ? await runHealthChecks() : await publicHealthChecks();

  const healthy = Object.values(body.checks).every((check) => check.ok);
  if (!healthy) body.status = "degraded";
  return NextResponse.json(body, { status: healthy ? 200 : 503, headers: NO_STORE });
}
