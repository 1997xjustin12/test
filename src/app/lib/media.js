/**
 * The media library: files stored by the backend's file API
 * (be-admin…/api/files/), shared by all three brands.
 *
 * Server-only — it carries BACKEND_FILES_API_KEY. Import it from server
 * components, server actions and route handlers, never from a "use client"
 * file (the key is not NEXT_PUBLIC_, so it would be undefined there anyway).
 *
 * What the backend offers (probed 15 Dec 2026):
 *   GET  /api/files/?limit=&offset=&kind=image|document → { count, results }, newest first
 *   POST /api/files/  multipart, part "file"              → the stored file (201)
 *   GET  /api/files/<id>/                                 → one file
 * Images are converted to WebP on upload and served from the Spaces CDN.
 * There is no search, no ordering, no rename, and this key may not delete.
 *
 * So search and sort happen here: listMedia() reads the whole library once
 * (cached under the "media" tag, cleared by every upload), and queryMedia()
 * filters, sorts and pages it. Each entry is trimmed to what the screens use,
 * which keeps several thousand files under the 2 MB cache-entry limit. When
 * the backend grows search/ordering, queryMedia() is the one function to
 * change into a pass-through.
 */
import { unstable_cache } from "next/cache";

import { MEDIA_KINDS, MEDIA_SORTS } from "@/app/lib/media-shared";

export * from "@/app/lib/media-shared";

export const MEDIA_TAG = "media";

const PAGE_FETCH = 100;
const TIMEOUT_MS = 15000;

const baseUrl = () => (process.env.NEXT_SOLANA_BACKEND_URL || "").replace(/\/+$/, "");

export const isMediaConfigured = () =>
  Boolean(baseUrl() && process.env.BACKEND_FILES_API_KEY);

async function backend(path, init = {}) {
  if (!isMediaConfigured()) {
    throw new MediaError("The media library isn't connected on this store yet.", "not_configured");
  }
  const response = await fetch(`${baseUrl()}/api/files/${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { Authorization: `Api-Key ${process.env.BACKEND_FILES_API_KEY}`, ...init.headers },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new MediaError(
      body?.detail || `The file service answered HTTP ${response.status}.`,
      body?.code || `http_${response.status}`,
      response.status,
    );
  }
  return body;
}

export class MediaError extends Error {
  constructor(message, code, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/** The fields the screens use, so cached entries stay small. */
export function slimMedia(file) {
  return {
    id: file.id,
    name: file.name,
    kind: file.kind,
    type: file.content_type,
    size: file.size,
    width: file.width ?? null,
    height: file.height ?? null,
    url: file.url,
    created: file.created_at,
    original: file.original?.name && file.original.name !== file.name ? file.original.name : null,
    originalSize: file.original?.size ?? null,
  };
}

async function fetchAllMedia() {
  const first = await backend(`?limit=${PAGE_FETCH}&offset=0`);
  const files = [...(first.results || [])];
  const total = Number(first.count) || files.length;
  // The rest in parallel, a few pages at a time.
  const offsets = [];
  for (let offset = files.length; offset < total; offset += PAGE_FETCH) offsets.push(offset);
  for (let i = 0; i < offsets.length; i += 4) {
    const pages = await Promise.all(
      offsets.slice(i, i + 4).map((offset) => backend(`?limit=${PAGE_FETCH}&offset=${offset}`)),
    );
    for (const page of pages) files.push(...(page.results || []));
  }
  // De-duplicate in case an upload shifted the pages mid-read.
  const seen = new Set();
  return files.filter((f) => !seen.has(f.id) && seen.add(f.id)).map(slimMedia);
}

/** Every file in the library, newest first. Cached 5 minutes, cleared on upload. */
export const listMedia = unstable_cache(fetchAllMedia, ["media-library-v1"], {
  revalidate: 300,
  tags: [MEDIA_TAG],
});

const compare = {
  newest: (a, b) => String(b.created).localeCompare(String(a.created)),
  oldest: (a, b) => String(a.created).localeCompare(String(b.created)),
  name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }),
  "name-desc": (a, b) => b.name.localeCompare(a.name, undefined, { numeric: true, sensitivity: "base" }),
  largest: (a, b) => (b.size || 0) - (a.size || 0),
  smallest: (a, b) => (a.size || 0) - (b.size || 0),
};

/** Reads ?q=&sort=&kind=&page= into safe values. */
export function parseMediaParams(params = {}, { perPage = 24 } = {}) {
  const one = (v) => (Array.isArray(v) ? v[0] : v);
  const sort = MEDIA_SORTS[one(params.sort)] ? one(params.sort) : "newest";
  const kind = MEDIA_KINDS[one(params.kind)] ? one(params.kind) : "all";
  const q = String(one(params.q) ?? "").trim().slice(0, 100);
  const page = Math.max(1, Math.floor(Number(one(params.page)) || 1));
  return { q, sort, kind, page, perPage };
}

/** One page of the library, searched and sorted. */
export async function queryMedia({ q = "", sort = "newest", kind = "all", page = 1, perPage = 24 } = {}) {
  const all = await listMedia();
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = all.filter((file) => {
    if (kind !== "all" && file.kind !== kind) return false;
    if (!words.length) return true;
    const haystack = `${file.name} ${file.original ?? ""}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
  matches.sort(compare[sort] ?? compare.newest);

  const pages = Math.max(1, Math.ceil(matches.length / perPage));
  const current = Math.min(page, pages);
  return {
    items: matches.slice((current - 1) * perPage, current * perPage),
    total: matches.length,
    libraryTotal: all.length,
    page: current,
    pages,
    perPage,
  };
}

/** One file, from the cached list first, else the backend. */
export async function getMedia(id) {
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const cached = (await listMedia()).find((file) => file.id === id);
  if (cached) return cached;
  try {
    return slimMedia(await backend(`${id}/`));
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

/** Sends one file to the backend. Returns the stored file, slimmed. */
export async function uploadMediaFile(file) {
  const form = new FormData();
  form.append("file", file, file.name);
  return slimMedia(await backend("", { method: "POST", body: form }));
}
