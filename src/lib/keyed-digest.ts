import "server-only";

import { createHmac, randomBytes } from "node:crypto";

import type { DeploymentPolicy } from "./deployment";

/**
 * Keyed digests for everything the Contact form stores in Redis (rate-limit
 * identifiers, duplicate-submission markers). Only opaque HMAC values with
 * TTLs are stored — never raw IPs, addresses, phone numbers, messages, or
 * tokens. A secret key keeps the small IPv4 space from being brute-forced
 * back out of the stored identifiers (a plain or public-salted hash would not).
 */

export const DIGEST_SECRET_MIN_LENGTH = 32;

/** Values copied from documentation that must never act as a real secret. */
const PLACEHOLDERS = new Set(["change-me-to-a-long-random-string"]);

let ephemeralSecret: string | null = null;

/**
 * The digest secret (`RATE_LIMIT_SALT`). Hosted deployments must configure a
 * real one (null → the Contact form is unavailable). Local/CI runs without
 * one get a random per-process secret, which is fine for state that lives no
 * longer than the process or an isolated test store.
 */
export function digestSecret(
  policy: Pick<DeploymentPolicy, "tier" | "onVercel">,
  value: string | undefined = process.env.RATE_LIMIT_SALT,
): string | null {
  const salt = value?.trim();
  if (salt && salt.length >= DIGEST_SECRET_MIN_LENGTH && !PLACEHOLDERS.has(salt)) {
    return salt;
  }
  if (policy.onVercel || policy.tier === "production" || policy.tier === "preview") {
    return null;
  }
  ephemeralSecret ??= randomBytes(32).toString("hex");
  return ephemeralSecret;
}

/** HMAC-SHA256 of `value`, domain-separated by `purpose`; 40 hex chars. */
export function keyedDigest(secret: string, purpose: string, value: string): string {
  return createHmac("sha256", secret)
    .update(purpose)
    .update("\u0000")
    .update(value)
    .digest("hex")
    .slice(0, 40);
}
