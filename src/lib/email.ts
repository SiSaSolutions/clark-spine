import "server-only";

import { renderConfirmationEmail, renderOwnerEmail } from "@/emails/render";
import type { InquiryData } from "@/lib/schemas/inquiry";
import type { Locale } from "@/i18n/locales";
import { siteUrl } from "@/lib/public-env";

import { type EmailDelivery, deploymentPolicy } from "./deployment";
import {
  captureTransport,
  type EmailTransport,
  resendTransport,
  resolveCaptureDir,
} from "./email-transport";
import { serverEnv } from "./env";
import { alert } from "./ops-alert";

/**
 * Contact form email delivery policy.
 *
 * Recipients are decided here, server-side, from the deployment policy
 * (src/lib/deployment.ts) — never from NODE_ENV and never from request data:
 *
 * | mode     | office notification            | visitor confirmation |
 * | -------- | ------------------------------ | -------------------- |
 * | live     | INQUIRY_OWNER_EMAIL (reply-to: | the visitor's        |
 * |          | the visitor's validated email) | validated address    |
 * | redirect | DEV_EMAIL_OVERRIDE only        | DEV_EMAIL_OVERRIDE   |
 * | capture  | local files, no network        | local files          |
 * | off      | nothing                        | nothing              |
 *
 * The confirmation is a fixed template: it contains no submitted content (not
 * the name, not the message), so it cannot relay attacker-chosen text to an
 * address whose owner never used the form. Its volume per address is capped
 * by the recipient rate limit.
 *
 * Each logical submission has stable, purpose-specific provider idempotency
 * keys and a deterministic payload, so retries never duplicate a message
 * within the provider's 24-hour window.
 */

export interface DeliveryContext {
  /** Opaque digest identifying the logical submission (stable across retries). */
  submissionKey: string;
  /** Short reference shown to the office; derived from the submission key. */
  reference: string;
}

/**
 * - sent:      the office notification was accepted by the provider (or
 *              captured). The confirmation outcome does not change this.
 * - failed:    definitely not sent.
 * - uncertain: may have been sent; a retry is safe (same idempotency key).
 */
export type DeliveryResult =
  | { status: "sent"; confirmation: "accepted" | "failed" }
  | { status: "failed" }
  | { status: "uncertain" };

interface Route {
  to: string;
  replyTo?: string;
}

export interface RecipientPlan {
  office: Route;
  confirmation: Route;
}

/** Placeholder office address recorded by the local capture sink only. */
export const CAPTURE_OFFICE_ADDRESS = "office@capture.invalid";

/** Pure routing decision (exported for tests). */
export function planRecipients(
  mode: EmailDelivery,
  { owner, visitor, override }: { owner?: string; visitor: string; override?: string },
): RecipientPlan | null {
  switch (mode) {
    case "live":
      return owner
        ? { office: { to: owner, replyTo: visitor }, confirmation: { to: visitor } }
        : null;
    case "redirect":
      return override
        ? { office: { to: override, replyTo: override }, confirmation: { to: override } }
        : null;
    case "capture":
      return {
        office: { to: owner ?? CAPTURE_OFFICE_ADDRESS, replyTo: visitor },
        confirmation: { to: visitor },
      };
    case "off":
      return null;
  }
}

function transportFor(mode: EmailDelivery, plan: RecipientPlan): EmailTransport | null {
  const env = serverEnv();
  if (mode === "capture") {
    const dir = resolveCaptureDir(env.EMAIL_CAPTURE_DIR);
    return dir ? captureTransport(dir) : null;
  }
  if ((mode === "live" || mode === "redirect") && env.RESEND_API_KEY) {
    // Final-hop allow-list: exactly the planned addresses.
    const allowed = new Set(
      [plan.office.to, plan.office.replyTo, plan.confirmation.to].filter(
        (a): a is string => Boolean(a),
      ),
    );
    return resendTransport(env.RESEND_API_KEY, allowed);
  }
  return null;
}

export async function sendInquiryEmails(
  data: InquiryData,
  locale: Locale,
  ctx: DeliveryContext,
  transportOverride?: EmailTransport,
): Promise<DeliveryResult> {
  const policy = deploymentPolicy();
  const env = serverEnv();
  const from =
    env.INQUIRY_FROM_EMAIL ??
    (policy.email === "capture" ? "website@capture.invalid" : "");
  const plan = planRecipients(policy.email, {
    owner: env.INQUIRY_OWNER_EMAIL,
    visitor: data.email,
    override: env.DEV_EMAIL_OVERRIDE,
  });
  const transport = plan ? (transportOverride ?? transportFor(policy.email, plan)) : null;
  if (!plan || !transport || !from) {
    console.error(`[inquiry] email delivery unavailable (ref ${ctx.reference})`);
    return { status: "failed" };
  }

  // Non-live messages are clearly marked so they are never mistaken for real.
  const prefix = policy.email === "live" ? "" : "[TEST] ";

  const office = await renderOwnerEmail({
    data,
    submittedLocale: locale,
    requestId: ctx.reference,
    origin: siteUrl,
  });
  const officeOutcome = await transport.send({
    purpose: "office",
    from,
    ...plan.office,
    ...office,
    subject: prefix + office.subject,
    idempotencyKey: `inquiry-office/${ctx.submissionKey}`,
  });
  if (officeOutcome.status !== "accepted") {
    alert(
      officeOutcome.status === "rejected"
        ? "office_email_failed"
        : "office_email_uncertain",
      `(ref ${ctx.reference})`,
    );
    return { status: officeOutcome.status === "rejected" ? "failed" : "uncertain" };
  }

  // The office has the message; a confirmation failure is logged, not surfaced.
  const confirmation = await renderConfirmationEmail({ locale, origin: siteUrl });
  const confirmationOutcome = await transport.send({
    purpose: "confirmation",
    from,
    ...plan.confirmation,
    ...confirmation,
    subject: prefix + confirmation.subject,
    idempotencyKey: `inquiry-confirmation/${ctx.submissionKey}`,
  });
  if (confirmationOutcome.status !== "accepted") {
    alert(
      "confirmation_email_failed",
      `${confirmationOutcome.status} (ref ${ctx.reference})`,
    );
  }
  return {
    status: "sent",
    confirmation: confirmationOutcome.status === "accepted" ? "accepted" : "failed",
  };
}
