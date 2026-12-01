import Link from "next/link";
import { getGetPage } from "@/app/lib/get-page/store";
import { GET_SECTION_TYPES } from "@/app/lib/get-page/sections";
import { listPickableImages } from "@/app/lib/home-page/store";
import { GetSectionEditor } from "@/app/components/admin/get-page/GetPageEditors";

/** One Get page section's text, links, images and colours. */
export const dynamic = "force-dynamic";

// The Get page uses brand logos, product shots and banners, so its picker
// offers more folders than the homepage's.
const IMAGE_DIRS = [
  "public/images/banner",
  "public/images/categories",
  "public/images/feature",
  "public/images/home",
  "public/images/brand-logo",
  "public/images/logo",
];

export async function generateMetadata({ params }) {
  const { sectionId } = await params;
  const { sections } = await getGetPage();
  const section = sections.find((s) => s.id === sectionId);
  return { title: section ? `${GET_SECTION_TYPES[section.type]?.label ?? "Section"} — Get page` : "Get page section" };
}

export default async function AdminGetPageSection({ params }) {
  const { sectionId } = await params;
  const page = await getGetPage();
  const section = page.sections.find((s) => s.id === sectionId);

  if (!section || !GET_SECTION_TYPES[section.type]) {
    return (
      <div className="container mx-auto flex flex-col gap-4 px-2 pb-16 pt-2">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-white">Section not found</h1>
        <p className="max-w-xl text-sm text-zinc-500 dark:text-zinc-400">
          This section is no longer part of the Get page — it may have been removed, or the address may be mistyped.
        </p>
        <Link
          href="/admin/get-page"
          className="w-fit rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:border-indigo-400 dark:border-white/10 dark:text-zinc-300"
        >
          Back to the Get page
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto flex flex-col gap-5 px-2 pb-16">
      <header className="pt-2">
        <Link href="/admin/get-page" className="text-sm text-zinc-500 underline hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200">
          ← Get page
        </Link>
        <h1 className="mt-2 text-xl font-semibold text-zinc-900 dark:text-white">{GET_SECTION_TYPES[section.type].label}</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">
          Text can use <code>{"{store}"}</code> and <code>{"{phone}"}</code>. Colours have a light and a dark version.
        </p>
      </header>

      <GetSectionEditor
        key={`${section.id}-${page.updatedAt}`}
        section={section}
        siblings={page.sections}
        enabled={page.enabled}
        images={listPickableImages(IMAGE_DIRS)}
        posts={[]}
      />
    </div>
  );
}
