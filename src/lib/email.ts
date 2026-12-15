import "server-only";

import { Resend } from "resend";

import { emailLogo } from "@/emails/assets/logo";
import { siteLink } from "@/emails/components/EmailLayout";
import { InquiryConfirmation } from "@/emails/InquiryConfirmation";
import { InquiryOwnerNotification } from "@/emails/InquiryOwnerNotification";
import { confirmationLabels, fill, layoutLabels, ownerLabels } from "@/emails/copy";
import { formattedAddress, practice } from "@/data/practice";
import type { InquiryData } from "@/lib/schemas/inquiry";
import type { Locale } from "@/i18n/locales";
import { siteUrl } from "@/lib/public-env";
import { formatUsPhone } from "@/lib/utils";
import { isEmailConfigured, isProduction, serverEnv } from "./env";

/**
 * Inquiry email delivery via Resend.
 *
 * Safety guarantees:
 *  - Recipients are SERVER-controlled (owner from env; patient from the
 *    validated form email — never a hidden form field).
 *  - Outside production, ALL mail is redirected to DEV_EMAIL_OVERRIDE; if that
 *    is unset, sending is skipped entirely so real patients are never emailed.
 *  - `reply-to` uses the validated patient email (schema rejects CR/LF), so it
 *    cannot be abused for header injection.
 *  - Provider errors are caught; no provider payload is returned to the caller.
 */

let client: Resend | null = null;

function resend(): Resend {
  if (!client) client = new Resend(serverEnv().RESEND_API_KEY);
  return client;
}

/**
 * Resolve the actual recipient for a given intended address (pure + testable).
 *
 * In production, mail goes to the intended recipient. Outside production it is
 * redirected to `devOverride`; if that is absent, `null` signals the send must
 * be SKIPPED — guaranteeing real patients are never emailed from dev/preview.
 */
export function pickRecipient(
  intended: string,
  isProd: boolean,
  devOverride: string | undefined,
): string | null {
  if (isProd) return intended;
  return devOverride ?? null;
}

function resolveRecipient(intended: string): string | null {
  return pickRecipient(intended, isProduction(), serverEnv().DEV_EMAIL_OVERRIDE);
}

/**
 * The office reads notifications in English whichever site the visitor used;
 * the notification states the visitor's language so staff can reply in kind.
 */
const OWNER_LOCALE: Locale = "en";

const LOGO_CID = "clark-spine-logo";

/**
 * Header logo source. A public https origin serves the PNG from `public/`;
 * otherwise (local development) the image travels inline as a CID attachment,
 * because mail providers cannot fetch `localhost` and Gmail blocks `data:` URIs.
 */
export function emailLogoSource(origin: string): {
  src: string;
  attachments?: { filename: string; content: Buffer; contentId: string }[];
} {
  if (/^https:\/\//.test(origin) && !/\/\/(localhost|127\.0\.0\.1)(:|$)/.test(origin)) {
    return { src: `${origin}${emailLogo.path}` };
  }
  return {
    src: `cid:${LOGO_CID}`,
    attachments: [
      {
        filename: "clark-spine-logo.png",
        content: Buffer.from(emailLogo.base64, "base64"),
        contentId: LOGO_CID,
      },
    ],
  };
}

export interface SendResult {
  ok: boolean;
}

export async function sendInquiryEmails(
  data: InquiryData,
  locale: Locale,
  requestId: string,
): Promise<SendResult> {
  if (!isEmailConfigured()) {
    console.error(`[inquiry] email not configured (request ${requestId})`);
    return { ok: false };
  }

  const env = serverEnv();
  const from = env.INQUIRY_FROM_EMAIL!;
  const ownerTo = resolveRecipient(env.INQUIRY_OWNER_EMAIL!);
  const patientTo = resolveRecipient(data.email);

  const oLabels = ownerLabels[OWNER_LOCALE];
  const cLabels = confirmationLabels[locale];
  const logo = emailLogoSource(siteUrl);
  const fullName = `${data.firstName} ${data.lastName}`;

  try {
    // Owner notification (with reply-to set to the patient's validated email).
    if (ownerTo) {
      const { error } = await resend().emails.send({
        from,
        to: ownerTo,
        replyTo: data.email,
        // Tag Spanish submissions in the subject so they stand out in the inbox.
        subject: `${locale === "es" ? "[ES] " : ""}${oLabels.heading}: ${fullName}`,
        react: InquiryOwnerNotification({
          locale: OWNER_LOCALE,
          submittedLocale: locale,
          labels: oLabels,
          data,
          requestId,
          logoSrc: logo.src,
        }),
        text: ownerText(data, oLabels, locale, requestId),
        attachments: logo.attachments,
      });
      if (error) {
        console.error(`[inquiry] owner send failed (request ${requestId})`);
        return { ok: false };
      }
    }

    // Patient confirmation.
    if (patientTo) {
      const { error } = await resend().emails.send({
        from,
        to: patientTo,
        subject: `${cLabels.heading} — ${practice.name}`,
        react: InquiryConfirmation({ locale, labels: cLabels, data, logoSrc: logo.src }),
        text: confirmationText(data, cLabels, locale),
        attachments: logo.attachments,
      });
      if (error) {
        // Owner was already notified; log but treat the request as accepted.
        console.error(`[inquiry] confirmation send failed (request ${requestId})`);
      }
    }

    return { ok: true };
  } catch {
    console.error(`[inquiry] email send threw (request ${requestId})`);
    return { ok: false };
  }
}

function ownerText(
  data: InquiryData,
  labels: (typeof ownerLabels)[Locale],
  submittedLocale: Locale,
  requestId: string,
): string {
  return [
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
  ].join("\n");
}

function confirmationText(
  data: InquiryData,
  labels: (typeof confirmationLabels)[Locale],
  locale: Locale,
): string {
  return [
    `${labels.greeting} ${data.firstName},`,
    "",
    labels.body1,
    "",
    `${labels.yourMessage}:`,
    data.message,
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
    "",
    labels.body2,
  ].join("\n");
}
