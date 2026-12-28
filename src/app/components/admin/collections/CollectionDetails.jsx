import Link from "next/link";
import { CheckCircle2, ExternalLink, Pencil, X, XCircle } from "lucide-react";
import { BASE_URL } from "@/app/lib/helpers";
import { collectionMetadata } from "@/app/lib/collections";
import { STORE_LABELS, collectionsHref } from "@/app/lib/collections-admin";
import CopyButton from "@/app/components/admin/media/CopyButton";
import StatusChip from "./StatusChip";

function Row({ label, children }) {
  return (
    <>
      <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="min-w-0 break-words text-zinc-900 dark:text-zinc-100">
        {children ?? <span className="text-zinc-400 dark:text-zinc-500">—</span>}
      </dd>
    </>
  );
}

const show = (value) => {
  if (value === undefined || value === null || value === "") return null;
  if (Array.isArray(value)) return value.length ? value.join(", ") : null;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
};

/**
 * The selected collection (?c=<id>): what its page outputs on this store, the
 * SEO checks, and every config field as the backend sends it. A side column
 * from lg up, a full-screen sheet below; same pattern as MediaDetails.
 */
export default function CollectionDetails({ row, params }) {
  const { collection: c, count, path, status, reason, seo } = row;
  const closeHref = collectionsHref(params, { c: undefined });
  const liveUrl = `${BASE_URL}${path}`;
  const meta = collectionMetadata({ collection: c, indexable: status === "indexed" });

  return (
    <aside
      aria-label="Collection details"
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-white dark:bg-zinc-950 lg:sticky lg:inset-auto lg:top-4 lg:z-auto lg:max-h-[calc(100vh-2rem)] lg:rounded-xl lg:border lg:border-zinc-200 lg:bg-white lg:dark:border-white/10 lg:dark:bg-zinc-900"
    >
      <div className="flex items-start justify-between gap-3 border-b border-zinc-200 p-4 dark:border-white/10">
        <div className="min-w-0">
          <h3 className="break-words font-semibold text-zinc-900 dark:text-white">{c.name}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <StatusChip status={status} />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">{reason}</span>
          </div>
        </div>
        <Link
          href={closeHref}
          scroll={false}
          aria-label="Close details"
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-white/5 dark:hover:text-white"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>

      <div className="flex flex-col gap-5 p-4 text-sm">
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/collections/${c.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit page &amp; SEO
          </Link>
          {status !== "nopage" && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/5"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              View page
            </a>
          )}
          <CopyButton value={liveUrl} className="!text-xs" />
        </div>

        {/* What a search result would show on this store. */}
        <section aria-label="Search result preview" className="rounded-xl border border-zinc-200 p-3 dark:border-white/10">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Search preview</p>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{liveUrl.replace(/^https?:\/\//, "")}</p>
          <p className="mt-0.5 text-base leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{meta.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">{meta.description}</p>
          {!meta.robots.index && (
            <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">Not shown in search on this store (noindex).</p>
          )}
        </section>

        <section aria-label="SEO checks">
          <p className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
            <span>SEO checks</span>
            <span className="tabular-nums">{seo.passed}/{seo.total}</span>
          </p>
          <ul className="flex flex-col gap-1.5">
            {seo.checks.map((check) => (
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
        </section>

        <section aria-label="Config">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Settings</p>
          <dl className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-xs">
            <Row label="ID">{c.id}</Row>
            <Row label="URL">{path}</Row>
            <Row label="Products">{count.toLocaleString()}</Row>
            <Row label="Owning store">{c.index_store ? STORE_LABELS[c.index_store] || c.index_store : null}</Row>
            <Row label="Page enabled">{show(c.page_enabled ?? true)}</Row>
            <Row label="Focus keyphrase">{show(c.focus_keyphrase)}</Row>
            <Row label="Meta title">{show(c.meta_title)}</Row>
            <Row label="Meta description">{show(c.meta_description)}</Row>
            <Row label="H1">{show(c.heading)}</Row>
            <Row label="Breadcrumb">{show(c.breadcrumb_label)}</Row>
            <Row label="Intro">{show(c.intro)}</Row>
            <Row label="Bottom text">{show(c.bottom_text)}</Row>
            <Row label="Description">{c.description ? `${c.description.slice(0, 160)}${c.description.length > 160 ? "…" : ""}` : null}</Row>
            <Row label="Social title">{show(c.og_title)}</Row>
            <Row label="Social image">{show(c.og_image)}</Row>
            <Row label="Banner image">{show(c.banner_image)}</Row>
            <Row label="Canonical">{show(c.canonical)}</Row>
            <Row label="Robots">{show(c.robots)}</Row>
            <Row label="Keywords">{show(c.keywords)}</Row>
            <Row label="Filter set">{show(c.filter_type)}</Row>
            <Row label="FAQs">{Array.isArray(c.faq) && c.faq.length ? String(c.faq.length) : null}</Row>
            <Row label="Previous URLs">{show(c.previous_slugs)}</Row>
            <Row label="Last saved">
              {c.seo_updated_at
                ? `${new Date(c.seo_updated_at).toLocaleDateString("en-US", { dateStyle: "medium" })}${c.seo_updated_by ? ` by ${c.seo_updated_by}` : ""}`
                : null}
            </Row>
            <Row label="Updated">{c.updated_at ? new Date(c.updated_at).toLocaleDateString("en-US", { dateStyle: "medium" }) : null}</Row>
          </dl>
        </section>
      </div>
    </aside>
  );
}
