import { Container, SchemeStyle, SectionHeading, anchorOf, fill, scopeOf } from "../shared";

/** "How It Works?": numbered step cards on a coloured band. */
export default function StepsSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const items = (content.items ?? []).filter((i) => i?.title);
  if (!items.length) return null;

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="py-12 sm:py-16">
        <SectionHeading>{fill(content.heading, ctx)}</SectionHeading>
        <ol className={`mt-8 grid gap-5 sm:grid-cols-2 ${items.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
          {items.map((item, i) => (
            <li key={item.id} className="rounded-md border p-5" style={{ borderColor: "color-mix(in srgb, var(--cardBorder) 55%, transparent)" }}>
              <span className="inline-flex h-11 min-w-11 items-center justify-center rounded px-2 text-xl font-extrabold" style={{ background: "var(--numberBg)", color: "var(--numberText)" }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 text-base font-bold" style={{ color: "var(--titleColor)" }}>{fill(item.title, ctx)}</h3>
              {item.text && <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--textColor)" }}>{fill(item.text, ctx)}</p>}
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
