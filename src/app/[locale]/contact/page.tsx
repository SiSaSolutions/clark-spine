import type { Metadata } from "next";
import {
  ArrowRight,
  CalendarCheck,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  Send,
  SquareParking,
} from "lucide-react";
import { notFound } from "next/navigation";
import type { ComponentType, ReactNode } from "react";

import { InquiryForm } from "@/components/forms/InquiryForm";
import { Breadcrumbs } from "@/components/sections/Breadcrumbs";
import { PageHero } from "@/components/sections/PageHero";
import { PracticeLocationGallery } from "@/components/sections/PracticeLocationGallery";
import { AnimateIn } from "@/components/ui/AnimateIn";
import { ButtonLink } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { practice, formattedAddress } from "@/data/practice";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { localePath } from "@/lib/routes";
import { contactFormSiteKey } from "@/lib/contact-config";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/locales";

type IconComponent = ComponentType<{ className?: string; "aria-hidden"?: boolean }>;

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
    page: "contact",
    title: dict.contact.metaTitle,
    description: dict.contact.metaDescription,
    siteName: dict.meta.siteName,
    ogImageAlt: dict.meta.ogImageAlt,
  });
}

/**
 * Contact page, organized as one journey (it ends on the form and its
 * alternatives, so there is no closing CTA band here):
 *  1. How can we help? — the three ways to reach the office (call, schedule
 *     online, send a message), with the chat as a supplement.
 *  2. Visit the office — office hours first (they lead on phones), then the
 *     map, address, and directions; then the entrance photos.
 *  3. Send us a message — the general contact form with its alternatives.
 */
export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = await getDictionary(locale);
  const { contact, contactForm } = dict;
  const scheduleHref = localePath(locale, "schedule");

  const methods: {
    icon: IconComponent;
    title: string;
    body: string;
    detail?: ReactNode;
    action: ReactNode;
  }[] = [
    {
      icon: Phone,
      title: contact.methods.call.title,
      body: contact.methods.call.body,
      detail: (
        <p className="text-muted mt-3 flex items-center gap-2 text-sm">
          <Printer aria-hidden className="size-4 shrink-0" />
          <span>
            {contact.faxLabel}: {practice.fax.display}
          </span>
        </p>
      ),
      action: (
        <a href={practice.phone.href} className={actionLinkClass}>
          <span className="sr-only">{contact.phoneLabel}: </span>
          {practice.phone.display}
        </a>
      ),
    },
    {
      icon: CalendarCheck,
      title: contact.methods.schedule.title,
      body: contact.methods.schedule.body,
      // Plain anchor: the scheduler page needs a full document load.
      action: (
        <a href={scheduleHref} className={actionLinkClass}>
          {contact.methods.schedule.action}
          <ArrowRight aria-hidden className="size-4" />
        </a>
      ),
    },
    {
      icon: Send,
      title: contact.methods.message.title,
      body: contact.methods.message.body,
      detail: (
        <p className="text-muted mt-3 flex items-center gap-2 text-sm">
          <Mail aria-hidden className="size-4 shrink-0" />
          <span className="min-w-0 break-words">
            {dict.common.email}:{" "}
            <a href={`mailto:${practice.email}`} className="text-link underline">
              {practice.email}
            </a>
          </span>
        </p>
      ),
      action: (
        <a href="#contact-form" className={actionLinkClass}>
          {contact.methods.message.action}
          <ArrowRight aria-hidden className="size-4" />
        </a>
      ),
    },
  ];

  return (
    <>
      <PageHero
        eyebrow={contact.heroEyebrow}
        title={contact.heroTitle}
        subtitle={contact.heroSubtitle}
        breadcrumbs={
          <Breadcrumbs
            tone="dark"
            label={dict.common.breadcrumb}
            items={[
              { label: dict.nav.home, href: localePath(locale, "home") },
              { label: dict.nav.contact },
            ]}
          />
        }
      />

      {/* 1. Ways to reach the office */}
      <Section ariaLabelledby="methods-heading">
        <SectionHeading
          id="methods-heading"
          eyebrow={contact.methods.eyebrow}
          title={contact.methods.heading}
          description={contact.methods.description}
        />
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {methods.map((method, index) => (
            <li key={method.title} className="min-w-0">
              <AnimateIn delay={index * 0.06} className="h-full">
                <div className="border-line bg-surface shadow-card flex h-full min-w-0 flex-col rounded-lg border p-6 sm:p-8">
                  <span className="bg-brand-50 text-brand-600 inline-flex size-12 items-center justify-center rounded-md">
                    <method.icon aria-hidden className="size-6" />
                  </span>
                  <h3 className="mt-4 text-xl">{method.title}</h3>
                  <p className="text-ink-soft mt-2">{method.body}</p>
                  {method.detail}
                  {/* Spacer keeps every card's action row on one baseline. */}
                  <div className="flex-1" />
                  <div className="border-line mt-6 border-t pt-4">{method.action}</div>
                </div>
              </AnimateIn>
            </li>
          ))}
        </ul>
        {/* Chat supplements (does not replace) the office contact methods. */}
        <div
          role="note"
          className="border-line bg-surface-subtle mt-8 flex items-start gap-3 rounded-md border p-4"
        >
          <MessageCircle aria-hidden className="text-brand-600 mt-0.5 size-5 shrink-0" />
          <p className="text-ink-soft text-sm">{contact.chatNote}</p>
        </div>
      </Section>

      {/* 2. Location, hours, and finding the entrance */}
      <Section tone="subtle" ariaLabelledby="visit-heading">
        <SectionHeading
          id="visit-heading"
          eyebrow={contact.visit.eyebrow}
          title={contact.visit.heading}
          description={contact.visit.description}
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-5 lg:items-stretch">
          {/* Office hours */}
          <div className="border-line bg-surface shadow-card min-w-0 rounded-lg border p-6 sm:p-8 lg:col-span-2">
            <h3 className="text-2xl">{contact.hoursHeading}</h3>
            <dl className="divide-line mt-6 divide-y">
              {practice.hours.map((h) => (
                <div
                  key={h.day}
                  className="flex min-w-0 items-center justify-between gap-4 py-3"
                >
                  <dt className="text-ink font-medium">{dict.footer.days[h.day]}</dt>
                  <dd className="min-w-0 text-right">
                    {h.periods.length > 0 ? (
                      h.periods.map((p) => (
                        <span
                          key={p.opens}
                          className="text-ink-soft block whitespace-nowrap"
                        >
                          {p.display}
                        </span>
                      ))
                    ) : h.byAppointment ? (
                      <span className="text-brand-700 bg-brand-50 rounded-full px-2.5 py-0.5 text-sm font-medium">
                        {dict.common.byAppointment}
                      </span>
                    ) : (
                      <span className="text-muted bg-surface-subtle rounded-full px-2.5 py-0.5 text-sm font-medium">
                        {dict.common.closed}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-muted mt-6 text-sm">{contact.hoursNote}</p>
          </div>
          {/* Map + address + directions */}
          <div className="border-line bg-surface shadow-card flex min-w-0 flex-col overflow-hidden rounded-lg border lg:col-span-3">
            {/* Fixed height prevents layout shift; lazy so it never blocks
                first paint. Keyless embed (no API key / paid JS SDK). */}
            <div className="border-line h-56 w-full border-b sm:h-72 lg:h-auto lg:flex-1">
              <iframe
                title={contact.location.mapTitle}
                src={practice.mapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                className="block h-full min-h-56 w-full"
              />
            </div>
            <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex min-w-0 items-start gap-4">
                <IconChip icon={MapPin} />
                <div className="min-w-0">
                  <h3 className="text-muted text-sm font-semibold">
                    {contact.addressLabel}
                  </h3>
                  <p className="text-ink mt-0.5 text-lg">{formattedAddress()}</p>
                  <p className="text-muted mt-1 flex items-center gap-2 text-sm">
                    <SquareParking
                      aria-hidden
                      className="text-brand-600 size-4 shrink-0"
                    />
                    {contact.parkingNote}
                  </p>
                </div>
              </div>
              <ButtonLink
                href={practice.mapsUrl}
                variant="outline"
                size="md"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 self-start sm:self-center"
              >
                <MapPin aria-hidden="true" className="size-4" />
                {contact.directions}
              </ButtonLink>
            </div>
          </div>
        </div>

        {/* Entrance photos */}
        <div className="mt-12 grid gap-6 lg:grid-cols-5 lg:items-center">
          <div className="min-w-0 lg:col-span-3">
            <h3 className="text-2xl">{contact.findingHeading}</h3>
            <p className="text-ink-soft mt-3">{contact.findingIntro}</p>
          </div>
          <div className="w-full max-w-md min-w-0 lg:col-span-2 lg:max-w-none">
            <PracticeLocationGallery
              buildingAlt={contact.buildingImageAlt}
              doorAlt={contact.doorImageAlt}
              buildingLabel={contact.buildingLabel}
              doorLabel={contact.doorLabel}
              buildingHint={contact.buildingHint}
              doorHint={contact.doorHint}
              buildingCaption={contact.buildingCaption}
              doorCaption={contact.doorCaption}
              openPhotoLabel={contact.openPhoto}
              lightboxLabels={contact.lightbox}
            />
          </div>
        </div>
      </Section>

      {/* 3. General contact form (first-party; server route keeps all controls). */}
      <Section
        id="contact-form"
        ariaLabelledby="contact-form-heading"
        className="scroll-mt-20"
      >
        <div className="grid gap-10 lg:grid-cols-5 lg:gap-12">
          <div className="min-w-0 lg:col-span-2">
            <SectionHeading
              id="contact-form-heading"
              eyebrow={contactForm.eyebrow}
              title={contactForm.heading}
              description={contactForm.intro}
            />
            <ul className="mt-8 space-y-5">
              <li className="flex items-start gap-4">
                <IconChip icon={CalendarCheck} />
                <div className="min-w-0">
                  <p className="text-ink font-medium">{contactForm.scheduleHint}</p>
                  {/* Plain anchor: the scheduler page needs a full document load. */}
                  <a href={scheduleHref} className={actionLinkClass}>
                    {contactForm.scheduleLink}
                    <ArrowRight aria-hidden className="size-4" />
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <IconChip icon={Phone} />
                <div className="min-w-0">
                  <p className="text-ink font-medium">{contactForm.callHint}</p>
                  <a href={practice.phone.href} className={actionLinkClass}>
                    <span className="sr-only">{dict.common.call}: </span>
                    {practice.phone.display}
                  </a>
                </div>
              </li>
            </ul>
          </div>

          <div className="border-line bg-surface shadow-card min-w-0 rounded-lg border p-6 sm:p-8 lg:col-span-3">
            <InquiryForm
              locale={locale}
              copy={contactForm}
              siteKey={contactFormSiteKey()}
              phone={practice.phone}
            />
          </div>
        </div>
      </Section>
    </>
  );
}

const actionLinkClass =
  "text-link hover:text-link-hover inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline";

/** Brand-tinted decorative icon chip shared by the address and alternatives. */
function IconChip({ icon: Icon }: { icon: IconComponent }) {
  return (
    <span className="bg-brand-50 text-brand-600 mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-md">
      <Icon aria-hidden className="size-5" />
    </span>
  );
}
