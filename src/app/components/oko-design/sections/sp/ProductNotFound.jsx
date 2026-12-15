import Link from "next/link";
import Image from "next/image";
import SimilarProductsLink from "@/app/components/atom/SimilarProductsLink";
import { STORE_CONTACT, HOURS_SUMMARY } from "@/app/lib/store_constants";

/**
 * Outdoor Kitchen Outlet's "no longer available" page, shown when a product
 * page calls notFound(): missing, unpublished or an excluded brand. Follows
 * the OKO empty state (§9): slab heading, stone body line, no apology, and
 * barn only on the actions, never as a fill.
 */
export default function ProductNotFound({ categories = [] }) {
  return (
    <div className="bg-oko-cream dark:bg-oko-night">
      <div className="max-w-5xl mx-auto px-4 py-14 sm:py-20 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6 bg-oko-cream-dim dark:bg-oko-night-3 border border-oko-stone-line dark:border-oko-line-dark">
          <svg className="w-9 h-9 text-oko-stone" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 7 12 3 4 7m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        </div>

        <p className="font-oko-mono text-[11px] font-medium uppercase tracking-[0.14em] text-oko-barn dark:text-oko-barn-light mb-3">
          Product unavailable
        </p>
        <h1 className="font-oko-display font-semibold text-[30px] sm:text-[36px] leading-[1.15] text-oko-char dark:text-oko-cream mb-3">
          This product is no longer available.
        </h1>
        <p className="font-inter text-[13.5px] sm:text-[15px] text-oko-stone dark:text-oko-ondark max-w-xl mb-8 leading-[1.55]">
          It may have been discontinued or replaced by a newer model. Browse similar products, or call us and our
          outdoor kitchen experts will find the right match.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-4 w-full sm:w-auto">
          <SimilarProductsLink className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[2px] bg-oko-barn hover:bg-oko-barn-dark text-white font-inter font-semibold text-[13.5px] transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            Find similar products
          </SimilarProductsLink>
          {STORE_CONTACT && (
            <a
              href={`tel:${STORE_CONTACT}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[2px] bg-white dark:bg-oko-night-2 border border-oko-char dark:border-oko-cream text-oko-char dark:text-oko-cream font-inter font-semibold text-[13.5px] hover:bg-oko-char hover:text-oko-cream dark:hover:bg-oko-cream dark:hover:text-oko-char transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              Call {STORE_CONTACT}
            </a>
          )}
        </div>
        {HOURS_SUMMARY && (
          <p className="font-inter text-[12px] text-oko-stone mb-6">Experts available {HOURS_SUMMARY}</p>
        )}

        <div className="flex items-center justify-center gap-5 font-inter text-[13.5px] font-medium mb-12">
          <Link href="/categories" prefetch={false} className="text-oko-char-soft dark:text-oko-ondark underline-offset-4 hover:underline hover:text-oko-barn dark:hover:text-oko-barn-light transition-colors">
            Browse all categories
          </Link>
          <span className="h-4 w-px bg-oko-stone-line dark:bg-oko-line-dark" aria-hidden="true" />
          <Link href="/" prefetch={false} className="text-oko-char-soft dark:text-oko-ondark underline-offset-4 hover:underline hover:text-oko-barn dark:hover:text-oko-barn-light transition-colors">
            Back to home
          </Link>
        </div>

        {categories.length > 0 && (
          <div className="w-full">
            <p className="font-oko-mono text-[11px] font-medium uppercase tracking-[0.14em] text-oko-barn dark:text-oko-barn-light mb-4">
              Popular categories
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {categories.map((c) => (
                <Link
                  key={`pnf-category-${c.slug}`}
                  href={`/category/${c.slug}`}
                  prefetch={false}
                  className="group w-40 sm:w-44 flex flex-col items-center gap-1.5 rounded-[2px] border border-oko-stone-line dark:border-oko-line-dark bg-white dark:bg-oko-night-2 hover:border-oko-barn dark:hover:border-oko-barn-light transition-colors overflow-hidden pb-3"
                >
                  <div className="relative aspect-1 w-full bg-oko-cream-dim dark:bg-oko-night-3 overflow-hidden">
                    {c.image && (
                      <Image
                        src={c.image}
                        alt={c.name || "Category"}
                        fill
                        sizes="(max-width: 640px) 50vw, 200px"
                        className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    )}
                  </div>
                  <span className="text-[12.5px] font-medium text-oko-char dark:text-oko-cream group-hover:text-oko-barn dark:group-hover:text-oko-barn-light px-2 leading-tight transition-colors">
                    {c.name}
                  </span>
                  <span className="text-[10px] text-oko-stone px-2">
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
