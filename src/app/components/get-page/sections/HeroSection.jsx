import { Container, CtaButton, Img, SchemeStyle, anchorOf, fill, scopeOf } from "../shared";

/**
 * Headline with a highlighted phrase, copy, checkmark points, the call button,
 * trust badges and the product image on an angled accent shape.
 */
export default function HeroSection({ section, ctx, index }) {
  const { content } = section;
  const scope = scopeOf(section);
  const points = (content.points ?? []).filter((p) => p?.text);
  const badges = (content.badges ?? []).filter((b) => b?.src);
  const before = fill(content.headingBefore, ctx).trim();
  const highlight = fill(content.highlight, ctx).trim();
  const after = fill(content.headingAfter, ctx).trim();

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20 overflow-hidden`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-2 lg:gap-12 lg:py-20">
        <div className="order-2 lg:order-1">
          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-[44px]" style={{ color: "var(--headingColor)" }}>
            {before && <>{before} </>}
            {highlight && <span style={{ color: "var(--highlightColor)" }}>{highlight}</span>}
            {after && <> {after}</>}
          </h1>
          {content.subheading && (
            <p className="mt-4 max-w-xl text-base leading-relaxed sm:text-lg" style={{ color: "var(--bodyColor)" }}>
              {fill(content.subheading, ctx)}
            </p>
          )}
          {points.length > 0 && (
            <ul className="mt-5 space-y-2">
              {points.map((p) => (
                <li key={p.id} className="flex items-center gap-2.5 text-sm font-semibold sm:text-base" style={{ color: "var(--bodyColor)" }}>
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: "var(--pointIcon)" }}>
                    <circle cx="12" cy="12" r="10" /><path d="m8 12 3 3 5-6" />
                  </svg>
                  {fill(p.text, ctx)}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-7 flex flex-col items-start gap-2">
            <CtaButton label={content.ctaLabel} href={content.ctaHref} ctx={ctx} className="w-full sm:w-auto" />
            {content.note && (
              <p className="text-sm font-semibold" style={{ color: "var(--bodyColor)" }}>{fill(content.note, ctx)}</p>
            )}
          </div>
          {badges.length > 0 && (
            <ul className="mt-7 flex flex-wrap items-center gap-3">
              {badges.map((b) => (
                <li key={b.id}>
                  <Img src={b.src} alt={fill(b.alt, ctx)} className="h-12 w-auto object-contain sm:h-14" />
                </li>
              ))}
            </ul>
          )}
        </div>

        {content.image && (
          <div className="relative order-1 mx-auto w-full max-w-[520px] lg:order-2">
            {/* The accent shapes from the reference: two angled blocks behind the image. */}
            <div aria-hidden="true" className="absolute -right-6 -top-6 h-2/3 w-2/3 rounded-sm" style={{ background: "var(--shapeColor)", clipPath: "polygon(25% 0, 100% 0, 100% 100%, 0 60%)" }} />
            <div aria-hidden="true" className="absolute -bottom-5 -left-5 h-1/3 w-1/3 opacity-80" style={{ background: "var(--shapeColor)", clipPath: "polygon(0 0, 100% 100%, 0 100%)" }} />
            <div className="relative rounded-md bg-white p-3 shadow-xl sm:p-4">
              <Img src={content.image} alt={fill(content.imageAlt, ctx)} eager={index < 3} width={900} height={700} className="h-auto w-full rounded object-contain" />
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
