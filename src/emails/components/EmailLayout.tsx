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

import { formattedAddress, practice } from "@/data/practice";
import en from "@/i18n/en";
import es from "@/i18n/es";
import type { Locale } from "@/i18n/locales";
import { siteUrl } from "@/lib/public-env";
import { localePath } from "@/lib/routes";

import { emailLogo } from "../assets/logo";
import { layoutLabels } from "../copy";
import { color, font, googleFontsHref, text } from "./theme";

const dictionaries = { en, es } as const;

/** Absolute site URL for a localized page (email links must be absolute). */
export function siteLink(locale: Locale, page: Parameters<typeof localePath>[1]) {
  return `${siteUrl}${localePath(locale, page)}`;
}

/**
 * Shared email shell, laid out like the website: white header with the logo,
 * a navy interior-page hero (eyebrow + serif heading), white content, and a
 * navy footer with the practice's contact details and office hours.
 *
 * Built from React Email table primitives with inline styles (email clients
 * ignore external CSS). `locale` sets the document language for assistive
 * technology and picks the footer copy. `logoSrc` is a hosted URL in
 * production or a `cid:` reference for local development (see `src/lib/email.ts`).
 */
export function EmailLayout({
  locale,
  preview,
  eyebrow,
  heading,
  intro,
  logoSrc,
  children,
}: {
  locale: Locale;
  preview: string;
  eyebrow: string;
  heading: string;
  intro?: string;
  logoSrc: string;
  children: ReactNode;
}) {
  const labels = layoutLabels[locale];
  const dict = dictionaries[locale];

  return (
    <Html lang={locale} dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <link href={googleFontsHref} rel="stylesheet" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={body}>
        <Container style={container}>
          {/* Header — matches the site header: logo on white, hairline below. */}
          <Section style={header}>
            <Link href={siteLink(locale, "home")} style={{ display: "inline-block" }}>
              <Img
                src={logoSrc}
                width={emailLogo.width}
                height={emailLogo.height}
                alt={practice.name}
                style={{ border: "0", display: "block" }}
              />
            </Link>
          </Section>

          {/* Hero — matches the site's navy interior-page hero. */}
          <Section style={hero}>
            <Text style={{ ...text.eyebrow, color: color.accentOnDark }}>{eyebrow}</Text>
            <Heading as="h1" style={h1}>
              {heading}
            </Heading>
            {intro ? <Text style={heroIntro}>{intro}</Text> : null}
          </Section>

          <Section style={content}>{children}</Section>

          {/* Footer — matches the site footer: contact details + office hours. */}
          <Section style={footer}>
            <Text style={footerBrand}>
              Clark <span style={{ color: color.accentOnDark }}>Spine</span>
            </Text>
            <Text style={footerTagline}>{labels.tagline}</Text>

            <Row>
              <Column style={footerColumn} valign="top">
                <Text style={footerHeading}>{labels.contactHeading}</Text>
                <Text style={footerText}>
                  {practice.address.line1}, {practice.address.line2}
                  <br />
                  {practice.address.city}, {practice.address.region}{" "}
                  {practice.address.postalCode}
                </Text>
                <Text style={footerText}>
                  {labels.phone}:{" "}
                  <Link href={practice.phone.href} style={{ ...footerLink, ...noWrap }}>
                    {practice.phone.display}
                  </Link>
                  <br />
                  {labels.fax}: {practice.fax.display}
                </Text>
                <Text style={footerText}>
                  <Link href={practice.mapsUrl} style={footerLink}>
                    {labels.directions}
                  </Link>
                </Text>
              </Column>
              <Column style={footerColumn} valign="top">
                <Text style={footerHeading}>{labels.hoursHeading}</Text>
                {practice.hours.map((h) => (
                  <Text key={h.day} style={hoursRow}>
                    <span style={{ color: color.brand200 }}>
                      {dict.footer.days[h.day]}
                    </span>
                    <br />
                    {h.periods.length > 0
                      ? h.periods.map((p) => (
                          <span key={p.opens} style={noWrap}>
                            {p.display}
                            <br />
                          </span>
                        ))
                      : h.byAppointment
                        ? dict.common.byAppointment
                        : dict.common.closed}
                  </Text>
                ))}
              </Column>
            </Row>

            <Text style={footerLinks}>
              <Link href={siteLink(locale, "home")} style={footerLink}>
                {labels.website}
              </Link>
              {"  ·  "}
              <Link href={siteLink(locale, "schedule")} style={footerLink}>
                {labels.schedule}
              </Link>
            </Text>
            <Text style={footerNote}>
              {practice.name} · {formattedAddress()}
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
  padding: "24px 0",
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
  padding: "20px 32px",
};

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

const content = { padding: "36px 32px 12px" };

const footer = {
  backgroundColor: color.surfaceDark,
  padding: "32px 32px 28px",
};

const footerBrand = {
  color: "#ffffff",
  fontFamily: font.serif,
  fontSize: "22px",
  fontWeight: 700,
  lineHeight: "28px",
  margin: "0",
};

const footerTagline = {
  color: color.textOnDarkMuted,
  fontFamily: font.sans,
  fontSize: "14px",
  lineHeight: "22px",
  margin: "6px 0 24px",
};

const footerColumn = { paddingRight: "16px", width: "50%" };

const footerHeading = {
  ...text.eyebrow,
  color: "#ffffff",
  fontSize: "12px",
  margin: "0 0 10px",
};

const footerText = {
  color: "#ffffff",
  fontFamily: font.sans,
  fontSize: "14px",
  lineHeight: "22px",
  margin: "0 0 12px",
};

const hoursRow = { ...footerText, margin: "0 0 8px" };

const noWrap = { whiteSpace: "nowrap" as const };

const footerLink = { color: color.accentOnDark, textDecoration: "underline" };

const footerLinks = {
  ...footerText,
  borderTop: "1px solid #0f3a5c",
  margin: "16px 0 12px",
  paddingTop: "20px",
};

const footerNote = {
  color: color.brand200,
  fontFamily: font.sans,
  fontSize: "12px",
  lineHeight: "18px",
  margin: "0",
};
