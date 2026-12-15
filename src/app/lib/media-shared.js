/**
 * Media library values safe for both server and client code. The server-only
 * half, which holds the API key, is lib/media.js.
 */

/** Largest upload we accept. Vercel refuses request bodies over 4.5 MB. */
export const MEDIA_MAX_BYTES = 4 * 1024 * 1024;

/** What the uploader offers; the backend converts images to WebP. */
export const MEDIA_ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml,application/pdf";

export const MEDIA_SORTS = {
  newest: "Newest first",
  oldest: "Oldest first",
  name: "Name A–Z",
  "name-desc": "Name Z–A",
  largest: "Largest first",
  smallest: "Smallest first",
};

export const MEDIA_KINDS = { all: "All files", image: "Images", document: "Documents" };

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/**
 * A link to the Media page with the current search, sort, filter and page,
 * changed by `overrides`. Defaults are left out, so the plain page is /admin/media.
 */
export function mediaHref(current = {}, overrides = {}, base = "/admin/media") {
  const next = { ...current, ...overrides };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.kind && next.kind !== "all") params.set("kind", next.kind);
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  if (next.page && Number(next.page) > 1) params.set("page", String(next.page));
  if (next.file) params.set("file", next.file);
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

/** Page numbers to show around the current one, with null for a gap. */
export function pageWindow(page, pages) {
  const shown = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...shown].sort((a, b) => a - b);
  const out = [];
  sorted.forEach((n, i) => {
    if (i && n - sorted[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

/** Whether a file should skip the image optimizer (vector or animated). */
export const isUnoptimizable = (file) => /svg|gif/i.test(file?.type || file?.name || "");
