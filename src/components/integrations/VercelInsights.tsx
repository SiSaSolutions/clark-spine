"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

import { pathOnly } from "@/lib/analytics";

/**
 * Cookieless Vercel Web Analytics (page views) and Speed Insights (page-load
 * performance). Rendered only on Vercel deployments (see the locale layout).
 *
 * Both load their script from the site's own origin (`/_vercel/...`) through a
 * script element created by already-trusted code, so the CSP needs no new
 * source: `'strict-dynamic'` covers the script and `connect-src 'self'` the
 * beacons. Only the page path is reported (`pathOnly`). Do not add custom
 * events for form or Aloha widget input.
 */
export function VercelInsights() {
  return (
    <>
      <Analytics beforeSend={pathOnly} />
      <SpeedInsights beforeSend={pathOnly} />
    </>
  );
}
