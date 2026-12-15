import { Button, Section, Text } from "@react-email/components";

import { practice } from "@/data/practice";
import type { Locale } from "@/i18n/locales";

import { EmailLayout, type EmailImageSources, siteLink } from "./components/EmailLayout";
import { button, color, font, text } from "./components/theme";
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
    soonerHeading: string;
    soonerBody: string;
    callCta: string;
    scheduleCta: string;
    signoff: string;
    practiceName: string;
    emergencyNote: string;
  };
  /** Hosted image URLs, or `cid:` references when the site origin is not public. */
  images: EmailImageSources;
}

/**
 * Sender-facing confirmation that their contact-form message was received. Sets clear,
 * non-clinical expectations and repeats the emergency guidance. Does not imply a
 * doctor–patient relationship. Contains NO submitted content (see
 * `renderConfirmationEmail`): the recipient address is unverified.
 */
export function InquiryConfirmation({ locale, labels, images }: ConfirmationProps) {
  return (
    <EmailLayout
      locale={locale}
      preview={labels.preview}
      eyebrow={labels.eyebrow}
      heading={labels.heading}
      images={images}
    >
      <Text style={text.p}>{labels.greeting},</Text>
      <Text style={text.p}>{labels.body1}</Text>

      <Text style={h2}>{labels.soonerHeading}</Text>
      <Text style={text.p}>{labels.soonerBody}</Text>
      <Section style={{ margin: "0 0 18px" }}>
        <Button href={practice.phone.href} style={button.primary} className="em-btn">
          {fill(labels.callCta, { phone: practice.phone.display })}
        </Button>
        <span className="em-btn-gap" style={{ display: "inline-block", width: "12px" }} />
        <Button
          href={siteLink(locale, "schedule")}
          style={button.outline}
          className="em-btn"
        >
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
