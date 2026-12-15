"use client";

import { useId, useState } from "react";
import { ImageIcon, ImagePlus, X } from "lucide-react";
import { inputClass } from "./styles";
import MediaPicker from "./MediaPicker";

/**
 * An image URL field with a "Choose from library" button — the drop-in for
 * any admin config that stores an image URL.
 *
 * Controlled:     <MediaField label="Banner" value={url} onChange={setUrl} />
 * In a plain form: <MediaField label="Banner" name="banner" defaultValue={url} />
 *                  (the URL is submitted under `name`)
 *
 * The URL stays editable, so an image hosted elsewhere can still be pasted;
 * the library is the easy path, not the only one.
 *
 * @param onChange  called with (url, file) — file is the library entry, or
 *                  null when the URL was typed or cleared
 * @param kind      what the picker lists: "image" (default), "document", "all"
 */
export default function MediaField({
  label,
  hint,
  name,
  value,
  defaultValue = "",
  onChange,
  kind = "image",
  placeholder = "https://…",
  pickerTitle,
}) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  const url = value !== undefined ? value ?? "" : inner;

  const set = (next, file = null) => {
    setBroken(false);
    if (value === undefined) setInner(next);
    onChange?.(next, file);
  };

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
          {label}
        </label>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-400 hover:border-indigo-400 dark:border-white/10 dark:bg-zinc-800 dark:hover:border-indigo-500/60"
          aria-label={url ? "Change image" : "Choose image"}
        >
          {url && !broken ? (
            // eslint-disable-next-line @next/next/no-img-element -- any URL may be pasted, not only allowed image hosts
            <img src={url} alt="" className="h-full w-full object-contain p-1" onError={() => setBroken(true)} />
          ) : (
            <ImageIcon className="h-6 w-6" aria-hidden="true" />
          )}
        </button>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <input
            id={id}
            type="text"
            name={name}
            value={url}
            onChange={(event) => set(event.target.value)}
            placeholder={placeholder}
            spellCheck={false}
            className={`${inputClass} font-mono text-xs`}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              {url ? "Change" : "Choose from library"}
            </button>
            {url && (
              <button
                type="button"
                onClick={() => set("")}
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-600 hover:bg-zinc-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {broken && <p className="text-xs text-amber-700 dark:text-amber-400">This URL doesn&apos;t load as an image.</p>}
      {hint && <p className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</p>}

      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(file) => set(file.url, file)}
        kind={kind}
        selected={url}
        title={pickerTitle}
      />
    </div>
  );
}
