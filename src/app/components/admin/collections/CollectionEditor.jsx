"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  XCircle,
} from "lucide-react";
import {
  COLLECTION_SEO_FIELDS as F,
  ROBOTS_OPTIONS,
  STORE_OPTIONS,
  collectionContent,
  collectionSnippet,
  localiseCopy,
  seoChecks,
} from "@/app/lib/collection-seo-shared";
import { resetCollectionSeo, saveCollectionSeo } from "@/app/lib/collection-seo-actions";
import MediaField from "@/app/components/admin/media/MediaField";
import { inputClass, checkboxClass } from "@/app/components/admin/ui";
import { STORE_SLOTS_HINT } from "@/app/lib/store_constants";

/** "Saved. …" with which other stores refreshed, from the action's peers. */
function savedMessage(verb, peers = []) {
  const done = peers.filter((p) => p.ok).map((p) => p.store);
  const failed = peers.filter((p) => !p.ok).map((p) => p.store);
  if (!peers.length) return { tone: "ok", text: `${verb}. This store is updated; the other two catch up within a day.` };
  if (!failed.length) return { tone: "ok", text: `${verb}. Updated on this store and ${done.join(" and ")}.` };
  return {
    tone: "warn",
    text: `${verb}. ${failed.join(" and ")} couldn't be refreshed and will catch up within a day${done.length ? `; ${done.join(" and ")} is updated` : ""}.`,
  };
}

const lines = (v) => (Array.isArray(v) ? v.join("\n") : v || "");

/** Editor state from a collection's current values. */
function toDraft(c) {
  return {
    page_enabled: c.page_enabled !== false,
    index_store: c.index_store || "",
    heading: c.heading || "",
    breadcrumb_label: c.breadcrumb_label || "",
    intro: c.intro || "",
    bottom_text: c.bottom_text || "",
    banner_image: c.banner_image || "",
    banner_alt: c.banner_alt || "",
    filter_type: c.filter_type || "default",
    faq: Array.isArray(c.faq) ? c.faq.map((f) => ({ q: f.q || "", a: f.a || "" })) : [],
    focus_keyphrase: c.focus_keyphrase || "",
    keywords: lines(c.keywords),
    meta_title: c.meta_title || "",
    meta_description: c.meta_description || "",
    canonical: c.canonical || "",
    robots: c.robots || "",
    og_title: c.og_title || "",
    og_description: c.og_description || "",
    og_image: c.og_image || "",
    og_image_alt: c.og_image_alt || "",
    twitter_title: c.twitter_title || "",
    twitter_description: c.twitter_description || "",
    previous_slugs: lines(c.previous_slugs),
  };
}

/** The draft as the page would read it, for the live preview and checks. */
function asCollection(base, draft) {
  const list = (v) => v.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
  const out = { ...base };
  for (const [key, value] of Object.entries(draft)) {
    if (key === "keywords" || key === "previous_slugs") out[key] = list(value);
    else if (key === "faq") out[key] = value.filter((f) => f.q.trim() && f.a.trim());
    else if (key === "page_enabled") out[key] = value;
    else out[key] = typeof value === "string" ? value.trim() || undefined : value;
  }
  if (out.filter_type === "default") delete out.filter_type;
  return out;
}

function Counter({ value, field }) {
  const n = localiseCopy(value).length || value.length;
  if (!field.max) return null;
  const [lo, hi] = field.ideal || [0, field.max];
  const tone =
    n === 0 ? "text-zinc-400" : n > field.max ? "text-red-600" : n >= lo && n <= hi ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400";
  return (
    <span className={`text-xs tabular-nums ${tone}`}>
      {n}
      {field.ideal ? ` · ideal ${lo}–${hi}` : ` / ${field.max}`}
    </span>
  );
}

function Row({ name, label, hint, error, counter, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={`f-${name}`} className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {label}
        </label>
        {counter}
      </div>
      {children}
      {error ? (
        <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">{error}</p>
      ) : (
        hint && <p className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>
      )}
    </div>
  );
}

function Card({ title, description, children }) {
  return (
    <section className="flex flex-col gap-5 rounded-xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-zinc-900">
      <div>
        <h3 className="text-base font-semibold text-zinc-900 dark:text-white">{title}</h3>
        {description && <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/**
 * /admin/collections/<id>: one collection's page and SEO config, with a live
 * search preview, social card and checks. Saves to Redis through
 * saveCollectionSeo. Placeholders show what the page uses when a field is
 * left empty.
 */
export default function CollectionEditor({
  collection,
  savedAt,
  filterOptions,
  otherTitles,
  otherDescriptions,
  liveUrl,
  storeName,
}) {
  const router = useRouter();
  const initial = useMemo(() => toDraft(collection), [collection]);
  const [draft, setDraft] = useState(initial);
  const [base, setBase] = useState(savedAt);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const [pending, startTransition] = useTransition();
  // Compared with what was last saved from here, not with the refreshed
  // props: the server hands values back normalised (trimmed, lists split),
  // which would read as unsaved changes right after a save.
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initial));

  const dirty = JSON.stringify(draft) !== savedSnapshot;
  const set = (name) => (event) => {
    const value = event?.target ? (event.target.type === "checkbox" ? event.target.checked : event.target.value) : event;
    setDraft((d) => ({ ...d, [name]: value }));
    setMessage(null);
  };

  const preview = useMemo(() => asCollection(collection, draft), [collection, draft]);
  const fallback = useMemo(() => {
    const empty = { ...collection };
    for (const key of Object.keys(draft)) delete empty[key];
    return { snippet: collectionSnippet(empty, storeName), content: collectionContent(empty) };
  }, [collection, draft, storeName]);
  const snippet = collectionSnippet(preview, storeName);
  const content = collectionContent(preview);
  const checks = seoChecks(preview, {
    duplicateTitle: otherTitles.includes(localiseCopy(preview.meta_title || "").toLowerCase()),
    duplicateDescription: otherDescriptions.includes(localiseCopy(preview.meta_description || "").toLowerCase()),
  });
  const ogTitle = localiseCopy(draft.og_title) || snippet.title;
  const ogDescription = localiseCopy(draft.og_description) || snippet.description;
  const ogImage = draft.og_image || draft.banner_image || collection.image;
  const host = liveUrl.replace(/^https?:\/\//, "");

  const save = () =>
    startTransition(async () => {
      const result = await saveCollectionSeo(collection.id, { ...draft, faq: draft.faq }, base);
      if (result.ok) {
        setErrors({});
        setBase(result.updated_at);
        setSavedSnapshot(JSON.stringify(draft));
        setMessage(savedMessage("Saved", result.peers));
        router.refresh();
      } else {
        setErrors(result.errors || {});
        setMessage({ tone: "error", text: result.error });
      }
    });

  const reset = () => {
    if (!window.confirm("Remove everything saved for this collection? Its page goes back to the defaults.")) return;
    startTransition(async () => {
      const result = await resetCollectionSeo(collection.id);
      if (result.ok) {
        const cleared = toDraft({});
        setDraft(cleared);
        setSavedSnapshot(JSON.stringify(cleared));
        setErrors({});
        setBase(null);
        setMessage(savedMessage("Reset to the defaults", result.peers));
        router.refresh();
      } else {
        setMessage({ tone: "error", text: result.error });
      }
    });
  };

  const text = (name, props = {}) => (
    <Row name={name} label={F[name].label} hint={props.hint} error={errors[name]} counter={<Counter value={draft[name]} field={F[name]} />}>
      <input id={`f-${name}`} type="text" value={draft[name]} onChange={set(name)} placeholder={props.placeholder} className={inputClass} />
    </Row>
  );
  const area = (name, props = {}) => (
    <Row name={name} label={F[name].label} hint={props.hint} error={errors[name]} counter={<Counter value={draft[name]} field={F[name]} />}>
      <textarea id={`f-${name}`} rows={props.rows || 3} value={draft[name]} onChange={set(name)} placeholder={props.placeholder} className={`${inputClass} resize-y`} />
    </Row>
  );
  const image = (name, hint) => (
    <div className="flex flex-col gap-1.5">
      <MediaField label={F[name].label} hint={hint} value={draft[name]} onChange={(url) => set(name)(url || "")} />
      {errors[name] && <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">{errors[name]}</p>}
    </div>
  );

  const faq = draft.faq;
  const setFaq = (next) => set("faq")(next);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <Card title="Page" description={STORE_SLOTS_HINT}>
          <label className="inline-flex w-fit cursor-pointer items-center gap-2.5">
            <input type="checkbox" className={checkboxClass} checked={draft.page_enabled} onChange={set("page_enabled")} />
            <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Page enabled</span>
          </label>
          <p className="-mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            Off: /collections/{collection.slug} answers 404 on every store.
          </p>

          <Row name="index_store" label={F.index_store.label} error={errors.index_store} hint="The only store that lets search engines index this page. The other two still show it, with noindex, so the three never compete as duplicates.">
            <select id="f-index_store" value={draft.index_store} onChange={set("index_store")} className={inputClass}>
              <option value="">None — not indexed anywhere</option>
              {STORE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Row>

          <div className="grid gap-5 sm:grid-cols-2">
            {text("heading", { placeholder: fallback.content.heading })}
            {text("breadcrumb_label", { placeholder: draft.heading || fallback.content.heading, hint: "Shorter name for the breadcrumb trail." })}
          </div>
          {area("intro", { rows: 3, placeholder: fallback.content.lead || "A sentence or two above the products.", hint: "Plain text. A blank line starts a new paragraph." })}
          {area("bottom_text", { rows: 6, placeholder: fallback.content.about || "Longer copy shown below the products.", hint: "Buying advice, brand background. Keeps the products above the fold." })}
          <div className="grid gap-5 sm:grid-cols-2">
            {image("banner_image", "Optional, wide (3:1). Shown under the intro.")}
            {text("banner_alt", { placeholder: draft.heading || fallback.content.heading })}
          </div>
          <Row name="filter_type" label={F.filter_type.label} error={errors.filter_type} hint="Which filter groups show beside the products — the same sets as the menu's PLP pages.">
            <select id="f-filter_type" value={draft.filter_type} onChange={set("filter_type")} className={inputClass}>
              <option value="default">Default (ways to shop, brand, category, price)</option>
              {[...new Set(filterOptions.map((o) => o.group))].map((group) => (
                <optgroup key={group} label={group}>
                  {filterOptions
                    .filter((o) => o.group === group)
                    .map((o) => (
                      <option key={o.value} value={o.value}>{o.label.replaceAll("-", " ")}</option>
                    ))}
                </optgroup>
              ))}
            </select>
          </Row>
        </Card>

        <Card title="Search" description="What search engines show. Empty fields fall back to the placeholders.">
          {text("focus_keyphrase", { placeholder: "e.g. outdoor fireplaces", hint: "The search you want this page to rank for. Used for the checks; also added to the meta keywords." })}
          {text("meta_title", { placeholder: fallback.snippet.title })}
          {area("meta_description", { rows: 3, placeholder: fallback.snippet.description })}
          {area("keywords", { rows: 2, placeholder: "One per line", hint: "Related phrases. Google ignores meta keywords; other engines and site search may use them." })}
          <div className="grid gap-5 sm:grid-cols-2">
            <Row name="robots" label={F.robots.label} error={errors.robots}>
              <select id="f-robots" value={draft.robots} onChange={set("robots")} className={inputClass}>
                {ROBOTS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </Row>
            <Row name="canonical" label={F.canonical.label} error={errors.canonical} hint="Only to merge this page into another. Applied on the owning store.">
              <input id="f-canonical" type="text" value={draft.canonical} onChange={set("canonical")} placeholder={liveUrl} className={inputClass} />
            </Row>
          </div>
        </Card>

        <Card title="Social sharing" description="Facebook, LinkedIn, X and chat apps. Empty fields use the search title and description.">
          {text("og_title", { placeholder: snippet.title })}
          {area("og_description", { rows: 2, placeholder: snippet.description })}
          <div className="grid gap-5 sm:grid-cols-2">
            {image("og_image", "1200×630. Falls back to the banner, then the collection image.")}
            {text("og_image_alt", { placeholder: draft.heading || fallback.content.heading })}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {text("twitter_title", { placeholder: ogTitle })}
            {area("twitter_description", { rows: 2, placeholder: ogDescription })}
          </div>
        </Card>

        <Card title="FAQs" description="Shown below the products, and as FAQ structured data for search.">
          {faq.map((item, i) => (
            <div key={i} className="flex flex-col gap-2 rounded-xl border border-zinc-200 p-3 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Question {i + 1}</span>
                <div className="flex gap-1">
                  <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => setFaq(faq.map((f, j) => (j === i - 1 ? faq[i] : j === i ? faq[i - 1] : f)))} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-white/5">
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" aria-label="Move down" disabled={i === faq.length - 1} onClick={() => setFaq(faq.map((f, j) => (j === i + 1 ? faq[i] : j === i ? faq[i + 1] : f)))} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-white/5">
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" aria-label="Remove question" onClick={() => setFaq(faq.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <input aria-label={`Question ${i + 1}`} type="text" value={item.q} placeholder="Question" onChange={(e) => setFaq(faq.map((f, j) => (j === i ? { ...f, q: e.target.value } : f)))} className={inputClass} />
              <textarea aria-label={`Answer ${i + 1}`} rows={3} value={item.a} placeholder="Answer" onChange={(e) => setFaq(faq.map((f, j) => (j === i ? { ...f, a: e.target.value } : f)))} className={`${inputClass} resize-y`} />
            </div>
          ))}
          {errors.faq && <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">{errors.faq}</p>}
          {faq.length < F.faq.maxItems && (
            <button type="button" onClick={() => setFaq([...faq, { q: "", a: "" }])} className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-dashed border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:border-indigo-400 hover:text-indigo-600 dark:border-white/15 dark:text-zinc-300">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add a question
            </button>
          )}
        </Card>

        <Card title="Old URLs" description="Earlier slugs of this collection. Each one redirects permanently to the current URL.">
          {area("previous_slugs", { rows: 2, placeholder: "One per line, e.g. outdoor-fireplaces-old" })}
        </Card>

        {/* Below lg the actions column sits under the whole form, so unsaved
            changes get a save bar pinned to the bottom of the screen. */}
        {dirty && (
          <div className="sticky bottom-0 z-20 -mx-4 flex items-center gap-3 border-t border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-zinc-950/95 lg:hidden">
            <p className="flex-1 text-xs text-zinc-500 dark:text-zinc-400">
              {message?.tone === "error" ? <span className="text-red-600 dark:text-red-400">{message.text}</span> : "Unsaved changes"}
            </p>
            <button type="button" onClick={save} disabled={pending} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50">
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
              Save
            </button>
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
        <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
          <div className="flex gap-2">
            <button type="button" onClick={save} disabled={pending || !dirty} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50">
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
              {dirty ? "Save changes" : "Saved"}
            </button>
            <button type="button" onClick={reset} disabled={pending || !base} title="Remove everything saved" className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-40 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          </div>
          {message && (
            <p role="status" className={`flex items-start gap-1.5 text-xs ${message.tone === "ok" ? "text-emerald-700 dark:text-emerald-400" : message.tone === "warn" ? "text-amber-700 dark:text-amber-300" : "text-red-600 dark:text-red-400"}`}>
              {message.tone === "ok" ? <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /> : <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />}
              {message.text}
            </p>
          )}
          {collection.seo_updated_at && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Last saved {new Date(collection.seo_updated_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
              {collection.seo_updated_by ? ` by ${collection.seo_updated_by}` : ""}
            </p>
          )}
        </div>

        <section aria-label="Search preview" className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Search preview</p>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{host}</p>
          <p className="mt-0.5 line-clamp-2 text-base leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{snippet.title}</p>
          <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">{snippet.description}</p>
        </section>

        <section aria-label="Social preview" className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-zinc-900">
          <div className="relative aspect-[1.91/1] w-full bg-zinc-100 dark:bg-zinc-800">
            {ogImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ogImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center text-xs text-zinc-400">No image</span>
            )}
          </div>
          <div className="p-3">
            <p className="truncate text-[11px] uppercase text-zinc-500 dark:text-zinc-400">{host.split("/")[0]}</p>
            <p className="mt-0.5 line-clamp-2 text-sm font-semibold text-zinc-900 dark:text-white">{ogTitle}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">{ogDescription}</p>
          </div>
        </section>

        <section aria-label="SEO checks" className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
          <p className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
            <span>SEO checks</span>
            <span className="tabular-nums">{checks.passed}/{checks.total}</span>
          </p>
          <ul className="flex flex-col gap-1.5 text-sm">
            {checks.checks.map((check) => (
              <li key={check.id} className="flex items-start gap-2">
                {check.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-label="Passed" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" aria-label="Failed" />
                )}
                <span className="text-zinc-700 dark:text-zinc-200">
                  {check.label}
                  {check.detail && <span className="text-zinc-400"> · {check.detail}</span>}
                </span>
              </li>
            ))}
          </ul>
          {content.faq.length > 0 && (
            <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">{content.faq.length} FAQ{content.faq.length === 1 ? "" : "s"} will be published as structured data.</p>
          )}
        </section>
      </aside>
    </div>
  );
}
