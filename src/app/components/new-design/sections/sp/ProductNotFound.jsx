import Link from "next/link";
import Image from "next/image";
import SimilarProductsLink from "@/app/components/atom/SimilarProductsLink";
import { STORE_CONTACT, HOURS_SUMMARY } from "@/app/lib/store_constants";

/**
 * Solana's "no longer available" page, shown when a product page calls
 * notFound(): missing, unpublished or an excluded brand. Same vocabulary as
 * its search empty state and SupportCTA — rounded-2xl cards, extra-bold type,
 * the admin's theme colour for actions.
 */
export default function ProductNotFound({ categories = [] }) {
  return (
    <div className="bg-white dark:bg-gray-950">
      <div className="max-w-5xl mx-auto px-4 py-14 sm:py-20 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
          <svg className="w-9 h-9 text-theme-500" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 7 12 3 4 7m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        </div>

        <p className="text-xs font-bold uppercase tracking-widest text-theme-500 mb-2">Product unavailable</p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-gray-100 mb-3">
          This product is no longer available
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-xl mb-8">
          It may have been discontinued or replaced by a newer model. Browse similar products, or call us and our
          experts will help you find the right match.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-4 w-full sm:w-auto">
          <SimilarProductsLink className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-theme-500 hover:bg-theme-600 text-white rounded-xl text-sm font-bold transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            Find similar products
          </SimilarProductsLink>
          {STORE_CONTACT && (
            <a
              href={`tel:${STORE_CONTACT}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 text-white dark:text-gray-900 rounded-xl text-sm font-bold transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              Call {STORE_CONTACT}
            </a>
          )}
        </div>
        {HOURS_SUMMARY && <p className="text-xs text-gray-400 mb-6">Experts available {HOURS_SUMMARY}</p>}

        <div className="flex items-center justify-center gap-5 text-sm font-semibold mb-12">
          <Link href="/categories" prefetch={false} className="text-gray-600 dark:text-gray-300 hover:text-theme-500 transition-colors">
            Browse all categories
          </Link>
          <span className="h-4 w-px bg-gray-200 dark:bg-gray-800" aria-hidden="true" />
          <Link href="/" prefetch={false} className="text-gray-600 dark:text-gray-300 hover:text-theme-500 transition-colors">
            Back to home
          </Link>
        </div>

        {categories.length > 0 && (
          <div className="w-full">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Popular categories</p>
            <div className="flex flex-wrap justify-center gap-3">
              {categories.map((c) => (
                <Link
                  key={`pnf-category-${c.slug}`}
                  href={`/category/${c.slug}`}
                  prefetch={false}
                  className="group w-40 sm:w-44 flex flex-col items-center gap-1.5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-theme-400 hover:shadow-md transition-all overflow-hidden pb-3"
                >
                  <div className="relative aspect-1 w-full bg-gray-50 dark:bg-gray-800">
                    {c.image && (
                      <Image src={c.image} alt={c.name || "Category"} fill sizes="(max-width: 640px) 50vw, 200px" className="object-cover" />
                    )}
                  </div>
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 group-hover:text-theme-500 px-2 leading-tight transition-colors">
                    {c.name}
                  </span>
                  <span className="text-[10px] text-gray-400 px-2">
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
