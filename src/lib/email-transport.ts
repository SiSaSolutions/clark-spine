import "server-only";

import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { Resend } from "resend";

import { withTimeout } from "./timeout";

/**
 * Narrow email provider adapters. The delivery policy (src/lib/email.ts)
 * decides recipients; adapters only carry messages — and the Resend adapter
 * re-checks every destination against an explicit allow-list immediately
 * before the network call, so a policy bug cannot reach an arbitrary address.
 */

export type EmailPurpose = "office" | "confirmation";

export interface OutgoingEmail {
  purpose: EmailPurpose;
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer; contentId: string }[];
  /** Stable per logical submission AND purpose; reused on every retry. */
  idempotencyKey: string;
}

/**
 * - accepted:  the provider accepted the message for delivery (NOT proof of
 *              inbox delivery).
 * - rejected:  definite refusal; nothing was sent.
 * - uncertain: timeout, network failure, provider 5xx/429, or a concurrent
 *              idempotent request — it may or may not have been sent.
 */
export type SendOutcome =
  { status: "accepted" } | { status: "rejected" } | { status: "uncertain" };

export interface EmailTransport {
  readonly kind: "resend" | "capture";
  send(email: OutgoingEmail): Promise<SendOutcome>;
}

export const RESEND_TIMEOUT_MS = 8_000;
/** Fixed API origin: an inherited RESEND_BASE_URL can never redirect the key. */
const RESEND_API_ORIGIN = "https://api.resend.com";

type ResendError = { name?: string; statusCode?: number | null } | null | undefined;

export function classifyResendError(error: ResendError): SendOutcome {
  if (!error) return { status: "accepted" };
  const status = error.statusCode;
  if (status === null || status === undefined) return { status: "uncertain" };
  if (status === 409 && error.name === "concurrent_idempotent_requests") {
    return { status: "uncertain" };
  }
  if (status === 429 || status >= 500) return { status: "uncertain" };
  return { status: "rejected" };
}

export function resendTransport(
  apiKey: string,
  allowedRecipients: ReadonlySet<string>,
): EmailTransport {
  const client = new Resend(apiKey, { baseUrl: RESEND_API_ORIGIN });
  const allowed = new Set([...allowedRecipients].map((a) => a.toLowerCase()));
  return {
    kind: "resend",
    async send(email) {
      const destinations = [email.to, email.replyTo].filter((a): a is string =>
        Boolean(a),
      );
      if (destinations.some((a) => !allowed.has(a.toLowerCase()))) {
        console.error(
          `[email] blocked a ${email.purpose} message to a non-allowed address`,
        );
        return { status: "rejected" };
      }
      try {
        const { error } = await withTimeout(
          client.emails.send(
            {
              from: email.from,
              to: email.to,
              ...(email.replyTo ? { replyTo: email.replyTo } : {}),
              subject: email.subject,
              html: email.html,
              text: email.text,
              ...(email.attachments ? { attachments: email.attachments } : {}),
            },
            { idempotencyKey: email.idempotencyKey },
          ),
          RESEND_TIMEOUT_MS,
        );
        return classifyResendError(error as ResendError);
      } catch {
        return { status: "uncertain" };
      }
    },
  };
}

/** Default capture directory, relative to the project root (git-ignored). */
export const DEFAULT_CAPTURE_DIR = "artifacts/email-capture";

/** Resolve a capture directory, refusing anything outside the project. */
export function resolveCaptureDir(
  dir: string | undefined,
  root = process.cwd(),
): string | null {
  // Runtime paths for the local capture sink only. `turbopackIgnore` (here
  // and in captureTransport) keeps Turbopack from tracing the whole project
  // into the API function bundle.
  const resolved = path.resolve(
    /*turbopackIgnore: true*/ root,
    dir?.trim() || DEFAULT_CAPTURE_DIR,
  );
  const base = path.resolve(/*turbopackIgnore: true*/ root);
  return resolved.startsWith(base + path.sep) ? resolved : null;
}

/**
 * Local-only sink: writes each rendered message to `<dir>/<purpose>-<key>.json`
 * (plus `.html`). No network. The idempotency key maps to the file name and
 * files are created exclusively, so a retried submission is captured once.
 */
export function captureTransport(dir: string): EmailTransport {
  return {
    kind: "capture",
    async send(email) {
      const id = createHash("sha256")
        .update(email.idempotencyKey)
        .digest("hex")
        .slice(0, 16);
      const base = path.join(/*turbopackIgnore: true*/ dir, `${email.purpose}-${id}`);
      try {
        await mkdir(dir, { recursive: true });
        const record = {
          capturedAt: new Date().toISOString(),
          purpose: email.purpose,
          from: email.from,
          to: email.to,
          replyTo: email.replyTo ?? null,
          subject: email.subject,
          idempotencyKey: email.idempotencyKey,
          attachments: (email.attachments ?? []).map((a) => a.filename),
          text: email.text,
        };
        await writeFile(`${base}.json`, `${JSON.stringify(record, null, 2)}\n`, {
          flag: "wx",
        });
        await writeFile(`${base}.html`, email.html, { flag: "wx" });
        return { status: "accepted" };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "EEXIST")
          return { status: "accepted" };
        return { status: "rejected" };
      }
    },
  };
}
