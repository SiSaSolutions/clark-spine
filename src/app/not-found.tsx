import { headers } from "next/headers";
import Link from "next/link";

import { Logo } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { practice } from "@/data/practice";
import { inter, lora } from "@/lib/fonts";
import { localePath, requiresDocumentNavigation } from "@/lib/routes";
import type { NavKey } from "@/lib/routes";
import { getDictionary } from "@/i18n/dictionaries";
import { localeHtmlLang, toLocale } from "@/i18n/locales";

/**
 * Custom, locale-aware 404. The root layout is a passthrough, so this renders
 * its own <html>/<body>. The active locale comes from the `x-locale` header set
 * by the proxy (src/proxy.ts); content is localized and includes a minimal branded header, a
 * document title, the office phone, and links to the pages patients most often
 * need, so a stale bookmark or mistyped address is not a dead end. Returns an
 * HTTP 404 status.
 */

/** Pages offered on the 404 page, in order. Each key indexes `dict.nav`. */
const helpfulPages: NavKey[] = ["schedule", "autoAccidents", "patientCenter", "contact"];
export default async function NotFound() {
  const locale = toLocale((await headers()).get("x-locale"));
  const dict = await getDictionary(locale);
  const t = dict.notFound;
  const [helpBefore, helpAfter] = t.help.split("{phone}");

  return (
    <html lang={localeHtmlLang[locale]} className={`${inter.variable} ${lora.variable}`}>
      <body>
        {/* React hoists this into <head>; not-found has no page metadata. */}
        <title>{`${t.title} · ${dict.meta.siteName}`}</title>
        <div className="flex min-h-dvh flex-col">
          <header className="border-line bg-surface border-b">
            <Container className="flex h-16 items-center">
              <Logo locale={locale} label={dict.nav.home} />
            </Container>
          </header>
          <main
            id="main-content"
            className="flex flex-1 items-center justify-center px-4 py-20 text-center"
          >
            <div>
              {/* Decorative: the heading below states the error. */}
              <p aria-hidden="true" className="text-brand-500 font-serif text-6xl">
                404
              </p>
              <h1 className="mt-4 text-3xl sm:text-4xl">{t.title}</h1>
              <p className="text-ink-soft mx-auto mt-3 max-w-md">{t.body}</p>
              <ButtonLink href={localePath(locale, "home")} size="lg" className="mt-8">
                {t.cta}
              </ButtonLink>
              <p className="text-ink-soft mx-auto mt-8 max-w-md">
                {helpBefore}
                <a
                  href={practice.phone.href}
                  className="text-link hover:text-link-hover font-semibold whitespace-nowrap underline underline-offset-2"
                >
                  {practice.phone.display}
                </a>
                {helpAfter}
              </p>
              <nav aria-label={t.linksLabel} className="mt-4">
                <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
                  {helpfulPages.map((key) => {
                    const href = localePath(locale, key);
                    const className =
                      "text-link hover:text-link-hover inline-flex min-h-11 items-center font-medium underline underline-offset-2";
                    return (
                      <li key={key}>
                        {requiresDocumentNavigation(href) ? (
                          <a href={href} className={className}>
                            {dict.nav[key]}
                          </a>
                        ) : (
                          <Link href={href} className={className}>
                            {dict.nav[key]}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
