import { Container, SchemeStyle, SectionHeading, anchorOf, fill, scopeOf } from "../shared";

/**
 * Review cards. A sideways-scrolling row on phones (CSS scroll snap, no
 * JavaScript), a grid from tablet up.
 */
export default function TestimonialsSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const items = (content.items ?? []).filter((i) => i?.name && i?.text);
  if (!items.length) return null;

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="py-12 sm:py-16">
        <SectionHeading>{fill(content.heading, ctx)}</SectionHeading>
        <ul className="-mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
          {items.map((item) => {
            const stars = Math.min(5, Math.max(1, parseInt(item.rating, 10) || 5));
            return (
              <li key={item.id} className="w-[85%] shrink-0 snap-start rounded-lg p-5 sm:w-auto" style={{ background: "var(--cardBg)", color: "var(--cardText)" }}>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: "var(--theme-primary-600)" }}>
                    {fill(item.name, ctx).trim().charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{fill(item.name, ctx)}</p>
                    {item.date && <p className="text-xs opacity-70">{fill(item.date, ctx)}</p>}
                  </div>
                </div>
                <p className="mt-3 text-base tracking-wider" style={{ color: "var(--starColor)" }} aria-label={`Rated ${stars} out of 5`}>
                  {"★".repeat(stars)}<span className="opacity-30">{"★".repeat(5 - stars)}</span>
                </p>
                <p className="mt-2 text-sm leading-relaxed">{fill(item.text, ctx)}</p>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
