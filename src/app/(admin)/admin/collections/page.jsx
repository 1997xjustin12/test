import Link from "next/link";
import { AlertTriangle, FolderSearch, Info } from "lucide-react";
import CollectionsToolbar from "@/app/components/admin/collections/CollectionsToolbar";
import CollectionDetails from "@/app/components/admin/collections/CollectionDetails";
import StatusChip, { ScoreBar } from "@/app/components/admin/collections/StatusChip";
import MediaPagination from "@/app/components/admin/media/MediaPagination";
import { CURRENT_STORE } from "@/app/lib/collections";
import {
  STORE_LABELS,
  collectionsHref,
  getCollectionsOverview,
  parseCollectionParams,
  queryCollections,
} from "@/app/lib/collections-admin";

export const metadata = { title: "Collections" };

const PER_PAGE = 25;

/**
 * Every backend collection and what its /collections/<slug> page does on this
 * store: indexed, live but noindex, or no page — with the reason and an SEO
 * score. Read-only: the config is edited in the backend.
 * See docs/reference/collection-pages.md §6.
 */
export default async function CollectionsAdminPage({ searchParams }) {
  const raw = await searchParams;
  const params = parseCollectionParams(raw, { perPage: PER_PAGE });
  const selectedId = typeof raw.c === "string" ? raw.c : undefined;

  let rows = null;
  let error = "";
  try {
    rows = await getCollectionsOverview();
  } catch (err) {
    console.error("[admin/collections] failed:", err?.message || err);
    error = "The collection list or product counts couldn't be loaded. Try again in a minute.";
  }

  const result = rows ? queryCollections(rows, params) : null;
  const selected = rows && selectedId ? rows.find((r) => String(r.collection.id) === selectedId) : null;
  const linkParams = { ...params, page: result?.page ?? params.page, c: selected?.collection.id };
  const filtered = params.q || params.status !== "all" || params.owner !== "all";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">Collections</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Collection pages at <code className="font-mono text-xs">/collections/&lt;slug&gt;</code> on{" "}
          {STORE_LABELS[CURRENT_STORE]}. Each collection is indexed by one owning store only, so the three stores never
          compete with the same page.
        </p>
      </header>

      <div className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200">
        <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p>
          Click a collection, then <strong>Edit page &amp; SEO</strong> to set its owning store, copy, meta tags, social
          card, FAQs and old URLs. Settings are shared by all three stores, and saving refreshes all three.
        </p>
      </div>

      {error ? (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </div>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-3">
            {[
              ["indexed", "Indexed here"],
              ["noindex", "Live, noindex"],
              ["nopage", "No page"],
            ].map(([key, label]) => (
              <Link
                key={key}
                href={collectionsHref({ ...params, page: 1, c: undefined }, { status: params.status === key ? "all" : key })}
                className={`rounded-xl border p-3 transition-colors ${
                  params.status === key
                    ? "border-indigo-500 ring-2 ring-indigo-500/30"
                    : "border-zinc-200 hover:border-indigo-300 dark:border-white/10 dark:hover:border-indigo-500/50"
                } bg-white dark:bg-zinc-900`}
              >
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">{label}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-zinc-900 dark:text-white">
                  {result.summary[key].toLocaleString()}
                </dd>
              </Link>
            ))}
          </dl>

          <div className={`grid gap-5 ${selected ? "lg:grid-cols-[minmax(0,1fr)_24rem]" : ""}`}>
            <section className="flex min-w-0 flex-col gap-4" aria-label="Collections">
              <CollectionsToolbar params={params} compact={Boolean(selected)} />

              <p className="text-sm text-zinc-500 dark:text-zinc-400" aria-live="polite">
                {filtered
                  ? `${result.total.toLocaleString()} of ${result.libraryTotal.toLocaleString()} collections match`
                  : `${result.libraryTotal.toLocaleString()} collections`}
                {result.pages > 1 && ` · page ${result.page} of ${result.pages}`}
              </p>

              {result.items.length ? (
                <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-white/5 dark:border-white/10 dark:bg-zinc-900">
                  <li
                    aria-hidden="true"
                    className="hidden grid-cols-[minmax(0,1fr)_6rem_5.5rem_7rem_7.5rem] gap-3 bg-zinc-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:bg-white/5 md:grid"
                  >
                    <span>Collection</span>
                    <span className="text-right">Products</span>
                    <span>Status</span>
                    <span>Owner</span>
                    <span>SEO</span>
                  </li>
                  {result.items.map((row) => {
                    const { collection: c } = row;
                    const active = c.id === selected?.collection.id;
                    return (
                      <li key={c.id}>
                        <Link
                          href={collectionsHref(linkParams, { c: active ? undefined : c.id })}
                          scroll={false}
                          aria-current={active ? "true" : undefined}
                          className={`grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 px-4 py-3 transition-colors md:grid-cols-[minmax(0,1fr)_6rem_5.5rem_7rem_7.5rem] md:items-center ${
                            active ? "bg-indigo-50 dark:bg-indigo-500/10" : "hover:bg-zinc-50 dark:hover:bg-white/5"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-zinc-900 dark:text-white">{c.name}</span>
                            <span className="block truncate font-mono text-[11px] text-zinc-500 dark:text-zinc-400">{row.path}</span>
                          </span>
                          <span className="text-right text-sm tabular-nums text-zinc-700 dark:text-zinc-300">
                            {row.count.toLocaleString()}
                            <span className="text-zinc-400 md:hidden"> products</span>
                          </span>
                          <span>
                            <StatusChip status={row.status} title={row.reason} />
                          </span>
                          <span className="truncate text-xs text-zinc-600 dark:text-zinc-300">
                            {c.index_store ? STORE_LABELS[c.index_store] || c.index_store : <span className="text-zinc-400">No owner</span>}
                          </span>
                          <span className="col-span-2 md:col-span-1">
                            <ScoreBar score={row.seo.score} />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-300 px-4 py-14 text-center dark:border-white/15">
                  <FolderSearch className="h-8 w-8 text-zinc-400" aria-hidden="true" />
                  <p className="font-medium text-zinc-800 dark:text-zinc-100">No collections match.</p>
                  <Link href={collectionsHref()} className="text-sm text-indigo-600 underline underline-offset-2 dark:text-indigo-400">
                    Clear the filters
                  </Link>
                </div>
              )}

              <MediaPagination
                page={result.page}
                pages={result.pages}
                hrefFor={(page) => collectionsHref(linkParams, { page, c: undefined })}
              />
            </section>

            {selected && <CollectionDetails row={selected} params={linkParams} />}
          </div>
        </>
      )}
    </div>
  );
}
