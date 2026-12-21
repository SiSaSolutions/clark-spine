/**
 * Permanent redirects for retired routes, consumed by `next.config.ts`.
 *
 * The first-party appointment-request form (`/inquiry`) and its thank-you page
 * were replaced by the Aloha online scheduler at `/schedule`. Both old paths go
 * to the neutral scheduling page — never to a confirmation — so an old
 * bookmarked thank-you URL cannot imply that a new request succeeded. The
 * locale segment is preserved and limited to the supported locales.
 *
 * Locale-less `/inquiry` is first prefixed by the proxy (src/proxy.ts), then matched here.
 * Relative import (no `@/` alias) because `next.config.ts` loads this file.
 *
 * The old Wix site (English only) published the pages in `wixPages`; search
 * engines and bookmarks still hold them. Each maps to the page that replaced
 * it. Locale-less paths go to English, the old site's only language; a path
 * that the proxy already prefixed keeps its locale.
 */
export interface PermanentRedirect {
  source: string;
  destination: string;
  permanent: true;
}

/** Old Wix page slug → replacement route (without locale). */
const wixPages: Record<string, string> = {
  home: "",
  "contact-us": "/contact",
  "about-our-practice": "/about",
  jamesgarabochiropractor: "/about",
  "to-the-patients-of-dr-edward-lubrano": "/about",
};

const wixRedirects: PermanentRedirect[] = Object.entries(wixPages).flatMap(
  ([slug, route]) => [
    { source: `/${slug}`, destination: `/en${route}`, permanent: true },
    {
      source: `/:locale(en|es)/${slug}`,
      destination: `/:locale${route}`,
      permanent: true,
    },
  ],
);

export const legacyRedirects: PermanentRedirect[] = [
  ...wixRedirects,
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
