import { Container, CtaButton, Img, Paragraphs, SchemeStyle, anchorOf, fill, scopeOf } from "../shared";

/** A heading and paragraphs beside an image; the image side is configurable. */
export default function AboutSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const imageLeft = String(content.imageSide).trim().toLowerCase() === "left";

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-2 lg:gap-12">
        <div className={imageLeft ? "lg:order-2" : ""}>
          {content.heading && (
            <h2 className="text-2xl font-bold sm:text-3xl" style={{ color: "var(--headingColor)" }}>{fill(content.heading, ctx)}</h2>
          )}
          <div className="mt-4 space-y-4 text-sm leading-relaxed sm:text-base" style={{ color: "var(--bodyColor)" }}>
            <Paragraphs text={content.body} ctx={ctx} />
          </div>
          <div className="mt-6">
            <CtaButton label={content.ctaLabel} href={content.ctaHref} ctx={ctx} />
          </div>
        </div>
        {content.image && (
          <div className={`order-first ${imageLeft ? "lg:order-1" : "lg:order-last"}`}>
            <Img src={content.image} alt={fill(content.imageAlt, ctx)} width={800} height={600} className="h-auto w-full rounded-md object-cover shadow-lg" />
          </div>
        )}
      </Container>
    </section>
  );
}
