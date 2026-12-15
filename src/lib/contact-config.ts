import "server-only";

import { type DeploymentPolicy, deploymentPolicy, isPlainAddress } from "./deployment";
import { isRateLimitConfigured, serverEnv } from "./env";
import { digestSecret } from "./keyed-digest";
import { alert } from "./ops-alert";
import { turnstileConfigIssues } from "./turnstile";

/**
 * Whether this deployment may accept Contact form submissions at all. Shared
 * by the Contact page (form vs. localized phone fallback) and the API route
 * (503 before any provider call), so both always agree.
 *
 * Every requirement must hold; anything missing, unknown, or contradictory
 * keeps the public pages up and replaces only the form with the fallback.
 * `reasons` holds variable NAMES only, for operator logs.
 */
export interface ContactReadiness {
  available: boolean;
  reasons: string[];
  policy: DeploymentPolicy;
}

let warned = false;

export function contactReadiness(): ContactReadiness {
  const policy = deploymentPolicy();
  const reasons = [...policy.issues];

  let env: ReturnType<typeof serverEnv> | null = null;
  try {
    env = serverEnv();
  } catch {
    reasons.push("server-env");
  }

  if (env) {
    if (policy.email === "off") reasons.push("EMAIL_DELIVERY");
    if (policy.email === "live" || policy.email === "redirect") {
      if (!env.RESEND_API_KEY) reasons.push("RESEND_API_KEY");
      if (!env.INQUIRY_FROM_EMAIL) reasons.push("INQUIRY_FROM_EMAIL");
    }
    if (policy.email === "live" && !isPlainAddress(env.INQUIRY_OWNER_EMAIL)) {
      reasons.push("INQUIRY_OWNER_EMAIL");
    }
    reasons.push(...turnstileConfigIssues(policy));
    const hosted = policy.tier === "production" || policy.tier === "preview";
    if (hosted && !isRateLimitConfigured()) reasons.push("UPSTASH_REDIS_REST_URL");
    if (!digestSecret(policy)) reasons.push("RATE_LIMIT_SALT");
  }

  const unique = [...new Set(reasons)];
  if (unique.length > 0 && !warned) {
    warned = true;
    alert(
      "contact_form_disabled",
      `(tier ${policy.tier}); check configuration: ${unique.join(", ")}`,
    );
  }
  return { available: unique.length === 0, reasons: unique, policy };
}

/**
 * Public Turnstile site key for the Contact form, read per request on the
 * server (a computed key keeps Next.js from inlining a build-time value).
 * Empty unless the deployment is ready — the form then shows its localized
 * "call the office" fallback.
 */
const SITE_KEY_ENV = "NEXT_PUBLIC_TURNSTILE_SITE_KEY";

export function contactFormSiteKey(): string {
  const siteKey = process.env[SITE_KEY_ENV]?.trim() ?? "";
  if (!siteKey) return "";
  return contactReadiness().available ? siteKey : "";
}

/** Test-only: allow the one-time warning to fire again. */
export function resetContactWarningForTests(): void {
  warned = false;
}
