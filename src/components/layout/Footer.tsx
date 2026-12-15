import { ArrowRight, Clock, MapPin, Phone } from "lucide-react";

import { Container } from "@/components/ui/Container";
import { practice } from "@/data/practice";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { dayGroupLabel, groupedHours } from "@/lib/hours";
import { localePath, primaryNav } from "@/lib/routes";

/**
 * Site footer, kept compact: practice name and main links on one row, then one
 * outlined strip with phone, address, and office hours (days sharing a
 * schedule grouped into one line), then the disclaimer, copyright, and
 * secondary links. All content is localized; contact data and hours come from
 * the single `practice` source.
 */
export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const year = new Date().getFullYear();
  const mainLinks = [
    ...primaryNav.map((key) => ({ href: localePath(locale, key), label: dict.nav[key] })),
    { href: localePath(locale, "schedule"), label: dict.nav.schedule },
  ];
  const secondaryLinks = [
    { href: localePath(locale, "patientForms"), label: dict.nav.patientForms },
    { href: localePath(locale, "privacy"), label: dict.privacy.navLabel },
  ];
  const { address } = practice;

  return (
    <footer className="border-brand-800 bg-surface-dark text-brand-100 border-t">
      <Container className="py-10 lg:py-12">
        {/* Name + main links */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-baseline lg:justify-between lg:gap-10">
          <div className="min-w-0 shrink-0">
            <p className="font-serif text-xl text-white">{practice.name}</p>
            <p className="text-brand-200 mt-0.5 text-sm">{practice.legalName}</p>
          </div>
          <nav aria-label={dict.footer.quickLinks} className="min-w-0">
            <ul className="flex flex-wrap gap-x-5 gap-y-0 lg:justify-end">
              {mainLinks.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-brand-100 inline-flex min-h-10 items-center text-sm hover:text-white"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Contact row: phone · address · hours, between hairlines with thin
            column dividers (like the home page stats band), no box. */}
        <div className="mt-6 grid border-y border-white/10 text-sm md:grid-cols-2 lg:grid-cols-[auto_auto_1fr]">
          <div className="flex min-w-0 gap-3 py-4 md:pr-6">
            <Phone aria-hidden="true" className="text-brand-300 mt-0.5 size-4 shrink-0" />
            <p>
              <a
                href={practice.phone.href}
                className="hover:text-brand-200 font-medium whitespace-nowrap text-white"
              >
                <span className="sr-only">{dict.common.call}: </span>
                {practice.phone.display}
              </a>
              <span className="text-brand-200 block whitespace-nowrap">
                {dict.common.fax} {practice.fax.display}
              </span>
            </p>
          </div>

          <div className="flex min-w-0 gap-3 border-t border-white/10 py-4 md:border-t-0 md:border-l md:px-6">
            <MapPin
              aria-hidden="true"
              className="text-brand-300 mt-0.5 size-4 shrink-0"
            />
            <p>
              <span className="sr-only">{dict.common.address}: </span>
              <span className="text-white">
                {address.line1}, {address.line2}
                <br />
                {address.city}, {address.region} {address.postalCode}
              </span>
              <a
                href={practice.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-300 mt-1 flex w-fit items-center gap-1 font-medium hover:text-white"
              >
                {dict.common.getDirections}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </a>
            </p>
          </div>

          <div className="flex min-w-0 gap-3 border-t border-white/10 py-4 md:col-span-2 lg:col-span-1 lg:border-t-0 lg:border-l lg:pl-6">
            <Clock aria-hidden="true" className="text-brand-300 mt-0.5 size-4 shrink-0" />
            <div className="min-w-0">
              <h2 className="sr-only">{dict.footer.hoursHeading}</h2>
              <dl className="space-y-1">
                {groupedHours().map((group) => {
                  const label = dayGroupLabel(group.days, dict.footer);
                  return (
                    <div key={group.days.join("-")} className="flex flex-wrap gap-x-2">
                      <dt className="font-medium whitespace-nowrap text-white">
                        <span aria-hidden="true">{label.short}</span>
                        <span className="sr-only">{label.full}</span>
                      </dt>
                      <dd>
                        {group.periods.length > 0
                          ? group.periods.map((p, i) => (
                              <span key={p.opens} className="whitespace-nowrap">
                                {i > 0 ? ", " : ""}
                                {p.display}
                              </span>
                            ))
                          : group.byAppointment
                            ? dict.common.byAppointment
                            : dict.common.closed}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </div>
        </div>

        {/* Bottom clearance so the last lines can scroll above the fixed
            vendor chat launcher (bottom-right) instead of sitting under it. */}
        <div className="text-brand-200 mt-5 space-y-2 pb-20 text-xs">
          <p>{dict.footer.disclaimer}</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              © {year} {practice.name} · {practice.legalName}.{" "}
              {dict.footer.rightsReserved}
            </span>
            {secondaryLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex min-h-8 items-center underline underline-offset-2 hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </p>
        </div>
      </Container>
    </footer>
  );
}
