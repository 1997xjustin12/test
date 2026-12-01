import { Container, Paragraphs, SchemeStyle, SectionHeading, anchorOf, fill, scopeOf } from "../shared";

/**
 * Questions that open to show their answer. <details>/<summary> does the
 * opening with no JavaScript, is keyboard accessible, and the answers are in
 * the HTML from the start. The first one starts open, as on the reference.
 */
export default function FaqSection({ section, ctx }) {
  const { content } = section;
  const scope = scopeOf(section);
  const items = (content.items ?? []).filter((i) => i?.question);
  if (!items.length) return null;

  return (
    <section id={anchorOf(section)} className={`${scope} scroll-mt-20`} style={{ background: "var(--background)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      <Container className="max-w-[960px] py-12 sm:py-16">
        <SectionHeading>{fill(content.heading, ctx)}</SectionHeading>
        <div className="mt-8 space-y-2">
          {items.map((item, i) => (
            <details key={item.id} open={i === 0} className="group rounded-md">
              <summary
                className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md px-4 py-3.5 text-sm font-semibold sm:text-base [&::-webkit-details-marker]:hidden"
                style={{ background: "var(--questionBg)", color: "var(--questionText)" }}
              >
                {fill(item.question, ctx)}
                <svg className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              {item.answer && (
                <div className="space-y-3 px-4 py-4 text-sm leading-relaxed" style={{ color: "var(--answerText)" }}>
                  <Paragraphs text={item.answer} ctx={ctx} />
                </div>
              )}
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
