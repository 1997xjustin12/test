import { STORE_NAME, fillStoreSlots } from "@/app/lib/store_constants";

/**
 * Collection page config: the field list, validation, and the text rules the
 * page, its metadata and the admin's live preview all share. No server
 * imports, so the admin editor (a client component) uses exactly the rules
 * the pages do. See docs/reference/collection-pages.md §5.
 */

export const STORE_OPTIONS = [
  { value: "solana", label: "Solana Fireplaces" },
  { value: "bbq", label: "BBQ Grill Outlet" },
  { value: "oko", label: "Outdoor Kitchen Outlet" },
];
export const STORE_LABELS = Object.fromEntries(STORE_OPTIONS.map((o) => [o.value, o.label]));

export const ROBOTS_OPTIONS = [
  { value: "", label: "Default — index, follow (when owned here and the copy is complete)" },
  { value: "noindex,follow", label: "noindex, follow — keep out of search" },
  { value: "noindex,nofollow", label: "noindex, nofollow" },
  { value: "index,nofollow", label: "index, nofollow" },
];

/**
 * Every editable field. `type` drives the input and validation; `max` is the
 * hard limit, `ideal` the range the counter turns green for.
 */
export const COLLECTION_SEO_FIELDS = {
  // Page
  page_enabled: { type: "bool", label: "Page enabled", default: true },
  index_store: { type: "store", label: "Owning store" },
  heading: { type: "text", label: "H1 heading", max: 120 },
  breadcrumb_label: { type: "text", label: "Breadcrumb label", max: 60 },
  intro: { type: "textarea", label: "Intro (above the products)", max: 1200 },
  bottom_text: { type: "textarea", label: "Bottom text (below the products)", max: 8000 },
  banner_image: { type: "url", label: "Banner image" },
  banner_alt: { type: "text", label: "Banner alt text", max: 150 },
  filter_type: { type: "filter", label: "Filter set" },
  faq: { type: "faq", label: "FAQs", maxItems: 12 },
  // Search
  focus_keyphrase: { type: "text", label: "Focus keyphrase", max: 100 },
  keywords: { type: "list", label: "Related keyphrases / meta keywords", maxItems: 15, max: 60 },
  meta_title: { type: "text", label: "Meta title", max: 90, ideal: [30, 60] },
  meta_description: { type: "textarea", label: "Meta description", max: 300, ideal: [120, 160] },
  canonical: { type: "url", label: "Canonical URL" },
  robots: { type: "robots", label: "Robots" },
  // Social
  og_title: { type: "text", label: "Social title", max: 90, ideal: [30, 60] },
  og_description: { type: "textarea", label: "Social description", max: 300, ideal: [60, 200] },
  og_image: { type: "url", label: "Social image (1200×630)" },
  og_image_alt: { type: "text", label: "Social image alt text", max: 150 },
  twitter_title: { type: "text", label: "X / Twitter title", max: 90 },
  twitter_description: { type: "textarea", label: "X / Twitter description", max: 300 },
  // Redirects
  previous_slugs: { type: "slugs", label: "Previous URLs", maxItems: 20 },
};

export const SEO_FIELD_NAMES = Object.keys(COLLECTION_SEO_FIELDS);

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const clean = (value) => (typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "");
const toList = (value) =>
  (Array.isArray(value) ? value : typeof value === "string" ? value.split(/[\n,]/) : [])
    .map((v) => clean(String(v)))
    .filter(Boolean);

/** Accepts an absolute http(s) URL or a site path; anything else is refused. */
function cleanUrl(value) {
  const v = clean(value);
  if (!v) return "";
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  try {
    const url = new URL(v);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Validates an editor submission. Returns { ok, value, errors }: `value` holds
 * only fields that are set (empty = use the fallback), `errors` maps a field to
 * a message.
 */
export function validateCollectionSeo(input = {}, { filterTypes = [], ownSlug = "" } = {}) {
  const value = {};
  const errors = {};
  for (const [name, field] of Object.entries(COLLECTION_SEO_FIELDS)) {
    const raw = input[name];
    switch (field.type) {
      case "bool":
        if (raw === false || raw === "false") value[name] = false;
        break;
      case "store":
        if (raw) {
          if (STORE_LABELS[raw]) value[name] = raw;
          else errors[name] = "Pick one of the three stores.";
        }
        break;
      case "robots":
        if (raw) {
          if (ROBOTS_OPTIONS.some((o) => o.value === raw)) value[name] = raw;
          else errors[name] = "Pick a robots option.";
        }
        break;
      case "filter":
        if (raw && raw !== "default") {
          if (filterTypes.includes(raw)) value[name] = raw;
          else errors[name] = "Pick a filter set from the list.";
        }
        break;
      case "url": {
        const url = cleanUrl(raw);
        if (url === null) errors[name] = "Use a full https:// address or a path starting with /.";
        else if (url) value[name] = url;
        break;
      }
      case "list": {
        const items = [...new Set(toList(raw))];
        if (items.length > field.maxItems) errors[name] = `At most ${field.maxItems}.`;
        else if (items.some((i) => i.length > field.max)) errors[name] = `Each one at most ${field.max} characters.`;
        else if (items.length) value[name] = items;
        break;
      }
      case "slugs": {
        const items = [...new Set(toList(raw).map((s) => s.replace(/^\/?collections\//, "").replace(/^\/|\/$/g, "").toLowerCase()))];
        const bad = items.find((s) => !SLUG.test(s));
        if (bad) errors[name] = `"${bad}" isn't a valid URL slug (lowercase letters, numbers and dashes).`;
        else if (items.includes(ownSlug)) errors[name] = "That's this collection's current URL.";
        else if (items.length > field.maxItems) errors[name] = `At most ${field.maxItems}.`;
        else if (items.length) value[name] = items;
        break;
      }
      case "faq": {
        const items = (Array.isArray(raw) ? raw : [])
          .map((f) => ({ q: clean(f?.q), a: clean(f?.a) }))
          .filter((f) => f.q || f.a);
        if (items.some((f) => !f.q || !f.a)) errors[name] = "Every FAQ needs both a question and an answer.";
        else if (items.length > field.maxItems) errors[name] = `At most ${field.maxItems} FAQs.`;
        else if (items.some((f) => f.q.length > 300 || f.a.length > 2000)) errors[name] = "Keep questions under 300 and answers under 2,000 characters.";
        else if (items.length) value[name] = items;
        break;
      }
      default: {
        const text = clean(raw);
        if (text.length > field.max) errors[name] = `At most ${field.max} characters (now ${text.length}).`;
        else if (text) value[name] = text;
      }
    }
  }
  return { ok: Object.keys(errors).length === 0, value, errors };
}

/**
 * Every brand's own name. Backend descriptions were written for one store
 * ("At Outdoor Kitchen Outlet, we offer…") and are shared by all three, so on
 * another brand the copy would name the wrong store. Each is swapped for this
 * brand's name; {store} and {year} slots are filled too.
 */
const STORE_NAMES = STORE_OPTIONS.map((o) => o.label);

export function localiseCopy(text) {
  if (typeof text !== "string" || !text) return "";
  let out = text;
  if (STORE_NAME) {
    for (const name of STORE_NAMES) {
      if (name !== STORE_NAME) out = out.split(name).join(STORE_NAME);
    }
  }
  return fillStoreSlots(out).trim();
}

/** Cut text to at most `max` characters at a word boundary. */
export function clip(text, max) {
  if (!text || text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 0 ? space : cut.length).replace(/[,;:.\s]+$/, "")}…`;
}

const LEAD_MAX = 320;

/** H1, breadcrumb, intro, about copy, banner and FAQs, localised for this brand. */
export function collectionContent(c) {
  const heading = localiseCopy(c.heading) || c.name;
  const description = localiseCopy(c.description);
  const intro = localiseCopy(c.intro);
  // A long backend description would push the products below the fold, so it
  // is shown in full under the grid, with its opening above it.
  let lead = intro;
  let about = localiseCopy(c.bottom_text);
  // With an intro of its own, the backend description still has a place:
  // below the products, unless bottom text replaces it.
  if (lead && !about) about = description;
  if (!lead && description) {
    if (description.length <= LEAD_MAX) {
      lead = description;
    } else {
      const sentences = description.match(/[^.!?]+[.!?]+(\s|$)/g) || [];
      let opening = "";
      for (const s of sentences) {
        if ((opening + s).length > LEAD_MAX) break;
        opening += s;
      }
      lead = opening.trim() || clip(description, LEAD_MAX);
      if (!about) about = description;
    }
  }
  return {
    heading,
    breadcrumb: localiseCopy(c.breadcrumb_label) || heading,
    lead,
    about,
    banner: c.banner_image ? { src: c.banner_image, alt: localiseCopy(c.banner_alt) || heading } : null,
    faq: Array.isArray(c.faq)
      ? c.faq.map((f) => ({ q: localiseCopy(f.q), a: localiseCopy(f.a) })).filter((f) => f.q && f.a)
      : [],
  };
}

/** Title and description as the page outputs them (meta, then fallbacks). */
export function collectionSnippet(c, storeName = STORE_NAME) {
  const { heading, lead } = collectionContent(c);
  const title = localiseCopy(c.meta_title) || `${c.name} | ${storeName}`;
  const description =
    localiseCopy(c.meta_description) ||
    (lead ? clip(lead, 160) : `Shop ${heading} at ${storeName}. Browse the full selection with expert advice and competitive pricing.`);
  return { title, description };
}

const contains = (haystack, needle) =>
  Boolean(haystack && needle) && haystack.toLowerCase().includes(needle.toLowerCase());

const slugify = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, "and")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Focus-keyphrase and meta checks, Yoast-style. Shown in the admin only —
 * the keyphrase is never output as a tag.
 */
export function seoChecks(c, { duplicateTitle = false, duplicateDescription = false } = {}) {
  const title = localiseCopy(c.meta_title);
  const description = localiseCopy(c.meta_description);
  const { heading, lead, about, faq } = collectionContent(c);
  const key = typeof c.focus_keyphrase === "string" ? c.focus_keyphrase.trim() : "";
  const wordCount = `${lead} ${about}`.split(/\s+/).filter(Boolean).length;

  const checks = [
    { id: "owner", label: "An owning store is chosen", ok: Boolean(c.index_store) },
    { id: "title", label: "Meta title is 30–60 characters", ok: title.length >= 30 && title.length <= 60, detail: title ? `${title.length} characters` : "Not set" },
    { id: "description", label: "Meta description is 120–160 characters", ok: description.length >= 120 && description.length <= 160, detail: description ? `${description.length} characters` : "Not set" },
    { id: "keyphrase", label: "Focus keyphrase is set", ok: Boolean(key) },
  ];
  if (key) {
    checks.push(
      { id: "kp-title", label: "Keyphrase in the meta title", ok: contains(title, key) },
      { id: "kp-description", label: "Keyphrase in the meta description", ok: contains(description, key) },
      { id: "kp-heading", label: "Keyphrase in the H1", ok: contains(heading, key) },
      { id: "kp-slug", label: "Keyphrase in the URL", ok: c.slug.includes(slugify(key)) },
      { id: "kp-intro", label: "Keyphrase in the intro", ok: contains(lead, key) },
    );
  }
  checks.push(
    { id: "copy", label: "Page copy is at least 50 words", ok: wordCount >= 50, detail: `${wordCount} words` },
    { id: "social", label: "Social image is set", ok: Boolean(c.og_image || c.image) },
    { id: "unique-title", label: "Meta title not used by another collection", ok: Boolean(title) && !duplicateTitle },
    { id: "unique-description", label: "Meta description not used by another collection", ok: Boolean(description) && !duplicateDescription },
  );
  if (faq.length) checks.push({ id: "faq", label: "FAQs are complete", ok: true, detail: `${faq.length}` });
  const passed = checks.filter((x) => x.ok).length;
  return { checks, passed, total: checks.length, score: Math.round((passed / checks.length) * 100) };
}
