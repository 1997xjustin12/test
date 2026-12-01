import { Container, CtaButton, Img, SchemeStyle, SectionHeading, anchorOf, fill, scopeOf } from "../shared";

/** Featured product cards, two to a row from tablet up, each with its own button. */
export default function ProductsSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const items = (content.items ?? []).filter((i) => i?.title && i?.image);
  if (!items.length) return null;

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="py-12 sm:py-16">
        <SectionHeading>{fill(content.heading, ctx)}</SectionHeading>
        <ul className="mx-auto mt-8 grid max-w-5xl gap-5 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col items-center rounded-md border p-6 text-center" style={{ background: "var(--cardBg)", borderColor: "var(--cardBorder)" }}>
              <Img src={item.image} alt={fill(item.title, ctx)} width={320} height={240} className="h-40 w-auto max-w-full object-contain sm:h-48" />
              <h3 className="mt-4 text-base font-bold sm:text-lg" style={{ color: "var(--titleColor)" }}>{fill(item.title, ctx)}</h3>
              {item.text && <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--textColor)" }}>{fill(item.text, ctx)}</p>}
              <div className="mt-auto pt-5">
                <CtaButton label={item.ctaLabel} href={item.ctaHref} ctx={ctx} className="!px-5 !py-2.5" />
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
