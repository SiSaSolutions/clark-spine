import "server-only";

/**
 * Operational alert lines. Every condition that needs a human writes exactly
 * one line starting with `[alert] <event>`, so a single log alert rule (for
 * example a Vercel log alert or drain filter on "[alert]") covers them all.
 * Details are opaque references and codes only — never submitted data,
 * addresses, tokens, or secret values.
 */
export type AlertEvent =
  /** The Contact form is replaced by the phone fallback (configuration). */
  | "contact_form_disabled"
  /** Upstash unreachable, erroring, or timing out (requests fail closed). */
  | "rate_limiter_unavailable"
  /** The whole-site hourly ceiling was reached (possible abuse campaign). */
  | "global_limit_reached"
  /** Turnstile siteverify unreachable or misconfigured. */
  | "verification_unavailable"
  /** The office notification was refused by the provider (not sent). */
  | "office_email_failed"
  /** The office notification outcome is unknown (timeout, 5xx, network). */
  | "office_email_uncertain"
  /** The visitor confirmation was not accepted (office copy was). */
  | "confirmation_email_failed";

/** Same event at most once per minute per server instance (no log floods). */
const THROTTLE_MS = 60_000;
const lastSent = new Map<AlertEvent, number>();

export function alert(event: AlertEvent, detail = ""): void {
  const now = Date.now();
  if (now - (lastSent.get(event) ?? -Infinity) < THROTTLE_MS) return;
  lastSent.set(event, now);
  console.error(`[alert] ${event}${detail ? ` ${detail}` : ""}`);
}

/** Test-only: clear the throttle. */
export function resetAlertsForTests(): void {
  lastSent.clear();
}
