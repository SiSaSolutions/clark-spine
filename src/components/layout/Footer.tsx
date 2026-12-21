import { ArrowRight, Clock, MapPin, Phone } from "lucide-react";
import { Fragment } from "react";

import { Container } from "@/components/ui/Container";
import { practice } from "@/data/practice";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { dayGroupLabel, groupedHours } from "@/lib/hours";
import { localePath, primaryNav } from "@/lib/routes";

/**
 * Site footer, kept compact: practice name and main links on one row, then a
 * contact row between hairlines with phone, fax, email, address, and office hours (days sharing a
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
      <Container className="pt-10 pb-8 lg:pt-12">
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

        {/* Contact row: phone · address · hours between two hairlines. Columns
            are separated by space, not rules, and sized to their content so
            each stays two or three lines. */}
        <div className="mt-6 grid gap-x-12 gap-y-4 border-y border-white/10 py-5 text-sm md:grid-cols-2 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.1fr)_minmax(0,1.4fr)]">
          <div className="flex min-w-0 gap-3">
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
              <a
                href={`mailto:${practice.email}`}
                className="text-brand-200 block break-words hover:text-white"
              >
                <span className="sr-only">{dict.common.email}: </span>
                {practice.email}
              </a>
            </p>
          </div>

          <div className="flex min-w-0 gap-3">
            <MapPin
              aria-hidden="true"
              className="text-brand-300 mt-0.5 size-4 shrink-0"
            />
            <p>
              <span className="sr-only">{dict.common.address}: </span>
              <span className="text-white">
                {address.line1}, {address.line2}
              </span>
              <span className="block">
                <span className="text-brand-200">
                  {address.city}, {address.region} {address.postalCode}
                </span>
                <span aria-hidden="true" className="text-brand-200/60">
                  {" · "}
                </span>
                <a
                  href={practice.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brand-300 inline-flex items-center gap-1 font-medium whitespace-nowrap hover:text-white"
                >
                  {dict.common.getDirections}
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                </a>
              </span>
            </p>
          </div>

          <div className="flex min-w-0 gap-3 md:col-span-2 lg:col-span-1">
            <Clock aria-hidden="true" className="text-brand-300 mt-0.5 size-4 shrink-0" />
            <div className="min-w-0">
              <h2 className="sr-only">{dict.footer.hoursHeading}</h2>
              {/* Days | hours. Split-day hours sit as two spaced ranges on one
                  line (wrapping under each other only on narrow screens), and
                  "Closed" is muted so the open hours stand out. */}
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-0.5 tabular-nums">
                {groupedHours().map((group) => {
                  const label = dayGroupLabel(group.days, dict.footer);
                  const open = group.periods.length > 0 || group.byAppointment;
                  return (
                    <Fragment key={group.days.join("-")}>
                      <dt className="font-medium whitespace-nowrap text-white">
                        {label.short === label.full ? (
                          label.full
                        ) : (
                          <>
                            <span aria-hidden="true">{label.short}</span>
                            {/* select-none: copying the hours yields the visible
                                text only, not both labels run together. */}
                            <span className="sr-only select-none">{label.full}</span>
                          </>
                        )}
                      </dt>
                      <dd
                        className={
                          open ? "flex flex-wrap gap-x-5 text-white" : "text-brand-200"
                        }
                      >
                        {group.periods.length > 0
                          ? group.periods.map((p, i) => (
                              <span key={p.opens} className="whitespace-nowrap">
                                {i > 0 ? <span className="sr-only">, </span> : null}
                                {p.display}
                              </span>
                            ))
                          : group.byAppointment
                            ? dict.common.byAppointment
                            : dict.common.closed}
                      </dd>
                    </Fragment>
                  );
                })}
              </dl>
            </div>
          </div>
        </div>

        {/* Bottom clearance so the last lines can scroll above the fixed
            vendor chat launcher (bottom-right) instead of sitting under it.
            From xl the lines end well left of the launcher, so none is needed. */}
        <div className="text-brand-200 mt-5 space-y-2 pb-20 text-xs xl:pb-0">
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
