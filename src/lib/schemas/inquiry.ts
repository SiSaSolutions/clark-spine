import { z } from "zod";

/**
 * Shared inquiry validation schema (used by both the client form and the server
 * route). Error messages are stable CODES, not user-facing text — the UI maps
 * each code to a localized message so validation stays in sync across locales.
 *
 * Collects only the minimum needed for a general inquiry. No protected health
 * information is requested.
 */

// Disable Zod's JIT schema compilation. Its capability probe calls
// `Function("")`, which the strict CSP (no 'unsafe-eval') blocks and reports as
// a violation on every page that loads the Contact form. Same validation, no eval.
z.config({ jitless: true });

export const NAME_MAX = 80;
export const SUBJECT_MAX = 120;
export const MESSAGE_MAX = 2000;
export const MESSAGE_MIN = 10;

/** Cloudflare's documented maximum token length. */
export const TURNSTILE_TOKEN_MAX = 2048;
/** Widget action; the server rejects tokens issued for any other action. */
export const TURNSTILE_ACTION = "contact";

/**
 * C0/C1 control characters (except tab and line breaks), zero-width and
 * bidirectional-override characters. They have no place in a contact message
 * and can disguise text in the office inbox ("Trojan Source"-style), so free
 * text is normalized (NFC) and stripped of them before validation.
 */
const INVISIBLE_OR_CONTROL =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g;

const cleanText = (value: string) =>
  value.normalize("NFC").replace(INVISIBLE_OR_CONTROL, "");

// Letters (incl. accented), spaces, hyphens, apostrophes, periods. No digits or
// control characters — mitigates header/URL injection attempts in names.
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;

/** Reject CR/LF anywhere — defense against email header injection. */
const noNewlines = (value: string) => !/[\r\n]/.test(value);

const nameField = z
  .string()
  .trim()
  .min(2, "too_short")
  .max(NAME_MAX, "too_long")
  .refine(noNewlines, "invalid")
  .refine((v) => NAME_PATTERN.test(v), "invalid");

export const inquirySchema = z.object({
  firstName: nameField,
  lastName: nameField,
  email: z
    .string()
    .trim()
    .min(1, "required")
    .max(254, "too_long")
    .refine(noNewlines, "invalid")
    .pipe(z.string().email("invalid")),
  // Required phone: exactly 10 digits, no separators. The client sanitizes to
  // digits before submitting; the server rejects anything else. Ordered so the
  // first issue is the most relevant message (required → non-digit → length).
  phone: z
    .string({ error: "phone_required" })
    .trim()
    .min(1, "phone_required")
    .refine((v) => /^\d+$/.test(v), "phone_invalid")
    .refine((v) => v.length === 10, "phone_length"),
  subject: z
    .string()
    .transform(cleanText)
    .pipe(z.string().trim().max(SUBJECT_MAX, "too_long").refine(noNewlines, "invalid"))
    .optional()
    .default(""),
  message: z
    .string()
    .transform(cleanText)
    .pipe(z.string().trim().min(MESSAGE_MIN, "too_short").max(MESSAGE_MAX, "too_long")),
  // Honeypot: must stay empty. Bots that fill every field are rejected.
  company: z.string().max(0, "invalid").optional().default(""),
  // Cloudflare Turnstile token — presence checked here, verified server-side.
  turnstileToken: z.string().min(1, "captcha").max(TURNSTILE_TOKEN_MAX, "captcha"),
});

export type InquiryInput = z.input<typeof inquirySchema>;
export type InquiryData = z.output<typeof inquirySchema>;

/** Field-level error codes surfaced to the client for localized messaging. */
export type InquiryFieldError =
  | "required"
  | "too_short"
  | "too_long"
  | "invalid"
  | "captcha"
  | "phone_required"
  | "phone_invalid"
  | "phone_length";
