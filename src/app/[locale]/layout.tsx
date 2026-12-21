import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { ReviewWaveChat } from "@/components/integrations/ReviewWaveChat";
import { VercelInsights } from "@/components/integrations/VercelInsights";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { JsonLd } from "@/components/seo/JsonLd";
import { deploymentPolicy } from "@/lib/deployment";
import { inter, lora } from "@/lib/fonts";
import { siteUrl } from "@/lib/public-env";
import { getNonce } from "@/lib/security/nonce";
import { isIndexableHost } from "@/lib/seo/indexing";
import { localBusinessJsonLd } from "@/lib/seo/structured-data";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, localeHtmlLang, locales } from "@/i18n/locales";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  // Mirrors the X-Robots-Tag header rule in next.config.ts: only the
  // configured canonical host is indexable (src/lib/seo/indexing.ts).
  const indexable = isIndexableHost((await headers()).get("host"));
  return {
    metadataBase: new URL(siteUrl),
    ...(indexable ? {} : { robots: { index: false } }),
    title: {
      default: dict.meta.defaultTitle,
      template: `%s · ${dict.meta.siteName}`,
    },
    description: dict.meta.defaultDescription,
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = await getDictionary(locale);
  // Read the nonce to opt this route into per-request dynamic rendering, which
  // is required for the middleware's per-request CSP nonce to reach Next's own
  // script tags in production. It is also attached to the vendor chat loader.
  // (JSON-LD itself no longer needs the nonce.)
  const nonce = await getNonce();
  const policy = deploymentPolicy();

  return (
    // data-scroll-behavior: globals.css sets `scroll-behavior: smooth` for
    // in-page links; this tells Next.js to suspend it during route changes so
    // a new page starts at the top instantly instead of scrolling there.
    <html
      lang={localeHtmlLang[locale]}
      className={`${inter.variable} ${lora.variable}`}
      data-scroll-behavior="smooth"
    >
      <body>
        {/* Without JavaScript, AnimateIn's server-rendered opacity:0 would
            never be lifted; show reveal-on-scroll content statically. */}
        <noscript>
          <style>
            {"[data-animate-in]{opacity:1!important;transform:none!important}"}
          </style>
        </noscript>
        <JsonLd data={localBusinessJsonLd(locale)} />
        <a
          href="#main-content"
          className="focus:bg-brand-900 sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:px-4 focus:py-2 focus:text-white"
        >
          {dict.common.skipToContent}
        </a>
        <div className="flex min-h-dvh flex-col">
          <Header locale={locale} dict={dict} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <Footer locale={locale} dict={dict} />
        </div>
        {/* Live chat reaches the real practice account: production only by
            default (ALOHA_WIDGETS, src/lib/deployment.ts). */}
        {policy.alohaWidgets ? <ReviewWaveChat nonce={nonce} /> : null}
        {/* Cookieless page-view and performance analytics: the /_vercel/
            endpoints exist only on Vercel deployments. */}
        {policy.onVercel ? <VercelInsights /> : null}
      </body>
    </html>
  );
}
