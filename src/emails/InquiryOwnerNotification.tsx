import { Button, Column, Link, Row, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

import type { Locale } from "@/i18n/locales";
import { siteUrl } from "@/lib/public-env";
import { formatUsPhone } from "@/lib/utils";

import { emailLogo } from "./assets/logo";
import { EmailLayout } from "./components/EmailLayout";
import { button, card, color, font, text } from "./components/theme";
import { fill, ownerLabels } from "./copy";

export interface OwnerNotificationProps {
  /** Language the email itself is written in (the office's language). */
  locale: Locale;
  /** Language of the site the visitor wrote from, shown so staff reply in kind. */
  submittedLocale: Locale;
  labels: {
    preview: string;
    eyebrow: string;
    heading: string;
    headingFrom: string;
    intro: string;
    details: string;
    name: string;
    email: string;
    phone: string;
    subject: string;
    language: string;
    languageNames: Record<Locale, string>;
    message: string;
    replyCta: string;
    callCta: string;
    replySubject: string;
    requestId: string;
    notProvided: string;
  };
  data: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  };
  requestId: string;
  /** Hosted logo URL, or `cid:` reference when the site origin is not public. */
  logoSrc: string;
}

/**
 * Owner-facing notification for a new inquiry. All user-provided values are
 * rendered as React text nodes (auto-escaped); the reply-to header is set by the
 * sender, not embedded here. `email` and `phone` are schema-validated (no CR/LF,
 * digits only), so they are safe in `mailto:`/`tel:` links.
 */
export function InquiryOwnerNotification({
  locale,
  submittedLocale,
  labels,
  data,
  requestId,
  logoSrc,
}: OwnerNotificationProps) {
  const fullName = `${data.firstName} ${data.lastName}`;
  const phoneDisplay = formatUsPhone(data.phone);
  const phoneDigits = data.phone.replace(/\D/g, "");
  const telHref =
    phoneDigits.length === 10 ? `tel:+1${phoneDigits}` : `tel:${phoneDigits}`;
  const mailtoHref = `mailto:${data.email}?subject=${encodeURIComponent(labels.replySubject)}`;

  const rows: [string, ReactNode][] = [
    [labels.name, fullName],
    [
      labels.email,
      <Link key="email" href={mailtoHref} style={link}>
        {data.email}
      </Link>,
    ],
    [
      labels.phone,
      <Link key="phone" href={telHref} style={link}>
        {phoneDisplay}
      </Link>,
    ],
    [labels.subject, data.subject || labels.notProvided],
    [labels.language, labels.languageNames[submittedLocale]],
  ];

  return (
    <EmailLayout
      locale={locale}
      preview={labels.preview}
      eyebrow={labels.eyebrow}
      heading={fill(labels.headingFrom, { name: fullName })}
      intro={labels.intro}
      logoSrc={logoSrc}
    >
      <Section style={detailsCard}>
        <Text style={text.cardLabel}>{labels.details}</Text>
        {rows.map(([label, value]) => (
          <Row key={label} style={detailRow}>
            <Column style={detailLabel} valign="top">
              {label}
            </Column>
            <Column style={detailValue} valign="top">
              {value}
            </Column>
          </Row>
        ))}
      </Section>

      <Section style={card}>
        <Text style={text.cardLabel}>{labels.message}</Text>
        <Text style={message}>{data.message}</Text>
      </Section>

      <Section style={{ margin: "0 0 28px" }}>
        <Button href={mailtoHref} style={button.primary}>
          {labels.replyCta}
        </Button>
        <span style={{ display: "inline-block", width: "12px" }} />
        <Button href={telHref} style={button.outline}>
          {fill(labels.callCta, { phone: phoneDisplay })}
        </Button>
      </Section>

      <Text style={{ ...text.small, margin: "0 0 24px" }}>
        {labels.requestId}: {requestId}
      </Text>
    </EmailLayout>
  );
}

const detailsCard = {
  backgroundColor: color.surface,
  border: `1px solid ${color.line}`,
  borderRadius: "10px",
  margin: "0 0 20px",
  padding: "20px",
};

const detailRow = { borderTop: `1px solid ${color.line}` };

const detailLabel = {
  color: color.muted,
  fontFamily: font.sans,
  fontSize: "14px",
  fontWeight: 600,
  lineHeight: "22px",
  padding: "10px 12px 10px 0",
  width: "110px",
};

const detailValue = {
  color: color.ink,
  fontFamily: font.sans,
  fontSize: "15px",
  lineHeight: "22px",
  padding: "10px 0",
  wordBreak: "break-word" as const,
};

const link = { color: color.link, textDecoration: "underline" };

const message = {
  color: color.ink,
  fontFamily: font.sans,
  fontSize: "15px",
  lineHeight: "24px",
  margin: "0",
  whiteSpace: "pre-wrap" as const,
};

/** Sample data for the React Email preview (`npm run email:dev`). */
InquiryOwnerNotification.PreviewProps = {
  locale: "en",
  submittedLocale: "es",
  labels: ownerLabels.en,
  data: {
    firstName: "Maria",
    lastName: "Lopez",
    email: "maria@example.com",
    phone: "9085551234",
    subject: "Auto accident",
    message:
      "Hola, tuve un accidente de auto la semana pasada y me duele el cuello.\n¿Tienen citas el viernes?",
  },
  requestId: "preview-request-id",
  logoSrc: `${siteUrl}${emailLogo.path}`,
} satisfies OwnerNotificationProps;

export default InquiryOwnerNotification;
