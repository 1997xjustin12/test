import { Container, CtaButton, Img, SchemeStyle, SmartLink, fill, scopeOf } from "../shared";

/**
 * Logo, in-page links and the call button. Sticky.
 *
 * The phone menu is a <details> element: it opens and closes without any
 * JavaScript, which keeps this a server component. On wider screens the links
 * sit inline and the menu toggle is hidden.
 */
export default function HeaderSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const logo = content.logo || ctx.logo;
  const links = (content.links ?? []).filter((l) => l?.label);

  const brand = logo ? (
    <Img src={logo} alt={fill(content.logoAlt, ctx)} eager className="h-9 w-auto max-w-[160px] object-contain sm:h-11 sm:max-w-[200px]" />
  ) : (
    <span className="text-lg font-bold" style={{ color: "var(--linkColor)" }}>{ctx.store}</span>
  );

  return (
    <header
      className={`${scope} sticky top-0 z-40 border-b`}
      style={{ background: "var(--background)", borderColor: "var(--borderColor)" }}
    >
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="flex h-16 items-center justify-between gap-4 sm:h-[72px]">
        <a href="#top" className="shrink-0" aria-label={`${ctx.store} — back to top`}>
          {brand}
        </a>

        {links.length > 0 && (
          <nav aria-label="Page sections" className="hidden lg:block">
            <ul className="flex items-center gap-6">
              {links.map((link) => (
                <li key={link.id}>
                  <SmartLink href={link.href} ctx={ctx} className="text-sm font-semibold hover:opacity-70" style={{ color: "var(--linkColor)" }}>
                    {fill(link.label, ctx)}
                  </SmartLink>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <div className="flex items-center gap-2">
          <CtaButton label={content.ctaLabel} href={content.ctaHref} ctx={ctx} className="!px-3 !py-2 text-xs sm:!px-5 sm:text-sm" />
          {links.length > 0 && (
            <details className="group relative lg:hidden">
              <summary
                className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md border [&::-webkit-details-marker]:hidden"
                style={{ borderColor: "var(--borderColor)", color: "var(--linkColor)" }}
                aria-label="Menu"
              >
                <svg className="h-5 w-5 group-open:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
                <svg className="hidden h-5 w-5 group-open:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </summary>
              <nav
                aria-label="Page sections"
                className="absolute right-0 top-12 w-56 rounded-md border p-2 shadow-lg"
                style={{ background: "var(--background)", borderColor: "var(--borderColor)" }}
              >
                <ul className="flex flex-col">
                  {links.map((link) => (
                    <li key={link.id}>
                      <SmartLink href={link.href} ctx={ctx} className="block rounded px-3 py-2.5 text-sm font-semibold hover:opacity-70" style={{ color: "var(--linkColor)" }}>
                        {fill(link.label, ctx)}
                      </SmartLink>
                    </li>
                  ))}
                </ul>
              </nav>
            </details>
          )}
        </div>
      </Container>
    </header>
  );
}
