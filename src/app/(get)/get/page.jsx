import { notFound } from "next/navigation";
import { getGetPage } from "@/app/lib/get-page/store";
import { getLogoAndTheme } from "@/app/lib/branding";
import { STORE_NAME, STORE_CONTACT } from "@/app/lib/store_constants";
import GetPage from "@/app/components/get-page/GetPage";
import { fill } from "@/app/components/get-page/shared";

/**
 * The Get page: a call-first landing page, configured per brand at
 * /admin/get-page and also served at get.<brand domain> (rewrite in
 * next.config.ts).
 *
 * Never indexed: noindex here, an X-Robots-Tag header (next.config.ts), a
 * Disallow in robots.txt, and the subdomain's robots.txt disallows everything.
 *
 * Built once and cached; saving in the admin purges it. Switched off (the
 * default) it answers 404.
 */
export const revalidate = 86400;

async function context(settings) {
  const [logo] = await getLogoAndTheme().catch(() => [null, null]);
  return {
    store: STORE_NAME || "",
    phone: settings?.phone || STORE_CONTACT || "",
    logo: typeof logo === "string" && logo ? logo : "",
    year: new Date().getFullYear(),
  };
}

export async function generateMetadata() {
  const page = await getGetPage();
  const ctx = await context(page.settings);
  const title = fill(page.seo.title, ctx).trim() || STORE_NAME;
  const description = fill(page.seo.description, ctx).trim() || undefined;
  const image = page.seo.ogImage ? [{ url: page.seo.ogImage }] : undefined;
  return {
    title,
    description,
    robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
    openGraph: { title, description, images: image, type: "website" },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image?.map((i) => i.url) },
  };
}

export default async function GetRoute() {
  const page = await getGetPage();
  if (!page.enabled) notFound();
  const ctx = await context(page.settings);
  return <GetPage sections={page.sections} ctx={ctx} />;
}
