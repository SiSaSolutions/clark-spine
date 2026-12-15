import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmbedPageBody } from "@/components/integrations/EmbedPageBody";
import { Breadcrumbs } from "@/components/sections/Breadcrumbs";
import { PageHero } from "@/components/sections/PageHero";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/locales";
import { localePath } from "@/lib/routes";
import { deploymentPolicy } from "@/lib/deployment";
import { getNonce } from "@/lib/security/nonce";
import { buildPageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dict = await getDictionary(locale);
  return buildPageMetadata({
    locale,
    page: "schedule",
    title: dict.schedule.metaTitle,
    description: dict.schedule.metaDescription,
    siteName: dict.meta.siteName,
    ogImageAlt: dict.meta.ogImageAlt,
  });
}

/** Online scheduling: the single placement of the Aloha scheduler embed. */
export default async function SchedulePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = await getDictionary(locale);
  const schedule = dict.schedule;
  const nonce = await getNonce();

  return (
    <>
      <PageHero
        eyebrow={schedule.heroEyebrow}
        title={schedule.heroTitle}
        subtitle={schedule.heroSubtitle}
        breadcrumbs={
          <Breadcrumbs
            tone="dark"
            label={dict.common.breadcrumb}
            items={[
              { label: dict.nav.home, href: localePath(locale, "home") },
              { label: dict.nav.schedule },
            ]}
          />
        }
      />
      <EmbedPageBody
        widget="scheduler"
        nonce={nonce}
        enabled={deploymentPolicy().alohaWidgets}
        copy={schedule}
        callLabel={dict.common.call}
        emergencyNotice={schedule.emergencyNotice}
      />
    </>
  );
}
