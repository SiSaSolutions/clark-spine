import { render } from "@react-email/render";

import { formattedAddress, practice } from "@/data/practice";
import type { Locale } from "@/i18n/locales";
import { formatUsPhone } from "@/lib/utils";

import { type EmailImageKey, emailImages } from "./assets/images";
import { type EmailImageSources, siteLink } from "./components/EmailLayout";
import { confirmationLabels, fill, layoutLabels, ownerLabels } from "./copy";
import { InquiryConfirmation } from "./InquiryConfirmation";
import { InquiryOwnerNotification } from "./InquiryOwnerNotification";

/**
 * Renders the inquiry emails to subject + HTML + plain text. Shared by the
 * send path (`src/lib/email.ts`) and the email QA scripts (`scripts/email/`),
 * so what is previewed and tested is exactly what is sent. No `server-only`
 * import: nothing here touches secrets.
 */

/** Fields both emails need from the validated Contact form submission. */
export interface InquiryEmailData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

export interface InlineAttachment {
  filename: string;
  content: Buffer;
  contentId: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
  attachments?: InlineAttachment[];
}

/**
 * The office reads notifications in English whichever site the visitor used;
 * the notification states the visitor's language so staff can reply in kind.
 */
export const OWNER_LOCALE: Locale = "en";

/** True for an origin mail providers can fetch images from. */
export function isPublicOrigin(origin: string): boolean {
  return (
    /^https:\/\//.test(origin) && !/\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(origin)
  );
}

/**
 * Email image sources (header logo, footer icon chips). A public https origin
 * serves the PNGs from `public/brand/`; otherwise (local development) they
 * travel inline as CID attachments, because providers cannot fetch
 * `localhost` and Gmail blocks `data:` URIs.
 */
export function emailImageSources(origin: string): {
  images: EmailImageSources;
  attachments?: InlineAttachment[];
} {
  const keys = Object.keys(emailImages) as EmailImageKey[];
  if (isPublicOrigin(origin)) {
    return {
      images: Object.fromEntries(
        keys.map((key) => [key, `${origin}${emailImages[key].path}`]),
      ) as EmailImageSources,
    };
  }
  return {
    images: Object.fromEntries(
      keys.map((key) => [key, `cid:clark-spine-${key}`]),
    ) as EmailImageSources,
    attachments: keys.map((key) => ({
      filename: emailImages[key].path.split("/").pop() ?? `${key}.png`,
      content: Buffer.from(emailImages[key].base64, "base64"),
      contentId: `clark-spine-${key}`,
    })),
  };
}

/**
 * Outlook for Windows (Word rendering engine) ignores `max-width`, so the
 * 600px container would stretch to the window. Wrap the body content in a
 * fixed-width table that only Outlook sees (MSO conditional comments).
 */
export function withOutlookWidth(html: string): string {
  return html
    .replace(
      /(<body[^>]*>)/,
      '$1<!--[if mso]><table role="presentation" align="center" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->',
    )
    .replace(/(<\/body>)/, "<!--[if mso]></td></tr></table><![endif]-->$1");
}

export async function renderOwnerEmail({
  data,
  submittedLocale,
  requestId,
  origin,
}: {
  data: InquiryEmailData;
  submittedLocale: Locale;
  requestId: string;
  origin: string;
}): Promise<RenderedEmail> {
  const labels = ownerLabels[OWNER_LOCALE];
  const { images, attachments } = emailImageSources(origin);
  const html = await render(
    <InquiryOwnerNotification
      locale={OWNER_LOCALE}
      submittedLocale={submittedLocale}
      labels={labels}
      data={data}
      requestId={requestId}
      images={images}
    />,
  );
  return {
    // Tag Spanish submissions in the subject so they stand out in the inbox.
    subject: `${submittedLocale === "es" ? "[ES] " : ""}${labels.heading}: ${data.firstName} ${data.lastName}`,
    html: withOutlookWidth(html),
    text: [
      labels.intro,
      "",
      `${labels.name}: ${data.firstName} ${data.lastName}`,
      `${labels.email}: ${data.email}`,
      `${labels.phone}: ${formatUsPhone(data.phone)}`,
      `${labels.subject}: ${data.subject || labels.notProvided}`,
      `${labels.language}: ${labels.languageNames[submittedLocale]}`,
      "",
      `${labels.message}:`,
      data.message,
      "",
      `${labels.requestId}: ${requestId}`,
    ].join("\n"),
    attachments,
  };
}

/**
 * The visitor confirmation is a fixed template per locale: it carries no
 * submitted content (no name, no message). The address it goes to is
 * syntactically valid but unverified, so echoing input would let anyone relay
 * text of their choosing — or someone's sensitive details — to any inbox.
 */
export async function renderConfirmationEmail({
  locale,
  origin,
}: {
  locale: Locale;
  origin: string;
}): Promise<RenderedEmail> {
  const labels = confirmationLabels[locale];
  const { images, attachments } = emailImageSources(origin);
  const html = await render(
    <InquiryConfirmation locale={locale} labels={labels} images={images} />,
  );
  return {
    subject: `${labels.heading} — ${practice.name}`,
    html: withOutlookWidth(html),
    text: [
      `${labels.greeting},`,
      "",
      labels.body1,
      "",
      labels.soonerHeading,
      labels.soonerBody,
      fill(labels.callCta, { phone: practice.phone.display }),
      `${labels.scheduleCta}: ${siteLink(locale, "schedule")}`,
      "",
      labels.emergencyNote,
      "",
      labels.signoff,
      labels.practiceName,
      formattedAddress(),
      `${layoutLabels[locale].phone}: ${practice.phone.display}`,
      `${layoutLabels[locale].email}: ${practice.email}`,
      "",
      labels.body2,
    ].join("\n"),
    attachments,
  };
}
