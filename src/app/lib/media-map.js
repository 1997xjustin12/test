import MEDIA_MAP from "@/app/data/media-map.json";

/**
 * Where a migrated public/ image lives now.
 *
 * Images are moving from public/ to the Media library (CDN). This answers "the
 * file that used to be at /images/brand-logo/aog.webp is now at <cdn url>" for
 * the paths the code builds at runtime from a slug — brand logos, listing-card
 * images and category images. Every other public/ path is rewritten in place
 * (code by the codemod, Redis by scripts/media-migration/rewrite-redis.mjs).
 * See docs/reference/public-images-migration.md.
 *
 * Fallback: a path that isn't in the map is returned unchanged, so an image
 * that hasn't been migrated (or was held back) keeps loading from public/
 * exactly as before. Rendering never needs the file API or its key — the map
 * is a static file written by scripts/media-migration/upload.mjs.
 *
 * Safe in client and server code: no secrets, and only the slug folders are in
 * it, so it stays a few KB.
 */
export function mediaSrc(path) {
  if (typeof path !== "string" || !path.startsWith("/")) return path;
  return MEDIA_MAP[path] || MEDIA_MAP[safeDecode(path)] || path;
}

/** True when the path has been migrated (it's in the map). */
export const isMigrated = (path) => typeof path === "string" && Boolean(MEDIA_MAP[path] || MEDIA_MAP[safeDecode(path)]);

function safeDecode(path) {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}
