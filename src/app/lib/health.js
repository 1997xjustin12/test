import { redis } from "@/app/lib/redis";
import { ES_INDEX } from "@/app/lib/helpers";
import { STORE_ID } from "@/app/lib/store";

/**
 * What /api/health reports, modelled on onsitestorage.com/api/health:
 *
 *   /api/health          {status, time, uptimeSeconds, commit}       no I/O
 *   /api/health?checks   ...plus {checks: {redis, elasticsearch, backend}}
 *
 * The plain form touches nothing, so an uptime monitor can poll it as often as
 * it likes; it answers "is this deployment serving". The ?checks form asks the
 * three services every page depends on and times each one.
 *
 * Anyone may ask for ?checks, as on the reference. Two things keep that cheap
 * and quiet. Public results are reused for CHECKS_TTL_MS, so a flood of
 * requests costs the services one round of checks every few seconds, not one
 * each. And a public result is only {ok, ms}: the error text can carry host
 * names and upstream messages, so only an admin (the admin Health screen) sees
 * it, along with each check's detail. Rate limiting the endpoint isn't an
 * option, because the limiter lives in Redis, the thing being checked.
 */

const CHECK_TIMEOUT_MS = 5000;
const CHECKS_TTL_MS = 15000;

/** Backend blogs are filtered by the brand's bare domain (see lib/blogs.js). */
const BLOG_STORE_DOMAINS = {
  solana: "solanafireplaces.com",
  bbq: "bbqgrilloutlet.com",
  oko: "outdoorkitchenoutlet.com",
};

const errorText = (error) =>
  error?.name === "TimeoutError" || error?.name === "AbortError"
    ? `timed out after ${CHECK_TIMEOUT_MS} ms`
    : String(error?.message || error || "failed");

/** Runs one check, timing it. A throw or a falsy `ok` is a failure. */
async function timed(run) {
  const started = performance.now();
  try {
    const detail = (await run()) ?? {};
    return { ok: true, ms: Math.round(performance.now() - started), detail };
  } catch (error) {
    return { ok: false, ms: Math.round(performance.now() - started), error: errorText(error) };
  }
}

async function fetchJson(url, init) {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

const CHECKS = {
  // PING through the app's own client, so this sees what pages see: the same
  // URL, token and 3 s read timeout.
  redis: async () => {
    if (!process.env.NEXT_UPSTASH_REDIS_REST_URL) throw new Error("NEXT_UPSTASH_REDIS_REST_URL is not set");
    const reply = await redis.ping();
    if (String(reply).toUpperCase() !== "PONG") throw new Error(`unexpected reply: ${reply}`);
    return { host: new URL(process.env.NEXT_UPSTASH_REDIS_REST_URL).host };
  },

  // A count on the catalogue index: proves the cluster answers, the key is
  // valid and the index exists, which a cluster-level ping would not.
  elasticsearch: async () => {
    if (!process.env.NEXT_ES_URL) throw new Error("NEXT_ES_URL is not set");
    const data = await fetchJson(`${process.env.NEXT_ES_URL}/${ES_INDEX}/_count`, {
      headers: { Authorization: `apiKey ${process.env.NEXT_ES_API_KEY}`, Accept: "application/json" },
    });
    if (typeof data?.count !== "number") throw new Error("no document count in the response");
    return { index: ES_INDEX, documents: data.count };
  },

  // The backend has no health endpoint (/api/health is a 404, 8 Dec 2026), so
  // this asks for one blog post: a cheap, authenticated read that goes
  // through to its database.
  backend: async () => {
    const base = process.env.NEXT_SOLANA_BACKEND_URL;
    if (!base) throw new Error("NEXT_SOLANA_BACKEND_URL is not set");
    const store = BLOG_STORE_DOMAINS[STORE_ID] ?? STORE_ID;
    await fetchJson(`${base}/api/blogs/?store=${encodeURIComponent(store)}&page_size=1`, {
      headers: {
        Authorization: `Api-Key ${process.env.NEXT_SOLANA_COLLECTIONS_KEY ?? ""}`,
        Accept: "application/json",
      },
    });
    return { host: new URL(base).host };
  },
};

export const CHECK_NAMES = Object.keys(CHECKS);

/** Every check, run in parallel: { name: {ok, ms, error?, detail?} }. */
export async function runHealthChecks() {
  const results = await Promise.all(CHECK_NAMES.map((name) => timed(CHECKS[name])));
  return Object.fromEntries(CHECK_NAMES.map((name, i) => [name, results[i]]));
}

let shared = null; // { at, promise } — the last public round, reused for CHECKS_TTL_MS

/** Public form: {ok, ms} only, reused across requests for a few seconds. */
export function publicHealthChecks() {
  if (!shared || Date.now() - shared.at > CHECKS_TTL_MS) {
    const promise = runHealthChecks().then((checks) =>
      Object.fromEntries(Object.entries(checks).map(([name, { ok, ms }]) => [name, { ok, ms }])),
    );
    shared = { at: Date.now(), promise };
  }
  return shared.promise;
}

/** The fields every response carries. */
export function healthSummary() {
  return {
    status: "ok",
    time: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    commit: (process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7) || "local",
    store: STORE_ID,
  };
}
