/**
 * Sends every email sample (or one, with --only=<id>) to DEV_EMAIL_OVERRIDE
 * through Resend, using the same renderer as the live Contact form, so the
 * design can be checked in real mail clients (Gmail, Apple Mail, Outlook…).
 *
 * Safety: the only recipient is DEV_EMAIL_OVERRIDE — sample addresses are
 * never emailed — and the script refuses to run with NODE_ENV=production.
 * Subjects are prefixed "[TEST]".
 *
 * Usage: npm run email:send-test [-- --only=confirmation-es]
 * (reads .env.local; needs RESEND_API_KEY, INQUIRY_FROM_EMAIL, DEV_EMAIL_OVERRIDE)
 */
import React from "react";
import { Resend } from "resend";

import { renderConfirmationEmail, renderOwnerEmail } from "@/emails/render";
import { emailSamples } from "@/emails/samples";
import { siteUrl } from "@/lib/public-env";

// tsx compiles the templates' JSX with the classic runtime; see qa.ts.
(globalThis as { React?: typeof React }).React = React;

async function main() {
  const { RESEND_API_KEY, INQUIRY_FROM_EMAIL, DEV_EMAIL_OVERRIDE, NODE_ENV } =
    process.env;
  if (NODE_ENV === "production") {
    throw new Error("Refusing to send test emails with NODE_ENV=production.");
  }
  const missing = Object.entries({
    RESEND_API_KEY,
    INQUIRY_FROM_EMAIL,
    DEV_EMAIL_OVERRIDE,
  })
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length > 0) {
    throw new Error(`Set ${missing.join(", ")} in .env.local first.`);
  }

  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
  const samples = emailSamples.filter((s) => !only || s.id === only);
  if (samples.length === 0) throw new Error(`No sample matches --only=${only}`);

  const resend = new Resend(RESEND_API_KEY);
  const to = DEV_EMAIL_OVERRIDE!;
  let failures = 0;

  for (const sample of samples) {
    const email =
      sample.kind === "confirmation"
        ? await renderConfirmationEmail({
            data: sample.data,
            locale: sample.locale,
            origin: siteUrl,
          })
        : await renderOwnerEmail({
            data: sample.data,
            submittedLocale: sample.locale,
            requestId: `test-${sample.id}`,
            origin: siteUrl,
          });
    const { error } = await resend.emails.send({
      from: INQUIRY_FROM_EMAIL!,
      to,
      // Replies go back to the tester, never to a sample address.
      replyTo: to,
      ...email,
      subject: `[TEST] ${email.subject} (${sample.id})`,
    });
    if (error) {
      failures++;
      console.error(`✗ ${sample.id}: ${error.message}`);
    } else {
      console.log(`✓ ${sample.id}`);
    }
  }

  console.log(
    `\nSent ${samples.length - failures}/${samples.length} to the DEV_EMAIL_OVERRIDE inbox.`,
  );
  if (failures > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
