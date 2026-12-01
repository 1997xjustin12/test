import { SchemeStyle, SmartLink, fill, scopeOf } from "../shared";

/** The thin bar above the header. */
export default function AnnouncementSection({ section, ctx }) {
  const text = fill(section.content.text, ctx).trim();
  if (!text) return null;
  const scope = scopeOf(section);
  const inner = <span className="block px-4 py-2 text-center text-xs font-semibold sm:text-sm">{text}</span>;
  return (
    <div className={scope} style={{ background: "var(--background)", color: "var(--textColor)" }}>
      <SchemeStyle scope={scope} appearance={section.appearance} />
      {section.content.href ? (
        <SmartLink href={section.content.href} ctx={ctx} className="block hover:underline">
          {inner}
        </SmartLink>
      ) : (
        inner
      )}
    </div>
  );
}
