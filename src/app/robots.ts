import type { MetadataRoute } from "next";
import { headers } from "next/headers";

import { siteUrl } from "@/lib/public-env";
import { isIndexableHost } from "@/lib/seo/indexing";

/**
 * Robots policy.
 *
 * Every host may be crawled, so crawlers can fetch pages and read their
 * `noindex` directives — a blanket `Disallow: /` would hide those directives
 * and still let URLs be indexed from links. Indexing itself is controlled per
 * host by `src/lib/seo/indexing.ts`. Only the canonical host advertises the
 * sitemap. The API is always disallowed.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const rules = [{ userAgent: "*", allow: "/", disallow: ["/api/"] }];
  const host = (await headers()).get("host");

  if (!isIndexableHost(host)) {
    return { rules };
  }

  return { rules, sitemap: `${siteUrl}/sitemap.xml`, host: siteUrl };
}
