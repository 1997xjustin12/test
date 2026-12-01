import { Container, Img, PhoneIcon, SchemeStyle, fill, scopeOf } from "../shared";

/** Logo, a line of text, phone, address and the copyright line. */
export default function FooterSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const logo = content.logo || ctx.logo;
  const phone = fill(content.phone, ctx).trim();
  const tel = phone.replace(/[^\d+]/g, "");
  const address = fill(content.address, ctx).trim();

  return (
    <footer className={`${scope} border-t`} style={{ background: "var(--background)", color: "var(--textColor)", borderColor: "var(--borderColor)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="flex flex-col items-center gap-4 py-10 text-center">
        {logo ? (
          <Img src={logo} alt={ctx.store} className="h-10 w-auto max-w-[200px] object-contain" />
        ) : (
          <span className="text-lg font-bold">{ctx.store}</span>
        )}
        {content.tagline && <p className="max-w-2xl text-sm leading-relaxed">{fill(content.tagline, ctx)}</p>}
        {(phone || address) && (
          <ul className="flex flex-col items-center gap-2 text-sm sm:flex-row sm:gap-6">
            {phone && (
              <li className="flex items-center gap-2">
                <span style={{ color: "var(--iconColor)" }}><PhoneIcon /></span>
                {tel ? <a href={`tel:${tel}`} className="hover:underline">{phone}</a> : phone}
              </li>
            )}
            {address && (
              <li className="flex items-center gap-2">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ color: "var(--iconColor)" }}>
                  <path d="M12 22s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" />
                </svg>
                {address}
              </li>
            )}
          </ul>
        )}
        {content.copyright && (
          <p className="mt-2 w-full border-t pt-5 text-xs opacity-80" style={{ borderColor: "var(--borderColor)" }}>{fill(content.copyright, ctx)}</p>
        )}
      </Container>
    </footer>
  );
}
