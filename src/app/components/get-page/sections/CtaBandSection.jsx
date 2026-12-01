import { Container, CtaButton, SchemeStyle, anchorOf, fill, scopeOf } from "../shared";

/** A full-width coloured band: heading, a line of text, the call button. */
export default function CtaBandSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="py-12 text-center sm:py-14">
        <h2 className="text-2xl font-bold sm:text-3xl" style={{ color: "var(--headingColor)" }}>{fill(content.heading, ctx)}</h2>
        {content.text && (
          <p className="mx-auto mt-4 max-w-3xl text-sm leading-relaxed sm:text-base" style={{ color: "var(--bodyColor)" }}>{fill(content.text, ctx)}</p>
        )}
        <div className="mt-6 flex justify-center">
          <CtaButton label={content.ctaLabel} href={content.ctaHref} ctx={ctx} />
        </div>
      </Container>
    </section>
  );
}
