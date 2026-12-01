/**
 * The Get page's configuration, one record per brand.
 *
 * Stored under contentKey("get_page") — solana_get_page, bbq_get_page,
 * oko_get_page — so each brand edits its own page, and test runs with
 * CONTENT_TEST_NAMESPACE set never touch the live record (see lib/store.js).
 *
 * The record:
 *   {
 *     enabled:  boolean           off answers 404; it starts off
 *     template: "call-landing"    which layout the page was built from
 *     seo:      { title, description, ogImage }
 *     settings: { phone }         {phone} in any text; empty = the store's number
 *     sections: [ … ]             see lib/get-page/sections.js
 *     updatedAt
 *   }
 *
 * With nothing stored, the page is the template's default sections, switched
 * off. The defaults have fixed ids (the section type), so the admin's links to
 * them work before anything has been saved.
 */
import { unstable_cache } from "next/cache";
import { redis } from "@/app/lib/redis";
import { contentKey } from "@/app/lib/store";
import { readOrDegrade } from "@/app/lib/upstream";
import { normalizeSection } from "@/app/lib/home-page/sections";
import { GET_SECTION_TYPES, GET_TEMPLATES, DEFAULT_TEMPLATE, templateSections } from "./sections";

export const GET_PAGE_KEY = contentKey("get_page");
export const GET_PAGE_TAG = "get-page";

export const SEO_LIMITS = { title: 70, description: 200, ogImage: 500 };

export const DEFAULT_SEO = {
  title: "{store} | Exclusive Pricing — Call {phone}",
  description: "Premium outdoor kitchen products at unbeatable prices. Call {phone} for today's exclusive discount, fast free shipping and expert help.",
  ogImage: "",
};

export const defaultGetPage = () => ({
  enabled: false,
  template: DEFAULT_TEMPLATE,
  seo: { ...DEFAULT_SEO },
  settings: { phone: "" },
  sections: templateSections(DEFAULT_TEMPLATE),
  updatedAt: null,
});

const str = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function normalizeSeo(raw) {
  const out = {};
  for (const [key, max] of Object.entries(SEO_LIMITS)) {
    // A key that is present and empty was emptied on purpose; absent takes the default.
    out[key] = raw && typeof raw[key] === "string" ? str(raw[key], max) : DEFAULT_SEO[key];
  }
  return out;
}

/** Cleans a stored or submitted record. Unknown or broken sections are dropped. */
export function normalizeGetPage(raw) {
  if (!raw || typeof raw !== "object") return defaultGetPage();
  const template = GET_TEMPLATES[raw.template] ? raw.template : DEFAULT_TEMPLATE;
  return {
    enabled: raw.enabled === true,
    template,
    seo: normalizeSeo(raw.seo),
    settings: { phone: str(raw.settings?.phone, 40) },
    sections: Array.isArray(raw.sections)
      ? raw.sections.map((s) => normalizeSection(s, GET_SECTION_TYPES)).filter(Boolean)
      : templateSections(template),
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  };
}

/** Straight from Redis. Throws on a Redis failure. */
async function readStored() {
  const stored = await redis.get(GET_PAGE_KEY);
  if (stored === null || stored === undefined) return defaultGetPage();
  return normalizeGetPage(typeof stored === "string" ? JSON.parse(stored) : stored);
}

/** Cached read; throws on a Redis failure so a failure is never cached. */
const readGetPage = unstable_cache(readStored, ["get-page", GET_PAGE_KEY], {
  revalidate: 86400,
  tags: [GET_PAGE_TAG],
});

/** This brand's Get page. With Redis unreachable: the last good copy, else the defaults (switched off). */
export const getGetPage = () => readOrDegrade("get-page", readGetPage, defaultGetPage());

/**
 * Saves a change. Any of enabled, template, seo, settings and sections may be
 * sent; what is left out keeps its stored value, so the settings form and the
 * section editors can each save their own part.
 */
export async function saveGetPage(patch) {
  // Fresh, not cached: merging into a stale copy would undo a save made a
  // moment ago from another screen. A failed read throws, so a Redis blip can't
  // overwrite the stored page with the defaults.
  const current = await readStored();
  const merged = normalizeGetPage({
    ...current,
    ...Object.fromEntries(
      ["enabled", "template", "seo", "settings", "sections"]
        .filter((key) => patch?.[key] !== undefined)
        .map((key) => [key, patch[key]]),
    ),
  });
  const record = { ...merged, updatedAt: new Date().toISOString() };
  await redis.set(GET_PAGE_KEY, JSON.stringify(record));
  return record;
}
