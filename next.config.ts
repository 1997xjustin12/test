// next.config.ts
import type { NextConfig } from "next";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { resolveTheme } from "./src/app/lib/store.js";

// Images moved from public/ to the Media library keep their old addresses:
// each one redirects to its CDN copy — but only once the file is no longer in
// public/. Redirects run before public files, so while a file is still there
// this produces nothing for it and the site serves it exactly as before.
// Source of truth: scripts/media-migration/mapping.json (written by upload.mjs).
// Temporary (307) until MEDIA_REDIRECTS_PERMANENT=1, after the two-week watch.
// See docs/reference/public-images-migration.md §4.6.
const mediaRedirects = (() => {
  try {
    const mapping = JSON.parse(readFileSync(path.join(process.cwd(), "scripts/media-migration/mapping.json"), "utf8"));
    // path-to-regexp treats these as syntax; file names like "Letter S logo@2x.webp" or "(1).webp" need them literal.
    const literal = (p: string) => p.replace(/[()[\]{}?*+:!]/g, "\\$&");
    return Object.entries(mapping as Record<string, { url: string; status: string }>)
      .filter(([file, m]) => m?.status === "ok" && m.url && !existsSync(path.join(process.cwd(), "public", file)))
      .flatMap(([file, m]) => [...new Set([file, encodeURI(file)])].map((source) => ({
        source: literal(source),
        destination: m.url,
        permanent: process.env.MEDIA_REDIRECTS_PERMANENT === "1",
      })));
  } catch {
    return [];
  }
})();

// Brand logos that actually exist, read once at build time and exposed as
// NEXT_PUBLIC_BRAND_LOGOS for brandLogoPath() in lib/helpers.js. Pages used to
// request /images/brand-logo/<slug>.webp for every brand whether or not the
// file was there; Sunstone has none, so its ~200 product pages each rendered a
// broken image (the September SEO audit's 586). Adding a logo file is all it
// takes for it to appear — no list to maintain by hand.
const brandLogos = (() => {
  try {
    return readdirSync(path.join(process.cwd(), "public", "images", "brand-logo"))
      .filter((file) => file.endsWith(".webp"))
      .map((file) => file.slice(0, -".webp".length));
  } catch {
    return [];
  }
})();

// The listing-card fallback images in public/images/nav-item-images, for the
// same reason: a menu card with no feature_image fell back to
// /images/nav-item-images/<slug>.webp whether or not the file existed, and
// that folder only holds "shop-…" category images, so every brand card without
// a feature_image rendered as a broken image (/brands, 8 Dec 2026).
const navItemImages = (() => {
  try {
    return readdirSync(path.join(process.cwd(), "public", "images", "nav-item-images"))
      .filter((file) => file.endsWith(".webp"))
      .map((file) => file.slice(0, -".webp".length));
  } catch {
    return [];
  }
})();

// The images the Favicon & Logo admin offers as one-click choices: every image
// in public/favicon and public/logo, listed at build time for the same reason
// as brandLogos above — on Vercel, public/ is served from the CDN and is not on
// the function's filesystem, so the admin page cannot list it at runtime.
// Dropping a file in either folder and deploying is all it takes to offer it.
const publicImages = (folder: string) => {
  try {
    return readdirSync(path.join(process.cwd(), "public", folder))
      .filter((file) => /\.(ico|png|webp|svg|jpe?g|gif)$/i.test(file))
      .sort((a, b) => a.localeCompare(b))
      .map((file) => `/${folder}/${encodeURIComponent(file)}`);
  } catch {
    return [];
  }
};

// Which brand's fonts to compile in. next/font preloads every family declared
// in a module that reaches the page, so the three brands' families sharing one
// module made every page preload 8 font files (202KB at high priority) for the
// two or three a brand renders — on mobile they starved the render-blocking
// stylesheet and held first paint at 2.07s. "brand-fonts" resolves to one
// brand's module, and nothing else resolves that specifier: a build with this
// alias missing fails rather than shipping no fonts.
//
// The brand comes from lib/store.js — the same resolveTheme() the app runs, not
// a second copy of the rules. A copy lived here and got them wrong twice over:
// it accepted STORE_REDIS_PREFIX as a brand (store.js refuses to, because the
// brands can share one Redis namespace) and it had no domain fallback. On a
// deployment identified by NEXT_PUBLIC_STORE_DOMAIN alone, this file answered
// "solana" while the app answered "bbq", and the layout's guard failed the
// build: `Font bundle is for "solana" but this build is "bbq"`. That is the
// guard working, but the disagreement should not have been possible.
//
// store.js reads nothing but process.env, so it imports cleanly here.
const storeTheme = resolveTheme();

// eslint-disable-next-line @typescript-eslint/no-require-imports
const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
  analyzerMode: "static",
  openAnalyzer: false,
});

// 1. Define all necessary external hostnames once
const imageDomains = [
  "cdn11.bigcommerce.com",
  "onsite-cdn.sfo3.cdn.digitaloceanspaces.com",
  "bbq-spaces.sfo3.digitaloceanspaces.com",
  "cdn.shopify.com",
  "bbq-spaces.sfo3.cdn.digitaloceanspaces.com",
  "rapidscansecure.com", // CompliAssure site seal (atom/SiteSeal.jsx)
];

// 2. Define all external hosts your application fetches/connects to (client-side)
//
// The Solana backend and Elasticsearch entries are belt-and-braces: both are
// reached only from server code (NEXT_SOLANA_BACKEND_URL and NEXT_ES_URL carry
// no NEXT_PUBLIC_ prefix, so the browser never sees them and connect-src does
// not apply). They are kept, and kept current, so that a future client-side
// call is not blocked by a stale allowlist.
const connectDomains = [
  "https://be-admin.solanabbqgrills.com", // Solana backend
  "https://*.zoho.com", // Zoho SalesIQ
  "https://*.zohopublic.com", // Zoho SalesIQ (EU/IN/AU)
  "https://*.zohocdn.com", // Zoho SalesIQ CDN
  "wss://*.zoho.com", // Zoho SalesIQ WebSocket
  "wss://*.zohopublic.com", // Zoho SalesIQ WebSocket
  "https://loyal-sloth-59774.upstash.io",
  "https://api.iconify.design", // icons
  "https://r2.leadsy.ai", // Required for the new script
  "https://wvbknd.leadsy.ai",
  "https://api.iconify.design",
  "https://tag.trovo-tag.com",
  "https://api.zippopotam.us",
  "https://www.google.com", // reCAPTCHA
  "https://www.gstatic.com", // reCAPTCHA
  "https://elasticsearch.solanabbqgrills.com", // ES
];

const styleSrcDomains = ["https://*.zohocdn.com"];

// Origins allowed to embed this app in an iframe.
//
// This used to be opt-in: unset meant no frame-ancestors directive at all, so
// embedding stayed open to anyone. That was for the Django admin's store-page
// configurator, which is no longer in use (confirmed 8 Sep 2026), and secsuite
// run 41 flagged the open default as a clickjacking risk.
//
// The default is now 'none' — nothing may frame the storefront. Setting
//   _NEXT_ADMIN_FRAME_ANCESTORS="https://be-admin.solanabbqgrills.com"
// reopens it to 'self' plus those origins, should an embedding integration
// ever come back.
//
// Note this constrains who may frame *us*. Embedding others — reCAPTCHA,
// brand videos — is frame-src, which is untouched.
const adminFrameAncestors = (process.env._NEXT_ADMIN_FRAME_ANCESTORS || "")
  .split(/\s+/)
  .filter(Boolean);

/** True when embedding is deliberately reopened; drives both CSP and X-Frame-Options. */
const framingAllowed = adminFrameAncestors.length > 0;

const frameSrcDomains = [
  "https://tag.trovo-tag.com",
  "https://www.google.com", // reCAPTCHA
  "https://www.gstatic.com", // reCAPTCHA frames
  "https://*.zoho.com", // Zoho SalesIQ widget iframe
  "https://*.zohopublic.com", // Zoho SalesIQ widget iframe
];

// Hosts that serve the Get landing page: get.<anything>. Matched against the
// hostname, without the port.
const GET_HOST = "get\\..+";

const config: NextConfig = {
  compress: true,
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_BRAND_LOGOS: brandLogos.join(","),
    NEXT_PUBLIC_NAV_ITEM_IMAGES: navItemImages.join(","),
    // Read by admin/favicon-and-logo/page.jsx. Comma-joined; file names are
    // URI-encoded, so a comma in one cannot split the list.
    BRANDING_FAVICON_OPTIONS: publicImages("favicon").join(","),
    BRANDING_LOGO_OPTIONS: publicImages("logo").join(","),
  },
  turbopack: {
    resolveAlias: {
      "brand-fonts": `./src/app/fonts/${storeTheme}.js`,
    },
  },
  experimental: {
    // Media library uploads (lib/media-actions.js) send one file per Server
    // Action call, up to 4 MB. The default 1 MB body limit would refuse most
    // photos; Vercel caps request bodies at 4.5 MB whatever this says.
    serverActions: { bodySizeLimit: "4.5mb" },
    optimizeCss: true,
    optimizePackageImports: [
      "@heroicons/react",
      "lucide-react",
      "@headlessui/react",
      "@iconify/react",
    ],
  },
  images: {
    // Serve AVIF first (smallest), fall back to WebP
    formats: ["image/avif", "image/webp"],
    // Next 16 restricts `quality` to this list and silently coerces anything
    // else to 75. Without it, the existing quality={40} on the category cards
    // was being ignored — and the hand-built `&q=40` preload URLs in
    // (home)/page.jsx no longer matched what <Image> actually requested, so the
    // preload was wasted and the browser downloaded each card image twice.
    qualities: [40, 50, 60, 75],
    // Cache optimized images for 24 h at the edge
    minimumCacheTTL: 86400,
    // Explicit breakpoints so Next.js generates the right srcset for mobile
    deviceSizes: [375, 512, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      { protocol: "https", hostname: "cdn11.bigcommerce.com" },
      {
        protocol: "https",
        hostname: "onsite-cdn.sfo3.cdn.digitaloceanspaces.com",
      },
      { protocol: "https", hostname: "bbq-spaces.sfo3.digitaloceanspaces.com" },
      { protocol: "https", hostname: "cdn.shopify.com" },
      {
        protocol: "https",
        hostname: "bbq-spaces.sfo3.cdn.digitaloceanspaces.com",
      },
    ],
  },

  async headers() {
    const CSP = `
      default-src 'self';
      
      script-src 'self' 'unsafe-eval' 'unsafe-inline' https://r2.leadsy.ai https://tag.trovo-tag.com https://www.google.com https://www.gstatic.com https://static.cloudflareinsights.com https://*.zoho.com https://*.zohopublic.com https://*.zohocdn.com;
      
      style-src 'self' 'unsafe-inline' ${styleSrcDomains.join(" ")};

      img-src 'self' data: blob: ${imageDomains
        .map((d) => `https://${d}`)
        .join(" ")} https://*.zoho.com https://*.zohopublic.com https://*.zohocdn.com;

      font-src 'self' data: https://*.zohocdn.com;

      connect-src 'self' ${connectDomains.join(" ")};

      frame-src 'self' ${frameSrcDomains.join(" ")};
      frame-ancestors ${framingAllowed ? `'self' ${adminFrameAncestors.join(" ")}` : "'none'"};
    `;

    return [
      {
        // Baseline security headers, on every response including static assets.
        //
        // Added 8 Sep 2026 after secsuite run 41 flagged both as missing on the
        // live storefront. Neither takes an argument that could break a page —
        // they constrain how the browser treats a response we already control.
        //
        // HSTS is deliberately absent here: the platform already sends
        // `Strict-Transport-Security: max-age=63072000`, and a second, weaker
        // value emitted by the app would be the one browsers see on any route
        // this matched first.
        source: "/:path*",
        headers: [
          {
            // Stops the browser second-guessing a declared Content-Type. Without
            // it, a file we serve as text/plain can be sniffed as HTML or
            // JavaScript and executed — the whole point of the header is that
            // our Content-Type is the final word.
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            // Full URL to our own origin, origin-only when crossing to HTTPS,
            // nothing at all when downgrading to HTTP. Keeps product paths and
            // any query string out of third-party Referer logs while leaving
            // internal analytics intact. This is also the modern browser
            // default; sending it explicitly means we do not depend on that.
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          // Legacy counterpart to frame-ancestors, for browsers that predate
          // CSP Level 2. Where both are understood the CSP directive wins, so
          // these must not contradict each other — hence the shared flag rather
          // than two independent conditions. Omitted entirely when embedding is
          // deliberately reopened, because X-Frame-Options has no allowlist:
          // it could only say DENY or SAMEORIGIN, and either would block the
          // cross-origin embed that frame-ancestors was just told to permit.
          ...(framingAllowed
            ? []
            : [{ key: "X-Frame-Options", value: "DENY" }]),
        ],
      },
      {
        source: "/",
        headers: [
          {
            key: "Content-Security-Policy",
            value: CSP.replace(/\s+/g, " ").trim(),
          },
        ],
      },
      {
        // Static assets — cache long term
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // All other pages — CSP only, no HTML caching
        source: "/((?!_next).*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: CSP.replace(/\s+/g, " ").trim(),
          },
        ],
      },
      {
        // The guest order page shows one person's orders and address to
        // whoever holds the link. Last in this list so its Referrer-Policy
        // replaces the site-wide one above: nothing on the page — a tracking
        // link, the payment link — tells the next site where the visitor came
        // from. Never indexed, never cached by the CDN or the browser.
        // See docs/reference/guest-order-page.md.
        source: "/order-status/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        source: "/order-status",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      {
        // Zoho's return page for the Professional Program form. It loads in
        // the form's hidden frame on our own pages, so it alone may be framed
        // — by this origin only. Last in this list so it replaces the
        // site-wide DENY / frame-ancestors 'none' above. The page is an empty
        // document, so its CSP needs nothing else.
        // See lib/contractor-program-form.js.
        source: "/api/contractor-program/done",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'self'" },
        ],
      },
      // The Get landing page is never indexed: here, in its metadata, and in
      // robots.txt. On a get.* host every response says so, whatever the path.
      { source: "/get", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      { source: "/get/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] },
      {
        source: "/:path*",
        has: [{ type: "host", value: GET_HOST }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
    ];
  },

  // get.<brand domain> serves the Get landing page (app/(get)/get) at its root,
  // and a robots.txt that keeps every crawler out. The subdomain is added to
  // each brand's Vercel project as a domain; nothing else is needed.
  async redirects() {
    return mediaRedirects;
  },

  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: [{ type: "host", value: GET_HOST }], destination: "/get" },
        { source: "/robots.txt", has: [{ type: "host", value: GET_HOST }], destination: "/api/get-page/robots" },
      ],
    };
  },
};

export default withBundleAnalyzer(config);
