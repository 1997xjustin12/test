import { Container, Img, SchemeStyle, SectionHeading, SmartLink, anchorOf, fill, scopeOf } from "../shared";

/** Round image tiles with a title and a short line: two to a row on phones, three from tablet up. */
export default function CategoriesSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const items = (content.items ?? []).filter((i) => i?.title && i?.image);
  if (!items.length) return null;

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="py-12 sm:py-16">
        <SectionHeading>{fill(content.heading, ctx)}</SectionHeading>
        <ul className="mx-auto mt-8 grid max-w-4xl grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
          {items.map((item) => {
            const tile = (
              <>
                {/* aspect-1 is this project's square (the @tailwindcss/aspect-ratio plugin
                    makes aspect-square compile to nothing). The image fills the circle whatever its shape: absolutely
                    positioned, so a wide banner is cropped rather than shrunk. */}
                <span className="relative mx-auto block aspect-1 w-32 overflow-hidden rounded-full sm:w-36" style={{ background: "var(--tileBg)" }}>
                  <Img src={item.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
                </span>
                <span className="mt-3 block text-base font-bold" style={{ color: "var(--titleColor)" }}>{fill(item.title, ctx)}</span>
                {item.text && <span className="mt-1 block text-sm" style={{ color: "var(--textColor)" }}>{fill(item.text, ctx)}</span>}
              </>
            );
            return (
              <li key={item.id} className="text-center">
                {item.href ? (
                  <SmartLink href={item.href} ctx={ctx} className="block hover:opacity-80">{tile}</SmartLink>
                ) : (
                  tile
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
