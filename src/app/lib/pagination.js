/**
 * The page numbers a compact paginator shows: the first, the last, the
 * current one with `siblings` either side, and "…" for each gap.
 *
 *   pageWindow(8, 29)  ->  [1, "…", 7, 8, 9, "…", 29]
 *   pageWindow(1, 29)  ->  [1, 2, 3, "…", 29]
 *   pageWindow(3, 5)   ->  [1, 2, 3, 4, 5]
 *
 * A gap of exactly one page shows that page instead of "…", since the
 * ellipsis would take the same room and hide it. The blog paginators listed
 * every page: 29 links for OKO's 343 posts (8 Dec 2026).
 */
export const ELLIPSIS = "…";

export function pageWindow(current, total, siblings = 1) {
  const last = Math.max(1, Number.parseInt(total, 10) || 1);
  const cur = Math.min(last, Math.max(1, Number.parseInt(current, 10) || 1));

  const pages = new Set([1, last]);
  for (let p = cur - siblings; p <= cur + siblings; p += 1) {
    if (p >= 1 && p <= last) pages.add(p);
  }
  // Near either end, keep the window the same width so the bar doesn't jump.
  const width = siblings * 2 + 1;
  if (cur <= siblings + 1) for (let p = 2; p <= Math.min(last, width); p += 1) pages.add(p);
  if (cur >= last - siblings) for (let p = Math.max(1, last - width + 1); p < last; p += 1) pages.add(p);

  const sorted = [...pages].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const gap = i > 0 ? sorted[i] - sorted[i - 1] : 0;
    if (gap === 2) out.push(sorted[i] - 1);
    else if (gap > 2) out.push(ELLIPSIS);
    out.push(sorted[i]);
  }
  return out;
}
