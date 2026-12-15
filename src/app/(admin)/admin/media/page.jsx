import Link from "next/link";
import { AlertTriangle, ImageOff, Info } from "lucide-react";
import MediaThumb from "@/app/components/admin/media/MediaThumb";
import MediaToolbar from "@/app/components/admin/media/MediaToolbar";
import MediaPagination from "@/app/components/admin/media/MediaPagination";
import MediaDetails from "@/app/components/admin/media/MediaDetails";
import MediaUploader from "@/app/components/admin/media/MediaUploader";
import { getMedia, isMediaConfigured, parseMediaParams, queryMedia } from "@/app/lib/media";
import { formatBytes, mediaHref } from "@/app/lib/media-shared";

export const metadata = { title: "Media" };

const PER_PAGE = 30;

/**
 * The media library, shared by all three stores. Rendered on the server from
 * the URL (?q=&kind=&sort=&page=&file=), so every view is a link that can be
 * bookmarked or shared. The uploader is the only client island that does
 * real work; see docs/reference/media-library.md.
 */
export default async function MediaPage({ searchParams }) {
  const raw = await searchParams;
  const params = parseMediaParams(raw, { perPage: PER_PAGE });
  const fileId = typeof raw.file === "string" ? raw.file : undefined;

  // Without the key the page still renders — a setup notice instead of the
  // library, and no uploader — rather than failing the admin.
  const configured = isMediaConfigured();
  let result = null;
  let selected = null;
  let error = "";
  if (configured) {
    try {
      [result, selected] = await Promise.all([queryMedia(params), fileId ? getMedia(fileId) : null]);
    } catch (err) {
      console.error("[media] page failed:", err?.message || err);
      error = err?.message || "Couldn't reach the file service.";
    }
  }

  const linkParams = { ...params, page: result?.page ?? params.page, file: selected?.id };
  const filtered = params.q || params.kind !== "all";

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-white">Media</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Images and files for all three stores — Solana Fireplaces, BBQ Grill Outlet and Outdoor Kitchen Outlet.
          Uploads are converted to WebP and served from the CDN.
        </p>
      </header>

      {!configured ? (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">The media library isn&apos;t connected on this store yet.</p>
            <p className="mt-0.5">
              Uploading and browsing will appear here once the file service key is added to this store&apos;s
              environment settings (<code className="font-mono text-xs">BACKEND_FILES_API_KEY</code>). Everything else in
              the admin works as usual, and image fields still accept a pasted URL.
            </p>
          </div>
        </div>
      ) : (
        <MediaUploader />
      )}

      {!configured ? null : error ? (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">The media library couldn&apos;t be loaded.</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      ) : (
        <div className={`grid gap-5 ${selected ? "lg:grid-cols-[minmax(0,1fr)_22rem]" : ""}`}>
          <section className="flex min-w-0 flex-col gap-4" aria-label="Library">
            <MediaToolbar params={params} />

            <p className="text-sm text-zinc-500 dark:text-zinc-400" aria-live="polite">
              {filtered
                ? `${result.total.toLocaleString()} of ${result.libraryTotal.toLocaleString()} files match`
                : `${result.libraryTotal.toLocaleString()} ${result.libraryTotal === 1 ? "file" : "files"}`}
              {result.pages > 1 && ` · page ${result.page} of ${result.pages}`}
            </p>

            {result.items.length ? (
              <ul
                className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 ${
                  selected ? "xl:grid-cols-4 2xl:grid-cols-5" : "lg:grid-cols-5 xl:grid-cols-6"
                }`}
              >
                {result.items.map((file, index) => {
                  const active = file.id === selected?.id;
                  return (
                    <li key={file.id}>
                      <Link
                        href={mediaHref(linkParams, { file: active ? undefined : file.id })}
                        scroll={false}
                        aria-current={active ? "true" : undefined}
                        className={`group block overflow-hidden rounded-xl border bg-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:bg-zinc-900 ${
                          active
                            ? "border-indigo-500 ring-2 ring-indigo-500/40"
                            : "border-zinc-200 hover:border-indigo-300 hover:shadow-sm dark:border-white/10 dark:hover:border-indigo-500/50"
                        }`}
                      >
                        <div className="relative aspect-1 w-full">
                          <MediaThumb file={file} priority={index < 6} />
                        </div>
                        <div className="border-t border-zinc-100 px-2.5 py-2 dark:border-white/5">
                          <p className="truncate text-xs font-medium text-zinc-800 dark:text-zinc-100" title={file.name}>
                            {file.name}
                          </p>
                          <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                            {file.width && file.height ? `${file.width}×${file.height} · ` : ""}
                            {formatBytes(file.size)}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-300 px-4 py-14 text-center dark:border-white/15">
                <ImageOff className="h-8 w-8 text-zinc-400" aria-hidden="true" />
                <p className="font-medium text-zinc-800 dark:text-zinc-100">
                  {filtered ? "No files match." : "No files yet."}
                </p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {filtered ? (
                    <Link href={mediaHref()} className="text-indigo-600 underline underline-offset-2 dark:text-indigo-400">
                      Clear the search
                    </Link>
                  ) : (
                    "Upload the first one above."
                  )}
                </p>
              </div>
            )}

            <MediaPagination
              page={result.page}
              pages={result.pages}
              hrefFor={(page) => mediaHref(linkParams, { page, file: undefined })}
            />
          </section>

          {selected && <MediaDetails file={selected} params={linkParams} />}
        </div>
      )}
    </div>
  );
}
