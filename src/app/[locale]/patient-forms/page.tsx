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
    page: "patientForms",
    title: dict.patientForms.metaTitle,
    description: dict.patientForms.metaDescription,
    siteName: dict.meta.siteName,
    ogImageAlt: dict.meta.ogImageAlt,
  });
}

/**
 * Patient forms: the Aloha patient intake embed. Aloha provides all patient
 * paperwork; the site does not host documents or receive form answers.
 */
export default async function PatientFormsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = await getDictionary(locale);
  const forms = dict.patientForms;
  const nonce = await getNonce();

  return (
    <>
      <PageHero
        eyebrow={forms.heroEyebrow}
        title={forms.heroTitle}
        subtitle={forms.heroSubtitle}
        breadcrumbs={
          <Breadcrumbs
            tone="dark"
            label={dict.common.breadcrumb}
            items={[
              { label: dict.nav.home, href: localePath(locale, "home") },
              {
                label: dict.nav.patientCenter,
                href: localePath(locale, "patientCenter"),
              },
              { label: dict.nav.patientForms },
            ]}
          />
        }
      />
      <EmbedPageBody
        widget="intake"
        nonce={nonce}
        enabled={deploymentPolicy().alohaWidgets}
        copy={forms}
        callLabel={dict.common.call}
      />
    </>
  );
}
