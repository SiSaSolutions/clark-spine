import type { Locale } from "@/i18n/locales";

/**
 * Centralized, type-safe route definitions. Every internal link is built from
 * these helpers so locale prefixing stays consistent and correct.
 */

export type PageKey =
  | "home"
  | "about"
  | "services"
  | "autoAccidents"
  | "patientCenter"
  | "contact"
  | "schedule"
  | "patientForms"
  | "privacy";

/** Locale-relative path segment for each page (no leading locale). */
const segments: Record<PageKey, string> = {
  home: "",
  about: "about",
  services: "services",
  autoAccidents: "auto-accidents",
  patientCenter: "patient-center",
  contact: "contact",
  schedule: "schedule",
  patientForms: "patient-forms",
  privacy: "privacy",
};

/** Build a locale-prefixed absolute path, e.g. localePath("es", "services") → "/es/services". */
export function localePath(locale: Locale, page: PageKey): string {
  const segment = segments[page];
  return segment ? `/${locale}/${segment}` : `/${locale}`;
}

/** Keys present in `dictionary.nav`. */
export type NavKey =
  | "home"
  | "about"
  | "services"
  | "autoAccidents"
  | "patientCenter"
  | "contact"
  | "schedule";

/** Pages shown in the primary navigation, in order. Each key indexes `dict.nav`. */
export const primaryNav: NavKey[] = [
  "home",
  "about",
  "services",
  "autoAccidents",
  "patientCenter",
  "contact",
];

export type NavVariant = "default" | "featured";

/**
 * Nav items promoted to a featured call-to-action treatment. Auto-accident care
 * is the practice's primary conversion path, so it stays visibly promoted on
 * every page — a tinted, bordered link that outranks its neighbours while
 * staying clearly below the Schedule Appointment button.
 *
 * Declared here so the desktop header, the mobile menu, and anything added
 * later all read the same source instead of testing routes inline.
 */
const featuredNav: NavKey[] = ["autoAccidents"];

export function navVariant(key: NavKey): NavVariant {
  return featuredNav.includes(key) ? "featured" : "default";
}

/** Pages exposed for crawling in the sitemap. */
export const indexablePages: PageKey[] = [
  "home",
  "about",
  "services",
  "autoAccidents",
  "patientCenter",
  "contact",
  "schedule",
  "patientForms",
  "privacy",
];

/**
 * Pages hosting an Aloha (ReviewWave) embed. The vendor loader initializes an
 * embed ID only once per document: after client-side navigation away and
 * back, its cached configuration makes it skip re-rendering. Links to these
 * pages therefore perform a full document navigation (a plain `<a>`), so each
 * visit starts with fresh vendor state. `ReviewWaveEmbed` additionally reloads
 * the document if it is re-mounted in place (e.g. browser back/forward).
 */
export const documentNavigationPages: PageKey[] = ["schedule", "patientForms"];

const documentNavigationPattern = new RegExp(
  `^/[a-z]{2}/(?:${documentNavigationPages
    .map((page) => segments[page])
    .join("|")})(?:[/?#]|$)`,
);

/** True when an internal href must bypass client-side routing. */
export function requiresDocumentNavigation(href: string): boolean {
  return documentNavigationPattern.test(href);
}
