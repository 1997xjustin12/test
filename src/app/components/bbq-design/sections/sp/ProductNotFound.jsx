import Link from "next/link";
import Image from "next/image";
import SimilarProductsLink from "@/app/components/atom/SimilarProductsLink";
import { STORE_CONTACT, HOURS_SUMMARY } from "@/app/lib/store_constants";

/**
 * BBQ Grill Outlet's "no longer available" page, shown when a product page
 * calls notFound(): missing, unpublished or an excluded brand. Same
 * vocabulary as its SupportCTA — Oswald uppercase, square-ish corners,
 * ash / char surfaces, theme-600 for the action.
 */
export default function ProductNotFound({ categories = [] }) {
  return (
    <div className="bg-ash dark:bg-char">
      <div className="max-w-5xl mx-auto px-4 py-14 sm:py-20 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-sm flex items-center justify-center mb-6 bg-char dark:bg-white/5 border border-grate dark:border-white/10">
          <svg className="w-9 h-9 text-theme-500" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 7 12 3 4 7m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        </div>

        <p className="font-oswald font-semibold text-xs uppercase tracking-[0.2em] text-theme-600 dark:text-theme-500 mb-2">
          Product unavailable
        </p>
        <h1 className="font-oswald font-bold text-3xl sm:text-4xl uppercase tracking-wide text-char dark:text-ash mb-3">
          This product is no longer available
        </h1>
        <p className="text-sm sm:text-base text-char/60 dark:text-ash/50 max-w-xl mb-8 leading-relaxed">
          It may have been discontinued or replaced by a newer model. Browse similar grills and gear, or call our
          grill experts and we&apos;ll help you find the right match.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-4 w-full sm:w-auto">
          <SimilarProductsLink className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-theme-600 hover:bg-theme-700 text-white font-oswald font-semibold text-sm uppercase tracking-wide rounded-sm transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            Find similar products
          </SimilarProductsLink>
          {STORE_CONTACT && (
            <a
              href={`tel:${STORE_CONTACT}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-char hover:bg-black dark:bg-white/5 dark:hover:bg-white/10 border border-char dark:border-white/15 text-ash font-oswald font-semibold text-sm uppercase tracking-wide rounded-sm transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              Call {STORE_CONTACT}
            </a>
          )}
        </div>
        {HOURS_SUMMARY && (
          <p className="text-xs text-char/50 dark:text-ash/40 mb-6">Grill experts available {HOURS_SUMMARY}</p>
        )}

        <div className="flex items-center justify-center gap-5 font-oswald text-sm uppercase tracking-wide mb-12">
          <Link href="/categories" prefetch={false} className="text-char/70 dark:text-ash/70 hover:text-theme-600 dark:hover:text-theme-500 transition-colors">
            Browse all categories
          </Link>
          <span className="h-4 w-px bg-grate dark:bg-white/15" aria-hidden="true" />
          <Link href="/" prefetch={false} className="text-char/70 dark:text-ash/70 hover:text-theme-600 dark:hover:text-theme-500 transition-colors">
            Back to home
          </Link>
        </div>

        {categories.length > 0 && (
          <div className="w-full">
            <p className="font-oswald font-semibold text-xs uppercase tracking-[0.2em] text-char/50 dark:text-ash/40 mb-4">
              Popular categories
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {categories.map((c) => (
                <Link
                  key={`pnf-category-${c.slug}`}
                  href={`/category/${c.slug}`}
                  prefetch={false}
                  className="group w-40 sm:w-44 flex flex-col items-center gap-1.5 rounded-sm border border-grate dark:border-white/10 bg-white dark:bg-white/5 hover:border-theme-600 transition-colors overflow-hidden pb-3"
                >
                  <div className="relative aspect-1 w-full bg-ash dark:bg-black/20">
                    {c.image && (
                      <Image src={c.image} alt={c.name || "Category"} fill sizes="(max-width: 640px) 50vw, 200px" className="object-cover" />
                    )}
                  </div>
                  <span className="font-oswald text-xs font-semibold uppercase tracking-wide text-char dark:text-ash group-hover:text-theme-600 dark:group-hover:text-theme-500 px-2 leading-tight transition-colors">
                    {c.name}
                  </span>
                  <span className="text-[10px] text-char/50 dark:text-ash/40 px-2">
                    {c.count} product{c.count === 1 ? "" : "s"}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
