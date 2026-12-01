import { Container, Img, SchemeStyle, anchorOf, fill, scopeOf } from "../shared";

/** "Brands We Serve": a heading beside a row of logos. */
export default function LogosSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const logos = (content.logos ?? []).filter((l) => l?.src);
  if (!logos.length) return null;

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="flex flex-col items-center gap-6 py-10 lg:flex-row lg:gap-10">
        {content.heading && (
          <h2 className="shrink-0 text-xl font-bold sm:text-2xl" style={{ color: "var(--headingColor)" }}>
            {fill(content.heading, ctx)}
          </h2>
        )}
        <ul className="grid w-full grid-cols-3 items-center gap-3 sm:grid-cols-6">
          {logos.map((logo) => (
            <li key={logo.id} className="flex h-16 items-center justify-center rounded-md p-2" style={{ background: "var(--logoTile)" }}>
              <Img src={logo.src} alt={fill(logo.alt, ctx)} className="max-h-12 w-auto max-w-full object-contain" />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
