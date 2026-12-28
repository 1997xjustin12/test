import Link from "next/link";
import Image from "next/image";
import { BASE_URL } from "@/app/lib/helpers";
import ProductsSectionV2 from "@/app/components/molecule/ProductsSectionV2";

/**
 * /collections/<slug>, OKO design. One template for every collection; the
 * copy comes from the collection's backend config (lib/collections.js).
 * See docs/reference/collection-pages.md §4.6.
 */
function CollectionPlp({ content, lead, about, filterType, initialFilterString, initialHits, lockedDetails }) {
  return (
    <div className="font-inter">
      <div className="w-full max-w-[1260px] mx-auto px-5 sm:px-8 py-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 mb-6 font-inter text-[12px]">
          <Link
            prefetch={false}
            href={BASE_URL}
            className="text-oko-stone hover:text-oko-barn dark:hover:text-oko-barn-light transition-colors"
          >
            Home
          </Link>
          <span className="text-oko-stone-line dark:text-oko-line-dark" aria-hidden="true">/</span>
          <span className="text-oko-char-soft dark:text-oko-ondark font-medium">{content.breadcrumb}</span>
        </nav>

        <h1 className="font-oko-display font-semibold text-[clamp(26px,5vw,42px)] leading-[1.12] text-oko-char dark:text-oko-cream">
          {content.heading}
        </h1>

        {lead.length > 0 && (
          <div className="mt-4 max-w-3xl flex flex-col gap-3 text-[15px] leading-relaxed text-oko-char-soft dark:text-oko-ondark">
            {lead.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )}

        {content.banner && (
          <div className="relative mt-6 w-full aspect-[3/1] overflow-hidden rounded-[2px] bg-oko-cream-dim dark:bg-oko-night-3">
            <Image
              src={content.banner.src}
              alt={content.banner.alt}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1260px) 100vw, 1260px"
            />
          </div>
        )}
      </div>

      <div className="w-full max-w-[1260px] mx-auto px-5 sm:px-8">
        <div className="border-t border-oko-stone-line dark:border-oko-line-dark my-[30px]" />
      </div>

      <div className="mb-[30px]">
        <ProductsSectionV2
          lockedFilter
          lockedDetails={lockedDetails}
          filterType={filterType}
          initialFilterString={initialFilterString}
          initialHits={initialHits}
        />
      </div>

      {about.length > 0 && (
        <section className="w-full max-w-[1260px] mx-auto px-5 sm:px-8 pb-12">
          <div className="max-w-3xl border-t border-oko-stone-line dark:border-oko-line-dark pt-8">
            <h2 className="font-oko-display font-semibold text-[21px] leading-[1.3] text-oko-char dark:text-oko-cream mb-4">
              About {content.heading}
            </h2>
            <div className="flex flex-col gap-3 text-[15px] leading-relaxed text-oko-char-soft dark:text-oko-ondark">
              {about.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      {content.faq.length > 0 && (
        <section className="w-full max-w-[1260px] mx-auto px-5 sm:px-8 pb-12" aria-labelledby="collection-faq">
          <div className="max-w-3xl">
            <h2 id="collection-faq" className="font-oko-display font-semibold text-[21px] leading-[1.3] text-oko-char dark:text-oko-cream mb-4">
              Frequently asked questions
            </h2>
            <div className="border-t border-oko-stone-line dark:border-oko-line-dark">
              {content.faq.map((item, i) => (
                <details key={i} className="group border-b border-oko-stone-line dark:border-oko-line-dark">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium text-oko-char dark:text-oko-cream">
                    {item.q}
                    <span aria-hidden="true" className="text-oko-barn dark:text-oko-barn-light transition-transform group-open:rotate-45 text-xl leading-none">+</span>
                  </summary>
                  <div className="pb-4 text-[15px] leading-relaxed text-oko-char-soft dark:text-oko-ondark">
                    {item.a.split(/\n\s*\n|\r?\n/).filter(Boolean).map((p, j) => (
                      <p key={j} className={j ? "mt-3" : ""}>{p}</p>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default CollectionPlp;
