import { Button, Section, Text } from "@react-email/components";

import { practice } from "@/data/practice";
import type { Locale } from "@/i18n/locales";
import { siteUrl } from "@/lib/public-env";

import { emailLogo } from "./assets/logo";
import { EmailLayout, siteLink } from "./components/EmailLayout";
import { button, card, color, font, text } from "./components/theme";
import { confirmationLabels, fill } from "./copy";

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
  /** Hosted logo URL, or `cid:` reference when the site origin is not public. */
  logoSrc: string;
}

/**
 * Sender-facing confirmation that their contact-form message was received. Sets clear,
 * non-clinical expectations and repeats the emergency guidance. Does not imply a
 * doctor–patient relationship. All user-provided values render as React text
 * nodes (auto-escaped).
 */
export function InquiryConfirmation({
  locale,
  labels,
  data,
  logoSrc,
}: ConfirmationProps) {
  return (
    <EmailLayout
      locale={locale}
      preview={labels.preview}
      eyebrow={labels.eyebrow}
      heading={labels.heading}
      logoSrc={logoSrc}
    >
      <Text style={text.p}>
        {labels.greeting} {data.firstName},
      </Text>
      <Text style={text.p}>{labels.body1}</Text>

      <Section style={card}>
        <Text style={text.cardLabel}>{labels.yourMessage}</Text>
        <Text style={message}>{data.message}</Text>
      </Section>

      <Text style={h2}>{labels.soonerHeading}</Text>
      <Text style={text.p}>{labels.soonerBody}</Text>
      <Section style={{ margin: "0 0 28px" }}>
        <Button href={practice.phone.href} style={button.primary}>
          {fill(labels.callCta, { phone: practice.phone.display })}
        </Button>
        <span style={{ display: "inline-block", width: "12px" }} />
        <Button href={siteLink(locale, "schedule")} style={button.outline}>
          {labels.scheduleCta}
        </Button>
      </Section>

      {/* Mirrors the site's EmergencyNotice (icon + text, not color alone). */}
      <Section style={emergency}>
        <Text style={emergencyText}>
          <span style={{ color: color.warning, fontWeight: 700 }}>⚠&nbsp;</span>
          {labels.emergencyNote}
        </Text>
      </Section>

      <Text style={text.p}>
        {labels.signoff}
        <br />
        <strong style={{ fontFamily: font.serif }}>{labels.practiceName}</strong>
      </Text>
      <Text style={{ ...text.small, margin: "0 0 24px" }}>{labels.body2}</Text>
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

/** Sample data for the React Email preview (`npm run email:dev`). */
InquiryConfirmation.PreviewProps = {
  locale: "en",
  labels: confirmationLabels.en,
  data: {
    firstName: "Maria",
    message:
      "Hi, I was in a car accident last week and my neck has been stiff since.\nDo you have availability on Friday?",
  },
  logoSrc: `${siteUrl}${emailLogo.path}`,
} satisfies ConfirmationProps;

export default InquiryConfirmation;
