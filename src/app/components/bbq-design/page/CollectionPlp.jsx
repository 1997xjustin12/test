import Link from "next/link";
import Image from "next/image";
import { BASE_URL } from "@/app/lib/helpers";
import ProductsSectionV2 from "@/app/components/molecule/ProductsSectionV2";

/**
 * /collections/<slug>, BBQ design. One template for every collection; the
 * copy comes from the collection's backend config (lib/collections.js).
 * See docs/reference/collection-pages.md §4.6.
 */
function CollectionPlp({ content, lead, about, filterType, initialFilterString, initialHits, lockedDetails }) {
  return (
    <div className="font-sora">
      <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 py-6">
        <nav aria-label="breadcrumb" className="flex items-center gap-1.5 mb-6">
          <Link
            prefetch={false}
            href={BASE_URL}
            className="text-xs text-char/40 dark:text-ash/40 hover:text-theme-600 dark:hover:text-theme-500 transition-colors"
          >
            Home
          </Link>
          <span className="text-xs text-grate dark:text-white/20">❯</span>
          <span className="text-xs text-char dark:text-ash font-medium">{content.breadcrumb}</span>
        </nav>

        <h1 className="font-oswald font-bold text-2xl sm:text-3xl uppercase tracking-tight text-char dark:text-ash">
          {content.heading}
        </h1>

        {lead.length > 0 && (
          <div className="mt-4 max-w-3xl flex flex-col gap-3 text-sm leading-relaxed text-char/70 dark:text-ash/70">
            {lead.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )}

        {content.banner && (
          <div className="relative mt-6 w-full aspect-[3/1] overflow-hidden rounded-sm border border-grate dark:border-white/10 bg-paper dark:bg-smoke">
            <Image
              src={content.banner.src}
              alt={content.banner.alt}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1240px) 100vw, 1240px"
            />
          </div>
        )}
      </div>

      <div className="w-full max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="border-t border-grate dark:border-white/10 my-[30px]" />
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
        <section className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 pb-12">
          <div className="max-w-3xl border-t border-grate dark:border-white/10 pt-8">
            <h2 className="font-oswald font-bold text-lg sm:text-xl uppercase tracking-wide text-char dark:text-ash mb-4">
              About {content.heading}
            </h2>
            <div className="flex flex-col gap-3 text-sm leading-relaxed text-char/70 dark:text-ash/70">
              {about.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      {content.faq.length > 0 && (
        <section className="w-full max-w-[1240px] mx-auto px-4 sm:px-6 pb-12" aria-labelledby="collection-faq">
          <div className="max-w-3xl">
            <h2 id="collection-faq" className="font-oswald font-bold text-lg sm:text-xl uppercase tracking-wide text-char dark:text-ash mb-4">
              Frequently asked questions
            </h2>
            <div className="border-t border-grate dark:border-white/10">
              {content.faq.map((item, i) => (
                <details key={i} className="group border-b border-grate dark:border-white/10">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold text-char dark:text-ash">
                    {item.q}
                    <span aria-hidden="true" className="text-theme-600 transition-transform group-open:rotate-45 text-xl leading-none">+</span>
                  </summary>
                  <div className="pb-4 text-sm leading-relaxed text-char/70 dark:text-ash/70">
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
