import type { NextConfig } from "next";

import { legacyRedirects } from "./src/lib/redirects";
import { staticSecurityHeaders } from "./src/lib/security/headers";
import { configuredSiteHost, noindexHeaderRule } from "./src/lib/seo/indexing";

// Indexing is host-based (see src/lib/seo/indexing.ts). Without a valid
// NEXT_PUBLIC_SITE_URL every host is served noindex — correct before launch,
// but a production build should say so loudly.
if (process.env.NODE_ENV === "production" && !configuredSiteHost()) {
  console.warn(
    "[clark-spine] NEXT_PUBLIC_SITE_URL is not set to a valid origin: every host " +
      "will be served with X-Robots-Tag: noindex and robots noindex metadata.",
  );
}

/**
 * Optional isolated build output, e.g. `.next-verify` for the local
 * verification build and browser tests, so they never overwrite the `.next`
 * directory of a running `next dev`. Restricted to `.next-<name>`.
 */
const distDir = process.env.NEXT_DIST_DIR?.trim();
if (distDir && !/^\.next-[a-z0-9-]+$/.test(distDir)) {
  throw new Error(
    "NEXT_DIST_DIR must look like .next-<name> (lowercase, digits, hyphens).",
  );
}

const nextConfig: NextConfig = {
  ...(distDir ? { distDir } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  // AGENTS.md is maintained by hand. Stop `next dev` from writing its own
  // managed sections (agent rules, upgrade reminders) into it.
  agentRules: false,
  // Render <title>, description, canonical, hreflang, and robots metadata in
  // the initial <head> for every user agent. Next.js otherwise streams it into
  // <body> for agents outside its "HTML-limited bots" list — including
  // Googlebot, whose documented rules accept rel=canonical only in <head>.
  // Metadata here resolves synchronously, so blocking on it costs no
  // measurable time.
  htmlLimitedBots: /.*/,
  // Fail the production build on type errors rather than shipping them. Lint
  // errors fail it too: `npm run build` runs `npm run lint` before `next build`
  // (Next.js 16 no longer lints during the build).
  typescript: { ignoreBuildErrors: false },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  experimental: {
    agentUpgrade: false,
  },
  async redirects() {
    return legacyRedirects;
  },
  async headers() {
    return [
      {
        // Apply the static, request-independent security headers site-wide.
        // The per-request, nonce-based Content-Security-Policy is set in src/proxy.ts.
        source: "/:path*",
        headers: staticSecurityHeaders(),
      },
      // Any host other than the configured canonical host is noindex.
      noindexHeaderRule(),
    ];
  },
};

export default nextConfig;
