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

import { emailLogos } from "../assets/logo";
import { layoutLabels } from "../copy";
import { color, font, googleFontsHref, headStyles, text } from "./theme";

const dictionaries = { en, es } as const;

/** Absolute site URL for a localized page (email links must be absolute). */
export function siteLink(locale: Locale, page: Parameters<typeof localePath>[1]) {
  return `${siteUrl}${localePath(locale, page)}`;
}

/** Image sources for the light and dark header logos. */
export interface LogoSources {
  light: string;
  dark: string;
}

/**
 * Shared email shell, laid out like the website: white header with the logo,
 * a navy interior-page hero (eyebrow + serif heading), white content, and a
 * navy footer with the practice's contact details and office hours.
 *
 * Built from React Email table primitives with inline styles as the baseline
 * for every client. `em-*` classes layer on progressive enhancement from
 * `headStyles`: a single-column layout under 520px, and a dark palette for
 * clients that honor `prefers-color-scheme` (see `theme.ts`). `locale` sets
 * the document language and picks the footer copy. `logo` holds hosted URLs
 * in production or `cid:` references for local development (`src/lib/email.ts`).
 */
export function EmailLayout({
  locale,
  preview,
  eyebrow,
  heading,
  intro,
  logo,
  children,
}: {
  locale: Locale;
  preview: string;
  eyebrow: string;
  heading: string;
  intro?: string;
  logo: LogoSources;
  children: ReactNode;
}) {
  const labels = layoutLabels[locale];
  const dict = dictionaries[locale];

  return (
    <Html lang={locale} dir="ltr">
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <meta name="x-apple-disable-message-reformatting" />
        <meta name="format-detection" content="telephone=no, address=no, email=no" />
        <link href={googleFontsHref} rel="stylesheet" />
        <style>{headStyles.base}</style>
        <style>{headStyles.responsive}</style>
        <style>{headStyles.dark}</style>
        <style>{headStyles.outlookDark}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body style={body} className="em-body">
        <Container style={container} className="em-container">
          {/* Header — matches the site header: logo on white, hairline below. */}
          <Section style={header} className="em-header em-pad">
            <Link href={siteLink(locale, "home")} style={{ display: "inline-block" }}>
              <div className="em-logo-light">
                <Img
                  src={logo.light}
                  width={emailLogos.light.width}
                  height={emailLogos.light.height}
                  alt={practice.name}
                  style={logoImg}
                />
              </div>
              {/* Hidden unless the client applies the dark-mode styles. */}
              <div className="em-logo-dark" style={darkLogoWrap}>
                <Img
                  src={logo.dark}
                  width={emailLogos.dark.width}
                  height={emailLogos.dark.height}
                  alt={practice.name}
                  style={logoImg}
                />
              </div>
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

          <Section style={content} className="em-content em-pad">
            {children}
          </Section>

          {/* Footer — matches the site footer: contact details + office hours. */}
          <Section style={footer} className="em-pad">
            <Text style={footerBrand}>
              Clark <span style={{ color: color.accentOnDark }}>Spine</span>
            </Text>
            <Text style={footerTagline}>{labels.tagline}</Text>

            <Row>
              <Column style={footerColumn} className="em-col" valign="top">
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
                  {labels.fax}: <span style={noWrap}>{practice.fax.display}</span>
                </Text>
                <Text style={{ ...footerText, margin: "0 0 20px" }}>
                  <Link href={practice.mapsUrl} style={footerLink}>
                    {labels.directions}
                  </Link>
                </Text>
              </Column>
              <Column style={footerColumn} className="em-col" valign="top">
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

const logoImg = { border: "0", display: "block", outline: "none" };

// Hidden by default (Gmail and others keep inline display:none); `mso-hide`
// covers Outlook for Windows.
const darkLogoWrap = {
  display: "none",
  maxHeight: "0",
  overflow: "hidden",
  msoHide: "all",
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

const content = { backgroundColor: color.surface, padding: "36px 32px 12px" };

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
