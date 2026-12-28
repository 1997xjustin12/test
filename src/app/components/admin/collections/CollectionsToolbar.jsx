import Form from "next/form";
import Link from "next/link";
import { Search, X } from "lucide-react";
import {
  COLLECTION_OWNERS,
  COLLECTION_SORTS,
  COLLECTION_STATUSES,
  collectionsHref,
} from "@/app/lib/collections-admin";
import { inputClass } from "@/app/components/admin/media/styles";
import SubmitOnChange from "@/app/components/admin/media/SubmitOnChange";

const selectClass = `${inputClass} sm:w-auto`;

/**
 * Search, status, owner and sort as a GET form; see MediaToolbar. `compact`
 * stacks it, for when the details panel takes the right-hand column.
 */
export default function CollectionsToolbar({ params, compact = false }) {
  const { q, status, owner, sort } = params;
  const dirty = q || status !== "all" || owner !== "all" || sort !== "name";
  return (
    <Form action="/admin/collections" className={`flex flex-col gap-2 ${compact ? "" : "xl:flex-row xl:items-center"}`} role="search">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search name, URL or keyphrase…"
          aria-label="Search collections"
          className={`${inputClass} pl-9`}
        />
      </div>
      <div className={`grid grid-cols-1 gap-2 sm:grid-cols-3 ${compact ? "" : "xl:flex"}`}>
        <SubmitOnChange name="status" defaultValue={status} aria-label="Page status" className={selectClass}>
          {Object.entries(COLLECTION_STATUSES).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SubmitOnChange>
        <SubmitOnChange name="owner" defaultValue={owner} aria-label="Owning store" className={selectClass}>
          {Object.entries(COLLECTION_OWNERS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SubmitOnChange>
        <SubmitOnChange name="sort" defaultValue={sort} aria-label="Sort" className={selectClass}>
          {Object.entries(COLLECTION_SORTS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SubmitOnChange>
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          className="flex-1 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 sm:flex-none"
        >
          Apply
        </button>
        {dirty && (
          <Link
            href={collectionsHref()}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 px-3 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Clear
          </Link>
        )}
      </div>
    </Form>
  );
}
