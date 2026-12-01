// robots.txt for get.<brand domain> (rewritten here in next.config.ts): the
// landing page is never crawled or indexed, so the whole host is disallowed.
export const dynamic = "force-static";

export function GET() {
  return new Response("User-agent: *\nDisallow: /\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });
}
