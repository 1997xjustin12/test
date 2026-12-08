import Image from "next/image";
import Link from "next/link";
import { BASE_URL } from "@/app/lib/helpers";
import { getSectionBlogs } from "@/app/lib/home-page/blog-posts";

/**
 * The latest posts from OKO's blog, on the home page.
 *
 * OKO's home page had no blog row at all. The design's Blog.jsx was never
 * mounted, and it showed hardcoded placeholder posts besides. This reads the
 * real posts through the same helper the configurable home page uses, so it
 * shows whatever the backend has for this brand and updates with it (cached
 * with the page, busted by the "blogs" tag).
 *
 * Server-rendered, no client JavaScript. Renders nothing if there are no
 * posts, or if the blog can't be read: getBlogs never throws, and an empty
 * row is not worth a heading.
 */
const COUNT = 3;

export default async function LatestBlogs() {
  let posts = [];
  try {
    posts = await getSectionBlogs([], COUNT, "Guides");
  } catch (error) {
    console.error("oko home: latest blogs unavailable:", error?.message || error);
  }
  if (!posts.length) return null;

  return (
    <section id="blog" className="py-16 bg-oko-cream dark:bg-oko-night">
      <div className="max-w-[1260px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="block font-oko-mono text-[11px] font-medium uppercase tracking-[0.14em] text-oko-barn dark:text-oko-barn-light mb-2">
              Learning center
            </span>
            <h2 className="font-oko-display font-semibold text-[27px] leading-[1.2] text-oko-char dark:text-oko-cream">
              Guides, tips &amp; inspiration
            </h2>
          </div>
          <Link
            href={`${BASE_URL}/blogs`}
            prefetch={false}
            className="inline-flex items-center gap-1 self-start sm:self-auto flex-shrink-0 font-inter text-[13px] font-semibold text-oko-sage dark:text-oko-sage-light border-b border-transparent hover:border-oko-sage dark:hover:border-oko-sage-light hover:text-oko-barn dark:hover:text-oko-barn-light transition-colors"
          >
            All articles →
          </Link>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[22px]">
          {posts.map((post) => (
            <li key={post.slug}>
              <Link
                href={`${BASE_URL}/blogs/${post.slug}`}
                prefetch={false}
                className="group flex h-full flex-col bg-white dark:bg-oko-night-2 border border-oko-stone-line dark:border-oko-line-dark rounded-[2px] overflow-hidden"
              >
                <div className="relative h-48 overflow-hidden bg-oko-cream-dim dark:bg-oko-night-3 border-b border-oko-stone-line dark:border-oko-line-dark">
                  <Image
                    src={post.image}
                    alt={post.imageAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-[opacity,transform] duration-300 group-hover:opacity-90 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-col gap-2 p-5">
                  {post.tag && (
                    <p className="font-oko-mono text-[11px] font-medium uppercase tracking-[0.14em] text-oko-barn dark:text-oko-barn-light">
                      {post.tag}
                    </p>
                  )}
                  <h3 className="font-oko-display font-semibold text-[19px] leading-[1.3] text-oko-char dark:text-oko-cream line-clamp-2">
                    {post.title}
                  </h3>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
