import { Container, Img, SchemeStyle, anchorOf, fill, scopeOf } from "../shared";

/** A heading and a checkmark list beside up to three images. */
export default function ChecklistSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const items = (content.items ?? []).filter((i) => i?.text);
  const images = (content.images ?? []).filter((i) => i?.src);

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-[2fr_3fr] lg:gap-12">
        <div>
          {content.heading && (
            <h2 className="text-2xl font-bold sm:text-3xl" style={{ color: "var(--headingColor)" }}>{fill(content.heading, ctx)}</h2>
          )}
          {items.length > 0 && (
            <ul className="mt-5 space-y-3">
              {items.map((item) => (
                <li key={item.id} className="flex items-start gap-3 text-sm font-semibold sm:text-base" style={{ color: "var(--bodyColor)" }}>
                  <svg className="mt-0.5 h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: "var(--iconColor)" }}>
                    <circle cx="12" cy="12" r="10" /><path d="m8 12 3 3 5-6" />
                  </svg>
                  {fill(item.text, ctx)}
                </li>
              ))}
            </ul>
          )}
        </div>
        {images.length > 0 && (
          <ul className={`grid gap-3 ${images.length === 1 ? "grid-cols-1" : images.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
            {images.map((img) => (
              <li key={img.id}>
                <Img src={img.src} alt={fill(img.alt, ctx)} width={400} height={400} className="aspect-1 h-full w-full rounded-md object-cover" />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </section>
  );
}
