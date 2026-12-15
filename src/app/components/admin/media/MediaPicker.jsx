"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, ImageOff, Info, Loader2, Search, X } from "lucide-react";
import { MEDIA_SORTS, formatBytes } from "@/app/lib/media-shared";
import { inputClass } from "./styles";
import MediaThumb from "./MediaThumb";
import MediaUploader from "./MediaUploader";
import MediaPagination from "./MediaPagination";

const PER_PAGE = 24;

/**
 * The media picker: a modal that searches the shared library, uploads new
 * files, and hands back the one chosen. Any admin screen that needs an image
 * opens it — usually through <MediaField>, which wraps it with an input.
 *
 *   <MediaPicker open={open} onClose={() => setOpen(false)}
 *                onSelect={(file) => setUrl(file.url)} />
 *
 * Built on the native <dialog>: focus is trapped, Escape closes it, and the
 * rest of the page is inert while it's open. The list comes from GET
 * /api/media (admin-only); uploads use the same server action as the Media page.
 *
 * @param kind      "image" (default), "document" or "all"
 * @param selected  the URL in use now, marked in the grid
 * @param onSelect  called with the chosen file { id, name, url, width, height, … }
 */
export default function MediaPicker({ open, onClose, onSelect, kind = "image", selected, title = "Choose an image" }) {
  const dialogRef = useRef(null);
  const [tab, setTab] = useState("library");
  const [query, setQuery] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState(null);
  // The library isn't connected on this store (no file API key): show a
  // notice instead of an error, and no Upload tab.
  const [unavailable, setUnavailable] = useState(false);

  // Open and close the native dialog with the prop.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Search as you type, after a short pause.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQ(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!open || tab !== "library") return undefined;
    const controller = new AbortController();
    const params = new URLSearchParams({ q, sort, kind, page: String(page), per_page: String(PER_PAGE) });
    setLoading(true);
    setError("");
    fetch(`/api/media?${params}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const body = await response.json().catch(() => null);
        if (body?.code === "not_configured") {
          setUnavailable(true);
          return;
        }
        if (!response.ok) throw new Error(body?.error || `The library answered HTTP ${response.status}.`);
        setData(body);
      })
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message || "Couldn't load the library.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [open, tab, q, sort, kind, page, reload]);

  const choose = useCallback(
    (file) => {
      if (!file) return;
      onSelect?.(file);
      onClose?.();
    },
    [onSelect, onClose],
  );

  const onUploaded = useCallback((file) => {
    setPicked(file);
    setQuery("");
    setQ("");
    setSort("newest");
    setPage(1);
    setReload((n) => n + 1);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={() => onClose?.()}
      onClick={(event) => {
        // A click on the backdrop lands on the <dialog> itself.
        if (event.target === dialogRef.current) onClose?.();
      }}
      aria-labelledby="media-picker-title"
      className="m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-black/60 sm:m-auto sm:h-[85vh] sm:w-[92vw] sm:max-w-5xl sm:rounded-2xl"
    >
      {open && (
        <div className="flex h-full flex-col bg-white text-zinc-900 dark:bg-zinc-950 dark:text-white sm:rounded-2xl sm:border sm:border-zinc-200 sm:dark:border-white/10">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-zinc-200 px-4 py-3 dark:border-white/10">
            <h2 id="media-picker-title" className="flex-1 truncate text-base font-semibold">{title}</h2>
            <div className="flex rounded-lg bg-zinc-100 p-0.5 text-sm dark:bg-white/5" role="tablist">
              {(unavailable ? [["library", "Library"]] : [
                ["library", "Library"],
                ["upload", "Upload"],
              ]).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={tab === value}
                  onClick={() => setTab(value)}
                  className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                    tab === value
                      ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                      : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onClose?.()}
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
              aria-label="Close"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Body */}
          {tab === "upload" ? (
            <div className="flex-1 overflow-y-auto p-4">
              <MediaUploader
                compact
                refresh={false}
                onUploaded={(file) => {
                  onUploaded(file);
                  setTab("library");
                }}
              />
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                Uploaded files are added to the shared library for all three stores and selected here.
              </p>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex flex-col gap-2 border-b border-zinc-200 p-3 dark:border-white/10 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by file name…"
                    aria-label="Search media"
                    className={`${inputClass} pl-9`}
                    autoFocus
                  />
                </div>
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value);
                    setPage(1);
                  }}
                  aria-label="Sort"
                  className={`${inputClass} sm:w-48`}
                >
                  {Object.entries(MEDIA_SORTS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="relative min-h-0 flex-1 overflow-y-auto p-3">
                {unavailable ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-10 text-center">
                    <Info className="h-8 w-8 text-amber-500" aria-hidden="true" />
                    <p className="font-medium text-zinc-800 dark:text-zinc-100">The media library isn&apos;t connected on this store yet.</p>
                    <p className="max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                      You can still paste an image URL into the field. Browsing and uploading appear here once the file
                      service is set up.
                    </p>
                  </div>
                ) : error ? (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {error}
                  </div>
                ) : !data ? (
                  <div className="flex h-full items-center justify-center text-zinc-400">
                    <Loader2 className="h-6 w-6 animate-spin" aria-label="Loading" />
                  </div>
                ) : data.items.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
                    <ImageOff className="h-8 w-8 text-zinc-400" aria-hidden="true" />
                    <p className="text-sm text-zinc-600 dark:text-zinc-300">
                      {q ? "No files match that search." : "The library is empty."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab("upload")}
                      className="text-sm font-medium text-indigo-600 underline underline-offset-2 dark:text-indigo-400"
                    >
                      Upload a file
                    </button>
                  </div>
                ) : (
                  <ul className={`grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 ${loading ? "opacity-60" : ""}`}>
                    {data.items.map((file) => {
                      const isPicked = picked?.id === file.id;
                      const inUse = selected && selected === file.url;
                      return (
                        <li key={file.id}>
                          <button
                            type="button"
                            onClick={() => setPicked(file)}
                            onDoubleClick={() => choose(file)}
                            aria-pressed={isPicked}
                            title={file.name}
                            className={`relative block w-full overflow-hidden rounded-lg border-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
                              isPicked ? "border-indigo-600" : "border-transparent hover:border-indigo-300 dark:hover:border-indigo-500/50"
                            }`}
                          >
                            <div className="relative aspect-1 w-full">
                              <MediaThumb file={file} sizes="(min-width: 1024px) 140px, (min-width: 640px) 20vw, 33vw" />
                            </div>
                            {isPicked && (
                              <span className="absolute right-1 top-1 rounded-full bg-indigo-600 p-0.5 text-white">
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                            )}
                            {inUse && (
                              <span className="absolute left-1 top-1 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                                In use
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {data && data.pages > 1 && (
                <div className="border-t border-zinc-200 px-3 py-2 dark:border-white/10">
                  <MediaPagination page={data.page} pages={data.pages} onPage={setPage} />
                </div>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="flex flex-col gap-2 border-t border-zinc-200 px-4 py-3 dark:border-white/10 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 text-sm">
              {picked ? (
                <>
                  <p className="truncate font-medium" title={picked.name}>{picked.name}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {picked.width && picked.height ? `${picked.width}×${picked.height} · ` : ""}
                    {formatBytes(picked.size)}
                  </p>
                </>
              ) : (
                <p className="text-zinc-500 dark:text-zinc-400">Pick a file, or double-click to use it straight away.</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                onClick={() => onClose?.()}
                className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!picked}
                onClick={() => choose(picked)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Use this file
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
