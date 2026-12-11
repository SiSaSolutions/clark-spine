/**
 * Indexing policy: a request is indexable only when its host equals the host
 * of the configured canonical origin, `NEXT_PUBLIC_SITE_URL`. Every other host
 * — `*.vercel.app` aliases (including a production deployment's alias),
 * previews, localhost — is served with `X-Robots-Tag: noindex` and a robots
 * `noindex` meta tag. With `NEXT_PUBLIC_SITE_URL` unset, nothing is indexable.
 *
 * The request host is used only for this yes/no decision. Public URLs
 * (canonical, hreflang, sitemap, Open Graph, JSON-LD) always come from the
 * configured origin (`siteUrl` in `public-env.ts`), never from the Host header.
 *
 * Imported by `next.config.ts`, so it must use relative imports only.
 */

export const NOINDEX_VALUE = "noindex";

/** Lower-cased hostname of a configured origin, or null when unset/invalid. */
export function configuredSiteHost(
  siteUrl: string | undefined = process.env.NEXT_PUBLIC_SITE_URL,
): string | null {
  if (!siteUrl) return null;
  try {
    const { protocol, hostname } = new URL(siteUrl);
    if (protocol !== "https:" && protocol !== "http:") return null;
    return hostname.toLowerCase() || null;
  } catch {
    return null;
  }
}

/** Hostname from a Host header value: port removed, lower-cased. */
export function normalizeHost(host: string | null | undefined): string | null {
  if (!host) return null;
  const hostname = host.trim().split(":", 1)[0]?.toLowerCase();
  return hostname || null;
}

/** True only when the request host is exactly the configured canonical host. */
export function isIndexableHost(
  requestHost: string | null | undefined,
  siteUrl: string | undefined = process.env.NEXT_PUBLIC_SITE_URL,
): boolean {
  const canonicalHost = configuredSiteHost(siteUrl);
  const host = normalizeHost(requestHost);
  return canonicalHost !== null && host === canonicalHost;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type HeaderRule = {
  source: string;
  missing?: { type: "host"; value: string }[];
  headers: { key: string; value: string }[];
};

/**
 * `next.config.ts` header rule adding `X-Robots-Tag: noindex` to every path
 * (pages, sitemap, images, API) on any host other than the canonical one. Next
 * matches `missing[].value` as an anchored regular expression against the
 * port-less, lower-cased hostname, hence the escaping. Without a configured
 * origin the rule applies to every host.
 */
export function noindexHeaderRule(
  siteUrl: string | undefined = process.env.NEXT_PUBLIC_SITE_URL,
): HeaderRule {
  const canonicalHost = configuredSiteHost(siteUrl);
  return {
    source: "/:path*",
    ...(canonicalHost
      ? { missing: [{ type: "host", value: escapeRegExp(canonicalHost) }] }
      : {}),
    headers: [{ key: "X-Robots-Tag", value: NOINDEX_VALUE }],
  };
}
