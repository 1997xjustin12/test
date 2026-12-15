import Form from "next/form";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { MEDIA_KINDS, MEDIA_SORTS, mediaHref } from "@/app/lib/media-shared";
import { inputClass } from "./styles";
import SubmitOnChange from "./SubmitOnChange";

const selectClass = `${inputClass} sm:w-auto`;

/**
 * Search, type filter and sort, as a GET form that rewrites the URL. A server
 * component: the only client piece is SubmitOnChange, so picking a sort
 * applies at once. Without JavaScript, Enter or Apply submits it the same way.
 */
export default function MediaToolbar({ params }) {
  const { q, kind, sort } = params;
  return (
    <Form action="/admin/media" className="flex flex-col gap-2 sm:flex-row sm:items-center" role="search">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search by file name…"
          aria-label="Search media"
          className={`${inputClass} pl-9`}
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <SubmitOnChange name="kind" defaultValue={kind} aria-label="File type" className={selectClass}>
          {Object.entries(MEDIA_KINDS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </SubmitOnChange>
        <SubmitOnChange name="sort" defaultValue={sort} aria-label="Sort" className={selectClass}>
          {Object.entries(MEDIA_SORTS).map(([value, label]) => (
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
        {(q || kind !== "all" || sort !== "newest") && (
          <Link
            href={mediaHref()}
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
