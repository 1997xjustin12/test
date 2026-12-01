import "@/app/globals.css";
import { bodyClass } from "brand-fonts";
import { getLogoAndTheme } from "@/app/lib/branding";
import { THEME_COLORS } from "@/app/data/theme-colors";
import { generateMetadata } from "@/app/metadata";

/**
 * The Get page's own root layout: a standalone landing page, so none of the
 * storefront's header, menu, cart, search or chat. Only what the page needs —
 * the brand's fonts, the global CSS and the theme colour that "theme" colours
 * resolve to (the same :root variables the (market) layout sets).
 */

// Favicon and fallback title; the page sets its own title and robots.
export { generateMetadata };

export default async function GetLayout({ children }) {
  const [, color] = await getLogoAndTheme().catch(() => [null, null]);
  const activeTheme = THEME_COLORS[color] ?? THEME_COLORS.orange;
  const themeCSS = `:root{${Object.entries(activeTheme)
    .map(([k, v]) => `--theme-primary-${k}:${v}`)
    .join(";")}}`;

  return (
    <html lang="en">
      <head>
        {/* eslint-disable-next-line react/no-danger */}
        <style dangerouslySetInnerHTML={{ __html: themeCSS }} suppressHydrationWarning />
      </head>
      {/* id="top" is where the header logo's link returns to. */}
      <body id="top" className={`antialiased ${bodyClass} bg-white dark:bg-[#0b0b0c]`}>
        {children}
      </body>
    </html>
  );
}
