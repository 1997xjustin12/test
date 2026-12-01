import { BASE_URL } from "@/app/lib/helpers";
// Private or transactional paths. No crawler benefits from these, and several
// are user-specific, so they are denied to everyone including AI agents.
// The catalogue API is the one part of /api meant to be found. Allow entries
// are listed before the blanket /api/* disallow because more specific rules win
// — without this carve-out the endpoints exist but every crawler is told not to
// fetch them, which defeats the point of publishing them.
const PUBLIC_API_PATHS = [
  "/api/catalog/",
  "/api/catalog/*",
  "/api/mcp",
];

const PRIVATE_PATHS = [
  "/api/*",
  "/admin/*",
  "/dev/*",
  "/checkout/*",
  "/my-account/*",
  "/login",
  "/register",
  "/logout",
  "/forgot-password",
  "/reset-password/*",
  "/cart",
  "/payment_success",
  "/subscribe",
  "/unsubscribe",
  // The Get landing page (app/(get)/get): never crawled or indexed.
  "/get",
  "/get/*",
];

/**
 * AI crawlers, named explicitly.
 *
 * These were already allowed — by omission, via the `*` rule. Naming them turns
 * an accident into a decision and makes the policy reviewable, because the two
 * kinds of AI crawler have very different business implications:
 *
 *   search    - fetches pages to cite them in AI answers and shopping results.
 *               This is distribution. Blocking it removes the store from those
 *               surfaces entirely.
 *   training  - collects content to train models. No traffic comes back.
 *
 * Several vendors split the two (OAI-SearchBot vs GPTBot, Google-Extended
 * covers Gemini training while Googlebot keeps indexing), so "visible in AI
 * answers but not used for training" is a coherent position if the client wants
 * it. To adopt it, move the `training` entries into DISALLOWED_AI_CRAWLERS.
 *
 * Current policy: allow both, matching the site's existing effective behaviour.
 * See docs/agentic-ai/agentic-ai-readiness.md → "Open decisions".
 */
const AI_CRAWLERS = {
  search: [
    "OAI-SearchBot", // ChatGPT search results
    "ChatGPT-User", // user-initiated ChatGPT browsing
    "PerplexityBot",
    "Perplexity-User",
    "Claude-SearchBot",
    "Claude-User",
    "Applebot", // also powers Siri / Spotlight
    "Amazonbot",
    "Bingbot", // Copilot answers ride on Bing's index
  ],
  training: [
    "GPTBot",
    "ClaudeBot",
    "anthropic-ai",
    "Google-Extended",
    "Applebot-Extended",
    "meta-externalagent",
    "FacebookBot",
    "Bytespider",
    "cohere-ai",
    "Diffbot",
    "Omgilibot",
    "Timpibot",
  ],
};

// Client decision, 11 Aug 2026: allow search, block training.
//
// "Agentic AI friendly" means being visible in AI answers, and that is driven
// entirely by the search crawlers. The training crawlers send no traffic back —
// they consume product photography and copy to train models that may then
// recommend a competitor. Vendors run the two as separate bots precisely so
// this split is possible (OAI-SearchBot vs GPTBot, Googlebot vs
// Google-Extended), so blocking training costs nothing in shopping visibility.
//
// Reversible: move an array, no other change.
const ALLOWED_AI_CRAWLERS = [...AI_CRAWLERS.search];
const DISALLOWED_AI_CRAWLERS = [...AI_CRAWLERS.training];

export default function robots() {
  // No placeholder fallback: pointing crawlers at a sitemap on a domain we do
  // not own is worse than omitting the directive, so an unset base URL simply
  // drops the Sitemap line. See the matching guard in sitemap.js.

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", ...PUBLIC_API_PATHS],
        disallow: PRIVATE_PATHS,
      },
      ...(ALLOWED_AI_CRAWLERS.length
        ? [
            {
              userAgent: ALLOWED_AI_CRAWLERS,
              allow: ["/", ...PUBLIC_API_PATHS],
              disallow: PRIVATE_PATHS,
            },
          ]
        : []),
      ...(DISALLOWED_AI_CRAWLERS.length
        ? [{ userAgent: DISALLOWED_AI_CRAWLERS, disallow: "/" }]
        : []),
    ],
    ...(BASE_URL ? { sitemap: `${BASE_URL}/sitemap.xml` } : {}),
  };
}
