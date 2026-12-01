import { iconComponent } from "@/app/components/home-page/icons";
import { Container, CtaButton, SchemeStyle, SectionHeading, anchorOf, fill, scopeOf } from "../shared";

/** "Why Choose Us?": outlined feature cards on a coloured band, then the call button. */
export default function FeaturesSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const items = (content.items ?? []).filter((i) => i?.title);
  if (!items.length) return null;

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="py-12 sm:py-16">
        <SectionHeading>{fill(content.heading, ctx)}</SectionHeading>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const Icon = iconComponent(item.icon);
            return (
              <li key={item.id} className="rounded-md border p-6 text-center" style={{ borderColor: "color-mix(in srgb, var(--cardBorder) 45%, transparent)" }}>
                <Icon aria-hidden="true" strokeWidth={1.75} className="mx-auto h-9 w-9" style={{ color: "var(--iconColor)" }} />
                <h3 className="mt-3 text-lg font-bold" style={{ color: "var(--titleColor)" }}>{fill(item.title, ctx)}</h3>
                {item.text && (
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--textColor)" }}>{fill(item.text, ctx)}</p>
                )}
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex justify-center">
          <CtaButton label={content.ctaLabel} href={content.ctaHref} ctx={ctx} />
        </div>
      </Container>
    </section>
  );
}
