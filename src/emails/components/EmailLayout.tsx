import {
  Body,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";

import { practice } from "@/data/practice";
import en from "@/i18n/en";
import es from "@/i18n/es";
import type { Locale } from "@/i18n/locales";
import { dayGroupLabel, groupedHours } from "@/lib/hours";
import { siteUrl } from "@/lib/public-env";
import { localePath } from "@/lib/routes";

import { type EmailImageKey, emailImages } from "../assets/images";
import { layoutLabels } from "../copy";
import { color, font, googleFontsHref, headStyles, text } from "./theme";

const dictionaries = { en, es } as const;

/** Absolute site URL for a localized page (email links must be absolute). */
export function siteLink(locale: Locale, page: Parameters<typeof localePath>[1]) {
  return `${siteUrl}${localePath(locale, page)}`;
}

/** Image `src` per email image: hosted URLs, or `cid:` references locally. */
export type EmailImageSources = Record<EmailImageKey, string>;

/**
 * Shared email shell, laid out like the website: white header with the logo,
 * a navy interior-page hero (eyebrow + serif heading), white content, and a
 * slim navy footer band (contact details + grouped office hours) matching the
 * site footer (`src/components/layout/Footer.tsx`).
 *
 * Built from React Email table primitives with inline styles. The design is
 * light-only (see `headStyles` in `theme.ts` for how it holds up when a mail
 * app force-darkens it); `em-*` classes only drive the single-column layout
 * under 520px. `locale` sets the document language and picks the footer copy.
 */
export function EmailLayout({
  locale,
  preview,
  eyebrow,
  heading,
  intro,
  images,
  children,
}: {
  locale: Locale;
  preview: string;
  eyebrow: string;
  heading: string;
  intro?: string;
  images: EmailImageSources;
  children: ReactNode;
}) {
  const labels = layoutLabels[locale];
  const dict = dictionaries[locale];
  const { address } = practice;

  return (
    <Html lang={locale} dir="ltr">
      <Head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light" />
        <meta name="x-apple-disable-message-reformatting" />
        <meta name="format-detection" content="telephone=no, address=no, email=no" />
        <link href={googleFontsHref} rel="stylesheet" />
        <style>{headStyles.base}</style>
        <style>{headStyles.responsive}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body style={body}>
        <Container style={container}>
          {/* Header — matches the site header: logo on white, hairline below. */}
          <Section style={header} className="em-pad">
            <Link href={siteLink(locale, "home")} style={{ display: "inline-block" }}>
              <Img
                src={images.logo}
                width={emailImages.logo.width}
                height={emailImages.logo.height}
                alt={practice.name}
                style={imgReset}
              />
            </Link>
          </Section>

          {/* Hero — matches the site's navy interior-page hero. */}
          <Section style={hero} className="em-pad">
            <Text style={{ ...text.eyebrow, color: color.accentOnDark }}>{eyebrow}</Text>
            <Heading as="h1" style={h1} className="em-h1">
              {heading}
            </Heading>
            {intro ? <Text style={heroIntro}>{intro}</Text> : null}
          </Section>

          <Section style={content} className="em-pad">
            {children}
          </Section>

          {/* Footer — a slim navy band matching the site footer: contact on
              the left, grouped office hours on the right (stacked on phones). */}
          <Section style={footer} className="em-pad">
            <Row>
              <Column style={footerColLeft} className="em-col" valign="top">
                <Text style={footerBrand}>{practice.name}</Text>
                <Text style={footerText}>
                  {address.line1}, {address.line2}
                  <br />
                  {address.city}, {address.region} {address.postalCode}
                </Text>
                <Text style={{ ...footerText, marginTop: "6px" }}>
                  <Link href={practice.phone.href} style={phoneLink}>
                    {practice.phone.display}
                  </Link>
                  {" · "}
                  <span style={noWrap}>
                    {dict.common.fax} {practice.fax.display}
                  </span>
                  <br />
                  <Link href={`mailto:${practice.email}`} style={phoneLink}>
                    {practice.email}
                  </Link>
                </Text>
              </Column>
              <Column style={footerColRight} className="em-col" valign="top">
                {groupedHours().map((group) => {
                  const label = dayGroupLabel(group.days, dict.footer);
                  return (
                    <Row key={group.days.join("-")}>
                      <Column style={hoursDays} valign="top">
                        {label.short}
                      </Column>
                      <Column style={hoursTimes} valign="top">
                        {group.periods.length > 0
                          ? group.periods.map((p) => (
                              <span key={p.opens} style={{ ...noWrap, display: "block" }}>
                                {p.display}
                              </span>
                            ))
                          : group.byAppointment
                            ? dict.common.byAppointment
                            : dict.common.closed}
                      </Column>
                    </Row>
                  );
                })}
              </Column>
            </Row>

            <Text style={footerMeta}>
              <Link href={siteLink(locale, "home")} style={footerLink}>
                {labels.website}
              </Link>
              {" · "}
              <Link href={siteLink(locale, "schedule")} style={footerLink}>
                {labels.schedule}
              </Link>
              {" · "}
              <Link href={practice.mapsUrl} style={footerLink}>
                {dict.common.getDirections}
              </Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = {
  backgroundColor: color.surfaceSubtle,
  fontFamily: font.sans,
  margin: "0",
  padding: "24px 8px",
  WebkitTextSizeAdjust: "100%",
};

const container = {
  backgroundColor: color.surface,
  border: `1px solid ${color.line}`,
  borderRadius: "16px",
  margin: "0 auto",
  maxWidth: "600px",
  overflow: "hidden",
};

const header = {
  backgroundColor: color.surface,
  borderBottom: `1px solid ${color.line}`,
  padding: "16px 22px",
};

const imgReset = { border: "0", display: "block", outline: "none" };

const hero = {
  backgroundColor: color.surfaceDark,
  padding: "36px 32px 40px",
};

const h1 = {
  color: "#ffffff",
  fontFamily: font.serif,
  fontSize: "32px",
  fontWeight: 600,
  letterSpacing: "-0.01em",
  lineHeight: "40px",
  margin: "12px 0 0",
};

const heroIntro = {
  color: color.textOnDarkMuted,
  fontFamily: font.sans,
  fontSize: "17px",
  lineHeight: "27px",
  margin: "16px 0 0",
};

const content = { backgroundColor: color.surface, padding: "36px 32px 12px" };

const footer = {
  backgroundColor: color.surfaceDark,
  padding: "22px 32px 20px",
};

const footerColLeft = { paddingRight: "16px", width: "50%" };
const footerColRight = { width: "50%" };

const footerBrand = {
  color: "#ffffff",
  fontFamily: font.serif,
  fontSize: "15px",
  fontWeight: 500,
  lineHeight: "22px",
  margin: "0 0 6px",
};

const footerText = {
  color: color.textOnDarkMuted,
  fontFamily: font.sans,
  fontSize: "13px",
  lineHeight: "20px",
  margin: "0",
};

const phoneLink = {
  color: "#ffffff",
  textDecoration: "none",
  whiteSpace: "nowrap" as const,
};

const hoursDays = {
  color: "#ffffff",
  fontFamily: font.sans,
  fontSize: "13px",
  fontWeight: 500,
  lineHeight: "20px",
  padding: "0 12px 6px 0",
  whiteSpace: "nowrap" as const,
};

const hoursTimes = {
  color: color.textOnDarkMuted,
  fontFamily: font.sans,
  fontSize: "13px",
  lineHeight: "20px",
  padding: "0 0 6px",
  textAlign: "right" as const,
};

const noWrap = { whiteSpace: "nowrap" as const };

const footerLink = { color: color.accentOnDark, textDecoration: "underline" };

const footerMeta = {
  borderTop: "1px solid #13304f",
  color: color.brand200,
  fontFamily: font.sans,
  fontSize: "12px",
  lineHeight: "18px",
  margin: "12px 0 0",
  paddingTop: "12px",
};
