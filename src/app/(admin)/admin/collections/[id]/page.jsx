import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, ExternalLink } from "lucide-react";
import CollectionEditor from "@/app/components/admin/collections/CollectionEditor";
import StatusChip from "@/app/components/admin/collections/StatusChip";
import { BASE_URL } from "@/app/lib/helpers";
import { STORE_NAME } from "@/app/lib/store_constants";
import { filter_types } from "@/app/lib/filter-helper";
import { FILTER_TYPE_OPTIONS } from "@/app/lib/filter-type-options";
import { localiseCopy } from "@/app/lib/collection-seo-shared";
import { getCollectionsOverview } from "@/app/lib/collections-admin";

export const metadata = { title: "Edit collection" };

/**
 * One collection's page and SEO config. The data is read on the server; the
 * form, previews and checks are the CollectionEditor client island.
 */
export default async function EditCollectionPage({ params }) {
  const { id } = await params;

  let rows;
  try {
    rows = await getCollectionsOverview();
  } catch (err) {
    console.error("[admin/collections/edit] failed:", err?.message || err);
    return (
      <div className="mx-auto flex w-full max-w-7xl items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p>The collection or its saved settings couldn&apos;t be loaded. Try again in a minute.</p>
      </div>
    );
  }

  const row = rows.find((r) => String(r.collection.id) === String(id));
  if (!row) notFound();
  const { collection: c } = row;

  // For the "not used by another collection" checks, as the editor types.
  const others = rows.filter((r) => r.collection.id !== c.id).map((r) => r.collection);
  const copies = (field) => [...new Set(others.map((o) => localiseCopy(o[field] || "").toLowerCase()).filter(Boolean))];

  const liveUrl = `${BASE_URL}${row.path}`;

  // The menu builder's grouped list, limited to sets the search can apply,
  // plus any set that exists in filter_types but isn't listed there yet.
  const keys = Object.keys(filter_types).filter((k) => k !== "default");
  const listed = FILTER_TYPE_OPTIONS.filter((o) => keys.includes(o.value));
  const filterOptions = [
    ...listed,
    ...keys
      .filter((k) => !listed.some((o) => o.value === k))
      .sort()
      .map((k) => ({ group: "Other", label: k, value: k })),
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
      <div>
        <Link
          href={`/admin/collections?c=${c.id}`}
          className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Collections
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">{c.name}</h2>
          <StatusChip status={row.status} title={row.reason} />
          <span className="text-sm text-zinc-500 dark:text-zinc-400">{row.reason}</span>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-zinc-500 dark:text-zinc-400">
          <span className="font-mono text-xs">{row.path}</span>
          <span>{row.count.toLocaleString()} products</span>
          {row.status !== "nopage" && (
            <a href={liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400">
              View page
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </p>
      </div>

      <CollectionEditor
        collection={c}
        savedAt={c.seo_updated_at || null}
        filterOptions={filterOptions}
        otherTitles={copies("meta_title")}
        otherDescriptions={copies("meta_description")}
        liveUrl={liveUrl}
        storeName={STORE_NAME}
      />
    </div>
  );
}
