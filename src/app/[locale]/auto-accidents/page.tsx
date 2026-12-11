import type { Metadata } from "next";
import {
  ArrowRight,
  Check,
  ClipboardList,
  IdCard,
  Phone,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AnimateIn } from "@/components/ui/AnimateIn";
import { Breadcrumbs } from "@/components/sections/Breadcrumbs";
import { CtaBand } from "@/components/sections/CtaBand";
import { FeatureCard } from "@/components/sections/FeatureCard";
import { PageHero } from "@/components/sections/PageHero";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Steps } from "@/components/sections/Steps";
import { practice } from "@/data/practice";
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
    page: "autoAccidents",
    title: dict.autoAccidents.metaTitle,
    description: dict.autoAccidents.metaDescription,
    siteName: dict.meta.siteName,
    ogImageAlt: dict.meta.ogImageAlt,
    // The title already carries the short brand ("… | Clark Spine").
    absoluteTitle: true,
  });
}

export default async function AutoAccidentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = await getDictionary(locale);
  const { autoAccidents: aa } = dict;
  const patientCenter = localePath(locale, "patientCenter");
  // Existing first-visit and insurance guidance lives in the Patient Center;
  // patient forms need a full document load (plain anchor, see routes.ts).
  const prepareLinks = [
    { href: `${patientCenter}#bring-heading`, icon: IdCard, document: false },
    { href: localePath(locale, "patientForms"), icon: ClipboardList, document: true },
    { href: `${patientCenter}#insurance-heading`, icon: ShieldCheck, document: false },
  ];
  const [confirmBefore, confirmAfter] = aa.prepare.confirm.split("{phone}");

  return (
    <>
      <PageHero
        eyebrow={aa.heroEyebrow}
        title={aa.heroTitle}
        subtitle={aa.heroSubtitle}
        breadcrumbs={
          <Breadcrumbs
            tone="dark"
            label={dict.common.breadcrumb}
            items={[
              { label: dict.nav.home, href: localePath(locale, "home") },
              { label: dict.nav.autoAccidents },
            ]}
          />
        }
      />

      <Section ariaLabelledby="urgency-heading">
        <SectionHeading
          id="urgency-heading"
          title={aa.urgency.heading}
          description={aa.urgency.subtitle}
        />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {aa.urgency.items.map((item, index) => (
            <AnimateIn key={item.title} delay={index * 0.08}>
              <FeatureCard icon={item.icon} title={item.title} body={item.body} />
            </AnimateIn>
          ))}
        </div>
      </Section>

      <Section tone="subtle" ariaLabelledby="injuries-heading">
        <SectionHeading
          id="injuries-heading"
          title={aa.injuries.heading}
          description={aa.injuries.subtitle}
        />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {aa.injuries.items.map((item) => (
            <FeatureCard
              key={item.title}
              icon={item.icon}
              title={item.title}
              body={item.body}
            />
          ))}
        </div>
      </Section>

      <Section ariaLabelledby="process-heading">
        <SectionHeading id="process-heading" title={aa.process.heading} align="center" />
        <div className="mt-10">
          <Steps steps={aa.process.steps} />
        </div>
      </Section>

      <Section tone="subtle" ariaLabelledby="prepare-heading">
        <SectionHeading
          id="prepare-heading"
          title={aa.prepare.heading}
          description={aa.prepare.subtitle}
        />
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {aa.prepare.items.map((item, index) => {
            const link = prepareLinks[index]!;
            const LinkIcon = link.icon;
            const content = (
              <>
                {item.linkLabel}
                <ArrowRight
                  aria-hidden="true"
                  className="ml-1.5 inline size-4 align-[-0.125em]"
                />
              </>
            );
            return (
              <li
                key={item.title}
                className="border-line bg-surface shadow-card flex min-w-0 flex-col rounded-lg border p-6"
              >
                <span className="bg-brand-50 text-brand-600 inline-flex size-12 items-center justify-center rounded-md">
                  <LinkIcon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-4 text-xl">{item.title}</h3>
                <p className="text-ink-soft mt-2 flex-1">{item.body}</p>
                {link.document ? (
                  <a href={link.href} className={actionLinkClass}>
                    {content}
                  </a>
                ) : (
                  <Link href={link.href} className={actionLinkClass}>
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        <div
          role="note"
          className="border-line bg-surface mt-8 flex items-start gap-3 rounded-md border p-4"
        >
          <Phone aria-hidden="true" className="text-brand-600 mt-0.5 size-5 shrink-0" />
          <p className="text-ink-soft">
            {confirmBefore}
            <a
              href={practice.phone.href}
              className="text-link hover:text-link-hover font-semibold whitespace-nowrap underline underline-offset-4"
            >
              {practice.phone.display}
            </a>
            {confirmAfter}
          </p>
        </div>
      </Section>

      <Section ariaLabelledby="legal-heading">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="min-w-0">
            <SectionHeading id="legal-heading" title={aa.legal.heading} />
            <p className="text-ink-soft mt-4">{aa.legal.body}</p>
            <Link
              href={`${localePath(locale, "about")}#credentials-heading`}
              className={actionLinkClass}
            >
              {aa.legal.credentialsLink}
              <ArrowRight
                aria-hidden="true"
                className="ml-1.5 inline size-4 align-[-0.125em]"
              />
            </Link>
          </div>
          <ul className="grid min-w-0 gap-3 self-center sm:grid-cols-2 lg:grid-cols-1">
            {aa.legal.items.map((item) => (
              <li
                key={item}
                className="border-line bg-surface shadow-card flex min-w-0 items-start gap-3 rounded-md border p-4"
              >
                <Check
                  aria-hidden="true"
                  className="text-brand-600 mt-0.5 size-5 shrink-0"
                />
                <span className="text-ink min-w-0">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <CtaBand
        heading={aa.cta.heading}
        body={aa.cta.body}
        button={aa.cta.button}
        href={localePath(locale, "schedule")}
        callLabel={dict.common.call}
      />
    </>
  );
}

const actionLinkClass =
  // Inline (not flex) so a wrapped label keeps its arrow beside the last word;
  // vertical padding keeps a 44px touch target.
  "text-link hover:text-link-hover mt-4 inline-block py-2.5 font-semibold underline-offset-4 hover:underline";
