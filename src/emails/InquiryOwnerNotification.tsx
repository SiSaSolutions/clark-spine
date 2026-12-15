import { Button, Column, Link, Row, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

import type { Locale } from "@/i18n/locales";
import { formatUsPhone } from "@/lib/utils";

import { EmailLayout, type LogoSources } from "./components/EmailLayout";
import { button, card, color, font, text } from "./components/theme";
import { fill } from "./copy";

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
  /** Hosted logo URLs, or `cid:` references when the site origin is not public. */
  logo: LogoSources;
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
  logo,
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
      <Link key="email" href={mailtoHref} style={link} className="em-link">
        {data.email}
      </Link>,
    ],
    [
      labels.phone,
      <Link key="phone" href={telHref} style={link} className="em-link">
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
      logo={logo}
    >
      <Section style={detailsCard} className="em-card">
        <Text style={text.cardLabel} className="em-muted">
          {labels.details}
        </Text>
        {rows.map(([label, value]) => (
          <Row key={label} style={detailRow} className="em-row">
            <Column style={detailLabel} className="em-detail-label em-muted" valign="top">
              {label}
            </Column>
            <Column style={detailValue} className="em-detail-value em-text" valign="top">
              {value}
            </Column>
          </Row>
        ))}
      </Section>

      <Section style={card} className="em-card">
        <Text style={text.cardLabel} className="em-muted">
          {labels.message}
        </Text>
        <Text style={message} className="em-text">
          {data.message}
        </Text>
      </Section>

      <Section style={{ margin: "0 0 18px" }}>
        <Button
          href={mailtoHref}
          style={button.primary}
          className="em-btn em-btn-primary"
        >
          {labels.replyCta}
        </Button>
        <span className="em-btn-gap" style={{ display: "inline-block", width: "12px" }} />
        <Button href={telHref} style={button.outline} className="em-btn em-btn-outline">
          {fill(labels.callCta, { phone: phoneDisplay })}
        </Button>
      </Section>

      <Text style={{ ...text.small, margin: "0 0 24px" }} className="em-muted">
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
  overflowWrap: "anywhere" as const,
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
  // Long unbroken tokens (claim numbers, URLs) must wrap, not widen the email.
  overflowWrap: "anywhere" as const,
  wordBreak: "break-word" as const,
};
