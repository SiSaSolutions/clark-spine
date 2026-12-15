import { Button, Section, Text } from "@react-email/components";

import { practice } from "@/data/practice";
import type { Locale } from "@/i18n/locales";

import { EmailLayout, type LogoSources, siteLink } from "./components/EmailLayout";
import { button, card, color, font, text } from "./components/theme";
import { fill } from "./copy";

export interface ConfirmationProps {
  locale: Locale;
  labels: {
    preview: string;
    eyebrow: string;
    heading: string;
    greeting: string;
    body1: string;
    body2: string;
    yourMessage: string;
    soonerHeading: string;
    soonerBody: string;
    callCta: string;
    scheduleCta: string;
    signoff: string;
    practiceName: string;
    emergencyNote: string;
  };
  data: {
    firstName: string;
    message: string;
  };
  /** Hosted logo URLs, or `cid:` references when the site origin is not public. */
  logo: LogoSources;
}

/**
 * Sender-facing confirmation that their contact-form message was received. Sets clear,
 * non-clinical expectations and repeats the emergency guidance. Does not imply a
 * doctor–patient relationship. All user-provided values render as React text
 * nodes (auto-escaped).
 */
export function InquiryConfirmation({ locale, labels, data, logo }: ConfirmationProps) {
  return (
    <EmailLayout
      locale={locale}
      preview={labels.preview}
      eyebrow={labels.eyebrow}
      heading={labels.heading}
      logo={logo}
    >
      <Text style={text.p} className="em-text">
        {labels.greeting} {data.firstName},
      </Text>
      <Text style={text.p} className="em-text">
        {labels.body1}
      </Text>

      <Section style={card} className="em-card">
        <Text style={text.cardLabel} className="em-muted">
          {labels.yourMessage}
        </Text>
        <Text style={message} className="em-text">
          {data.message}
        </Text>
      </Section>

      <Text style={h2} className="em-h2">
        {labels.soonerHeading}
      </Text>
      <Text style={text.p} className="em-text">
        {labels.soonerBody}
      </Text>
      <Section style={{ margin: "0 0 18px" }}>
        <Button
          href={practice.phone.href}
          style={button.primary}
          className="em-btn em-btn-primary"
        >
          {fill(labels.callCta, { phone: practice.phone.display })}
        </Button>
        <span className="em-btn-gap" style={{ display: "inline-block", width: "12px" }} />
        <Button
          href={siteLink(locale, "schedule")}
          style={button.outline}
          className="em-btn em-btn-outline"
        >
          {labels.scheduleCta}
        </Button>
      </Section>

      {/* Mirrors the site's EmergencyNotice (icon + text, not color alone). */}
      <Section style={emergency} className="em-emergency">
        <Text style={emergencyText} className="em-emergency-text">
          <span style={{ color: color.warning, fontWeight: 700 }}>⚠&nbsp;</span>
          {labels.emergencyNote}
        </Text>
      </Section>

      <Text style={text.p} className="em-text">
        {labels.signoff}
        <br />
        <strong style={{ fontFamily: font.serif }}>{labels.practiceName}</strong>
      </Text>
      <Text style={{ ...text.small, margin: "0 0 24px" }} className="em-muted">
        {labels.body2}
      </Text>
    </EmailLayout>
  );
}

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

const h2 = {
  color: color.brand900,
  fontFamily: font.serif,
  fontSize: "22px",
  fontWeight: 600,
  lineHeight: "30px",
  margin: "8px 0 8px",
};

const emergency = {
  backgroundColor: color.warningBg,
  border: `1px solid ${color.warningBorder}`,
  borderRadius: "10px",
  margin: "0 0 28px",
  padding: "14px 16px",
};

const emergencyText = {
  color: color.ink,
  fontFamily: font.sans,
  fontSize: "14px",
  lineHeight: "22px",
  margin: "0",
};
