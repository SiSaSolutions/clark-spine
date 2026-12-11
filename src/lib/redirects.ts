/**
 * Permanent redirects for retired routes, consumed by `next.config.ts`.
 *
 * The first-party appointment-request form (`/inquiry`) and its thank-you page
 * were replaced by the Aloha online scheduler at `/schedule`. Both old paths go
 * to the neutral scheduling page — never to a confirmation — so an old
 * bookmarked thank-you URL cannot imply that a new request succeeded. The
 * locale segment is preserved and limited to the supported locales.
 *
 * Locale-less `/inquiry` is first prefixed by middleware, then matched here.
 * Relative import (no `@/` alias) because `next.config.ts` loads this file.
 */
export interface PermanentRedirect {
  source: string;
  destination: string;
  permanent: true;
}

export const legacyRedirects: PermanentRedirect[] = [
  {
    source: "/:locale(en|es)/inquiry/thank-you",
    destination: "/:locale/schedule",
    permanent: true,
  },
  {
    source: "/:locale(en|es)/inquiry",
    destination: "/:locale/schedule",
    permanent: true,
  },
];
