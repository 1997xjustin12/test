import Link from "next/link";
import { THEME_COLOR, classifyHref } from "@/app/lib/home-page/sections";

/**
 * Shared pieces for the Get page sections. All server-side: the page ships no
 * JavaScript of its own (the FAQ and the phone menu are <details>, the review
 * row scrolls with CSS).
 */

/** Fills {store}, {phone} and {year} in configured text. */
export function fill(text, ctx) {
  return String(text ?? "")
    .replace(/\{store\}/gi, ctx.store || "")
    .replace(/\{phone\}/gi, ctx.phone || "")
    .replace(/\{year\}/gi, String(ctx.year));
}

/**
 * A configured link, made safe to render: tel: links are reduced to digits
 * (tel:(888) 538-5075 dials as tel:+18885385075 would), #anchors stay on the
 * page, and anything classifyHref refuses (javascript: and the like) renders as
 * no link at all.
 */
export function resolveHref(raw, ctx) {
  const value = fill(raw, ctx).trim();
  if (!value) return null;
  if (/^#[\w-]+$/.test(value)) return { kind: "anchor", href: value };
  if (/^tel:/i.test(value)) {
    const digits = value.slice(4).replace(/[^\d+]/g, "");
    return digits ? { kind: "protocol", href: `tel:${digits}` } : null;
  }
  const out = classifyHref(value);
  return out.kind === "none" ? null : out;
}

/** <a> or next/link, whichever the address needs. */
export function SmartLink({ href, ctx, children, ...rest }) {
  const target = resolveHref(href, ctx);
  if (!target) return <span {...rest}>{children}</span>;
  if (target.kind === "internal") return <Link href={target.href} prefetch={false} {...rest}>{children}</Link>;
  if (target.kind === "external") return <a href={target.href} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
  return <a href={target.href} {...rest}>{children}</a>;
}

const PhoneIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
  </svg>
);
export { PhoneIcon };

/** The section's call-to-action, coloured by its --ctaBg / --ctaText. */
export function CtaButton({ label, href, ctx, className = "" }) {
  const text = fill(label, ctx).trim();
  if (!text) return null;
  const isCall = /^tel:/i.test(fill(href, ctx).trim());
  return (
    <SmartLink
      href={href}
      ctx={ctx}
      className={`inline-flex items-center justify-center gap-2 rounded-md px-6 py-3 text-sm font-semibold transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}
      style={{ background: "var(--ctaBg)", color: "var(--ctaText)", outlineColor: "var(--ctaBg)" }}
    >
      {isCall && <PhoneIcon />}
      {text}
    </SmartLink>
  );
}

// "theme" is the brand's own colour, set per brand by app/(get)/layout.jsx:
// --gp-brand in light mode, --gp-brand-dark in dark.
const asColor = (value, mode) =>
  !value || value === THEME_COLOR ? (mode === "dark" ? "var(--gp-brand-dark)" : "var(--gp-brand)") : value;

/**
 * Light and dark values for a section, as CSS variables on its root class:
 * --background, --headingColor… one per appearance field. Dark follows the
 * device, and the site's .dark / .light override wins — the same rules the
 * homepage sections use.
 */
export function SchemeStyle({ scope, appearance }) {
  const vars = (mode) =>
    Object.entries(appearance?.[mode] ?? {})
      .map(([key, value]) => `--${key}:${asColor(value, mode)}`)
      .join(";");
  const css =
    `.${scope}{${vars("light")}}` +
    `@media (prefers-color-scheme: dark){.${scope}:not(.light *){${vars("dark")}}}` +
    `.${scope}:is(.dark *){${vars("dark")}}.${scope}:is(.light *){${vars("light")}}`;
  // eslint-disable-next-line react/no-danger
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

/** A class name that is safe to use in CSS for this section. */
export const scopeOf = (section) => `gp-${String(section.id).replace(/[^a-zA-Z0-9_-]/g, "")}`;

/** The section's anchor id, if it has a usable one. */
export const anchorOf = (section) => {
  const value = String(section.content?.anchor ?? "").trim().replace(/^#/, "");
  return /^[A-Za-z][\w-]*$/.test(value) ? value : undefined;
};

/** Text with blank lines as paragraph breaks. */
export function Paragraphs({ text, ctx, className = "" }) {
  return fill(text, ctx)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p, i) => (
      <p key={i} className={className}>
        {p}
      </p>
    ));
}

/**
 * An image from the config: a local path or any https address, so plain <img>
 * rather than next/image (whose allowed hosts are fixed at build). Lazy unless
 * it's the hero's.
 */
export function Img({ src, alt = "", className = "", eager = false, width, height }) {
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}

/** Section heading, coloured by --headingColor. */
export function SectionHeading({ children, className = "" }) {
  if (!children) return null;
  return (
    <h2 className={`text-center text-2xl font-bold leading-tight sm:text-3xl ${className}`} style={{ color: "var(--headingColor)" }}>
      {children}
    </h2>
  );
}

/** Max-width container used by every section. */
export const Container = ({ children, className = "" }) => (
  <div className={`mx-auto w-full max-w-[1200px] px-4 sm:px-6 ${className}`}>{children}</div>
);
