import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageWindow } from "@/app/lib/media-shared";

const base =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-sm font-medium transition-colors";
const idle =
  "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-white/5";
const off = "border border-zinc-100 text-zinc-300 dark:border-white/5 dark:text-zinc-600";

/**
 * Page links. Works in both places: the Media page passes `hrefFor` (server,
 * real links), the picker passes `onPage` (client, buttons).
 */
export default function MediaPagination({ page, pages, hrefFor, onPage }) {
  if (pages <= 1) return null;

  const Item = ({ target, label, children, current }) => {
    const disabled = target < 1 || target > pages;
    const className = `${base} ${current ? "bg-indigo-600 text-white" : disabled ? off : idle}`;
    if (disabled || current) {
      return (
        <span className={className} aria-current={current ? "page" : undefined} aria-label={label}>
          {children}
        </span>
      );
    }
    return onPage ? (
      <button type="button" onClick={() => onPage(target)} className={className} aria-label={label}>
        {children}
      </button>
    ) : (
      <Link href={hrefFor(target)} className={className} aria-label={label} scroll={false}>
        {children}
      </Link>
    );
  };

  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
      <Item target={page - 1} label="Previous page">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </Item>
      {pageWindow(page, pages).map((n, i) =>
        n === null ? (
          <span key={`gap-${i}`} className="px-1 text-zinc-400" aria-hidden="true">…</span>
        ) : (
          <Item key={n} target={n} current={n === page} label={`Page ${n}`}>
            {n}
          </Item>
        ),
      )}
      <Item target={page + 1} label="Next page">
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Item>
    </nav>
  );
}
