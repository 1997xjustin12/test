import Image from "next/image";
import Link from "next/link";
import { ExternalLink, FileText, X } from "lucide-react";
import { formatBytes, formatDate, isUnoptimizable, mediaHref } from "@/app/lib/media-shared";
import CopyButton from "./CopyButton";

function Row({ label, children }) {
  return (
    <>
      <dt className="text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="min-w-0 break-words text-zinc-900 dark:text-zinc-100">{children}</dd>
    </>
  );
}

/**
 * The selected file (?file=<id>), rendered on the server. A side column from
 * lg up; below that a full-screen sheet over the grid, closed by its X link.
 */
export default function MediaDetails({ file, params }) {
  const closeHref = mediaHref(params, { file: undefined });
  const saved =
    file.originalSize && file.size && file.originalSize > file.size
      ? Math.round((1 - file.size / file.originalSize) * 100)
      : 0;

  return (
    <aside
      aria-label="File details"
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-white dark:bg-zinc-950 lg:sticky lg:inset-auto lg:top-4 lg:z-auto lg:max-h-[calc(100vh-2rem)] lg:rounded-xl lg:border lg:border-zinc-200 lg:bg-white lg:dark:border-white/10 lg:dark:bg-zinc-900"
    >
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3 dark:border-white/10">
        <h3 className="truncate text-sm font-semibold text-zinc-900 dark:text-white">File details</h3>
        <Link
          href={closeHref}
          scroll={false}
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Close details"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>

      <div className="flex flex-col gap-4 p-4">
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-white/10 dark:bg-zinc-800">
          {file.kind === "image" ? (
            <Image
              src={file.url}
              alt={file.name}
              fill
              sizes="(min-width: 1024px) 360px, 100vw"
              quality={75}
              unoptimized={isUnoptimizable(file)}
              className="object-contain p-2"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-zinc-400">
              <FileText className="h-12 w-12" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className="break-words font-medium text-zinc-900 dark:text-white">{file.name}</p>
          {file.original && (
            <p className="mt-0.5 break-words text-xs text-zinc-500 dark:text-zinc-400">Uploaded as {file.original}</p>
          )}
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <Row label="Type">{file.type || file.kind}</Row>
          {file.width && file.height && (
            <Row label="Dimensions">
              {file.width} × {file.height} px
            </Row>
          )}
          <Row label="Size">
            {formatBytes(file.size)}
            {saved > 0 && (
              <span className="ml-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                {saved}% smaller than the original
              </span>
            )}
          </Row>
          <Row label="Uploaded">{formatDate(file.created)}</Row>
        </dl>

        <div className="flex flex-col gap-2">
          <label htmlFor="media-url" className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Public URL
          </label>
          <input
            id="media-url"
            readOnly
            value={file.url}
            className="w-full truncate rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
          />
          <div className="grid grid-cols-2 gap-2">
            <CopyButton value={file.url} />
            <a
              href={file.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-200 dark:hover:bg-white/5"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Open
            </a>
          </div>
        </div>

        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          This file is shared by all three stores. Deleting and renaming aren&apos;t available yet — the file service doesn&apos;t allow them.
        </p>
      </div>
    </aside>
  );
}
