import { STORE_NAME, STORE_CONTACT } from "@/app/lib/store_constants";
import { getGetPage, SEO_LIMITS } from "@/app/lib/get-page/store";
import GetPageSettings from "@/app/components/admin/get-page/GetPageSettings";
import { GetPageSectionList } from "@/app/components/admin/get-page/GetPageEditors";

/**
 * Get page editor: page settings (SEO, phone, template) and the section list.
 * Store-scoped like the homepage editor: this edits the Get page of whichever
 * brand the admin is running as.
 */
export const dynamic = "force-dynamic";

export const metadata = { title: "Get page editor" };

export default async function AdminGetPage() {
  const page = await getGetPage();

  return (
    <div className="container mx-auto flex flex-col gap-5 px-2 pb-16">
      <header className="pt-2">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-white">Get page</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">
          {STORE_NAME}&apos;s call-first landing page, at <code>/get</code> and at <code>get.</code> plus this site&apos;s
          domain once that domain is added in Vercel. Never indexed. Open a section to edit its text, links, images and
          colours (light and dark). Changes apply to this brand only.
        </p>
        {page.updatedAt && (
          <p className="mt-1 text-xs text-zinc-400 dark:text-zinc-500">Last saved {new Date(page.updatedAt).toLocaleString()}</p>
        )}
      </header>

      <GetPageSettings key={`settings-${page.updatedAt}`} initial={page} limits={SEO_LIMITS} storeContact={STORE_CONTACT || ""} />
      {/* Keyed by the save time so a template rebuild from the settings above
          reloads the list instead of leaving it holding the old sections. */}
      <GetPageSectionList key={`list-${page.updatedAt}`} initial={page} />
    </div>
  );
}
