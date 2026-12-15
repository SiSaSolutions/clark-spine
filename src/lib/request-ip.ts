import "server-only";

import { isIP } from "node:net";

import type { DeploymentPolicy } from "./deployment";
import { keyedDigest } from "./keyed-digest";

/**
 * Client IP for coarse rate limiting and Turnstile's optional `remoteip`.
 *
 * Forwarding headers are trusted ONLY on Vercel, whose edge overwrites
 * `x-real-ip` / `x-forwarded-for` with the connecting client's address. On any
 * other server (local `next start`, CI) a client can set these headers to
 * anything, so they are ignored and every request shares one local bucket.
 * Values that are not syntactically an IP are discarded.
 */
export function trustedClientIp(
  headers: Headers,
  policy: Pick<DeploymentPolicy, "onVercel">,
): string | null {
  if (!policy.onVercel) return null;
  const candidates = [
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const candidate of candidates) {
    const ip = candidate?.trim();
    if (ip && isIP(ip)) return ip;
  }
  return null;
}

/** Opaque, keyed identifier for the rate-limit store (never the raw IP). */
export function clientIdentifier(ip: string | null, secret: string): string {
  return keyedDigest(secret, "rate-limit:ip", ip ?? "unknown");
}
