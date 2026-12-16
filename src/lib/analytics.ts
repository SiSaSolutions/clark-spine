/**
 * Privacy filter for Vercel Web Analytics and Speed Insights.
 *
 * Only the page path is reported. Query strings and fragments are dropped so
 * nothing a link carries (campaign parameters, tokens, anything personal)
 * reaches the analytics provider. The site records page views and page-load
 * performance only — no custom events, and never form or widget input.
 */
export function stripQueryAndHash(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

/** `beforeSend` hook shared by both Vercel components. */
export function pathOnly<T extends { url: string }>(event: T): T {
  return { ...event, url: stripQueryAndHash(event.url) };
}
