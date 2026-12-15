"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, UploadCloud, X } from "lucide-react";
import { uploadMedia } from "@/app/lib/media-actions";
import { MEDIA_ACCEPT, MEDIA_MAX_BYTES, formatBytes } from "@/app/lib/media-shared";

const RESIZABLE = /^image\/(jpeg|png|webp)$/;
const MAX_EDGE = 2560;

/**
 * A photo over the upload limit is scaled down in the browser (longest edge
 * 2560 px, WebP) rather than refused — the backend converts to WebP anyway.
 * Anything else over the limit is refused with a message.
 */
async function fitToLimit(file) {
  if (file.size <= MEDIA_MAX_BYTES) return file;
  if (!RESIZABLE.test(file.type) || typeof createImageBitmap !== "function") {
    throw new Error(`${formatBytes(file.size)} — the limit is ${formatBytes(MEDIA_MAX_BYTES)}.`);
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  for (const quality of [0.9, 0.8, 0.7]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
    if (blob && blob.size <= MEDIA_MAX_BYTES) {
      return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
    }
  }
  throw new Error(`still over ${formatBytes(MEDIA_MAX_BYTES)} after resizing.`);
}

/**
 * Drop zone plus a per-file progress list. Files go up one at a time through
 * the uploadMedia server action, so one bad file doesn't sink the batch.
 *
 * @param onUploaded  called with each stored file (the picker selects it)
 * @param refresh     re-render the current page when a batch finishes (Media page)
 * @param compact     a shorter drop zone, for the picker modal
 */
export default function MediaUploader({ onUploaded, refresh = true, compact = false }) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef(null);
  const [queue, setQueue] = useState([]);
  const [dragging, setDragging] = useState(false);
  const busy = queue.some((item) => item.status === "waiting" || item.status === "uploading");

  const update = (key, patch) =>
    setQueue((items) => items.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  async function start(fileList) {
    const files = Array.from(fileList || []).filter((file) => file.size > 0);
    if (!files.length) return;
    const batch = files.map((file, i) => ({
      key: `${Date.now()}-${i}-${file.name}`,
      name: file.name,
      size: file.size,
      status: "waiting",
      file,
    }));
    setQueue((items) => [...batch, ...items.filter((item) => item.status !== "done")]);

    let uploaded = 0;
    for (const item of batch) {
      update(item.key, { status: "uploading" });
      try {
        const ready = await fitToLimit(item.file);
        const form = new FormData();
        form.append("file", ready);
        const result = await uploadMedia(form);
        if (!result?.ok) throw new Error(result?.error || "The upload failed.");
        update(item.key, { status: "done", file: null, stored: result.file });
        uploaded += 1;
        onUploaded?.(result.file);
      } catch (error) {
        update(item.key, { status: "error", file: null, error: error?.message || "The upload failed." });
      }
    }
    if (uploaded && refresh) router.refresh();
  }

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (!busy) start(event.dataTransfer.files);
  };

  return (
    <div className="flex flex-col gap-3">
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 text-center transition-colors ${
          compact ? "py-6" : "py-8 sm:py-10"
        } ${
          dragging
            ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10"
            : "border-zinc-300 bg-white hover:border-indigo-400 hover:bg-zinc-50 dark:border-white/15 dark:bg-zinc-900 dark:hover:border-indigo-500/60 dark:hover:bg-white/5"
        } ${busy ? "pointer-events-none opacity-60" : ""}`}
      >
        {busy ? (
          <Loader2 className="h-7 w-7 animate-spin text-indigo-500" aria-hidden="true" />
        ) : (
          <UploadCloud className="h-7 w-7 text-indigo-500" aria-hidden="true" />
        )}
        <span className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
          {busy ? "Uploading…" : (
            <>
              Drop files here or <span className="text-indigo-600 underline underline-offset-2 dark:text-indigo-400">browse</span>
            </>
          )}
        </span>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          JPG, PNG, WebP, GIF, AVIF, SVG or PDF · up to {formatBytes(MEDIA_MAX_BYTES)} · large photos are resized
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={MEDIA_ACCEPT}
          disabled={busy}
          className="sr-only"
          onChange={(event) => {
            start(event.target.files);
            event.target.value = "";
          }}
        />
      </label>

      {queue.length > 0 && (
        <ul className="flex max-h-48 flex-col gap-1.5 overflow-y-auto" aria-live="polite">
          {queue.map((item) => (
            <li
              key={item.key}
              className="flex items-start gap-2 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-zinc-900"
            >
              <StatusIcon status={item.status} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-zinc-800 dark:text-zinc-100" title={item.name}>{item.name}</div>
                {item.status === "error" ? (
                  <div className="text-xs text-red-600 dark:text-red-400">{item.error}</div>
                ) : (
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">
                    {formatBytes(item.size)}
                    {item.stored && ` → ${formatBytes(item.stored.size)} ${item.stored.type?.split("/")[1]?.toUpperCase() ?? ""}`}
                  </div>
                )}
              </div>
              {(item.status === "done" || item.status === "error") && (
                <button
                  type="button"
                  onClick={() => setQueue((items) => items.filter((i) => i.key !== item.key))}
                  className="rounded p-0.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                  aria-label={`Dismiss ${item.name}`}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function StatusIcon({ status }) {
  if (status === "done") return <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Uploaded" />;
  if (status === "error") return <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-label="Failed" />;
  if (status === "uploading") return <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-indigo-500" aria-label="Uploading" />;
  return <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-zinc-300 dark:bg-zinc-600" aria-label="Waiting" />;
}
