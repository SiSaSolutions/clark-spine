import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AnimateIn } from "@/components/ui/AnimateIn";
import { Icon } from "@/components/ui/Icon";
import { Breadcrumbs } from "@/components/sections/Breadcrumbs";
import { CtaBand } from "@/components/sections/CtaBand";
import { FeatureCard } from "@/components/sections/FeatureCard";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { localePath } from "@/lib/routes";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/locales";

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
    page: "services",
    title: dict.services.metaTitle,
    description: dict.services.metaDescription,
    siteName: dict.meta.siteName,
    ogImageAlt: dict.meta.ogImageAlt,
    // The title already carries the short brand ("… | Clark Spine").
    absoluteTitle: true,
  });
}

export default async function ServicesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = await getDictionary(locale);
  const { services } = dict;

  return (
    <>
      <PageHero
        eyebrow={services.heroEyebrow}
        title={services.heroTitle}
        subtitle={services.heroSubtitle}
        breadcrumbs={
          <Breadcrumbs
            tone="dark"
            label={dict.common.breadcrumb}
            items={[
              { label: dict.nav.home, href: localePath(locale, "home") },
              { label: dict.nav.services },
            ]}
          />
        }
      />

      {services.categories.map((category, index) => (
        <Section
          key={category.id}
          id={category.id}
          tone={index % 2 === 1 ? "subtle" : "default"}
          ariaLabelledby={`${category.id}-heading`}
        >
          <SectionHeading
            id={`${category.id}-heading`}
            title={category.title}
            description={category.description}
          />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {category.items.map((item, itemIndex) => (
              <AnimateIn key={item.title} delay={itemIndex * 0.06}>
                <FeatureCard
                  icon={item.icon}
                  title={item.title}
                  body={item.body}
                  conditions={item.conditions}
                  conditionsLabel={services.conditionsLabel}
                  action={
                    // The accident entry leads to the dedicated accident page.
                    item.icon === "car" ? (
                      <Link
                        href={localePath(locale, "autoAccidents")}
                        className={textLinkClass}
                      >
                        {services.accidentLink}
                      </Link>
                    ) : undefined
                  }
                />
              </AnimateIn>
            ))}
          </div>
          {category.id === "diagnostics" ? (
            <p className="text-ink-soft mt-8 max-w-3xl">
              {services.credentialsNote.body}{" "}
              <Link
                href={`${localePath(locale, "about")}#credentials-heading`}
                className={textLinkClass}
              >
                {services.credentialsNote.linkLabel}
              </Link>
            </p>
          ) : null}
        </Section>
      ))}

      <Section tone="subtle" ariaLabelledby="referral-heading">
        <div className="border-line bg-surface shadow-card flex min-w-0 flex-col gap-4 rounded-lg border p-6 sm:flex-row sm:items-start sm:p-8">
          <span className="bg-brand-50 text-brand-600 flex size-12 shrink-0 items-center justify-center rounded-md">
            <Icon name="referral" className="size-6" />
          </span>
          <div className="min-w-0">
            <h2 id="referral-heading" className="text-2xl">
              {services.referral.title}
            </h2>
            <p className="text-ink-soft mt-2">{services.referral.body}</p>
          </div>
        </div>
      </Section>

      <CtaBand
        heading={services.cta.heading}
        body={services.cta.body}
        button={services.cta.button}
        href={localePath(locale, "schedule")}
        callLabel={dict.common.call}
      />
    </>
  );
}

const textLinkClass =
  "text-link hover:text-link-hover inline-flex min-h-11 items-center font-medium underline underline-offset-4";
