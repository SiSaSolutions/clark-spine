import "server-only";

import { randomUUID } from "node:crypto";

import { z } from "zod";

import type { DeploymentPolicy } from "./deployment";
import { TURNSTILE_ACTION, TURNSTILE_TOKEN_MAX } from "./schemas/inquiry";

/**
 * Server-side Cloudflare Turnstile verification.
 *
 * - The secret never leaves the server; tokens and raw provider payloads are
 *   never logged.
 * - A success counts only if the response is well-formed AND it was issued for
 *   one of this deployment's hostnames with this form's action. Cloudflare's
 *   dummy (testing) secrets return hostname "example.com" and no action; they
 *   are accepted only on local/CI deployments, never on hosted ones.
 * - Bounded: one verification = at most two attempts sharing one
 *   `idempotency_key` (Cloudflare's supported retry semantics), each aborted
 *   after VERIFY_TIMEOUT_MS. Retried only on provider-side failures.
 * - Redemption is NOT treated as atomic de-duplication; concurrent requests are
 *   deduplicated separately (src/lib/submission-store.ts).
 */

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const VERIFY_TIMEOUT_MS = 5_000;
const MAX_ATTEMPTS = 2;

/** Cloudflare's documented testing keys (always pass / fail / spent, etc.). */
const DUMMY_SECRET = /^[123]x0+AA$/;
const DUMMY_SITE_KEY = /^[123]x0+(AA|AB|BB|FF)$/;

export function isDummyTurnstileSecret(secret: string): boolean {
  return DUMMY_SECRET.test(secret.trim());
}

export function isDummyTurnstileSiteKey(siteKey: string): boolean {
  return DUMMY_SITE_KEY.test(siteKey.trim());
}

const HOSTNAME =
  /^(?=.{1,253}$)[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)*$/;

function hostOf(value: string | undefined, assumeHttps = false): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  try {
    const host = new URL(assumeHttps && !raw.includes("://") ? `https://${raw}` : raw)
      .hostname;
    return HOSTNAME.test(host) ? host : null;
  } catch {
    return null;
  }
}

/**
 * Hostnames a token must have been issued on. Explicit
 * `TURNSTILE_ALLOWED_HOSTNAMES` wins; otherwise derived from trusted
 * configuration for this tier — never from the request's Host header.
 */
export function allowedTurnstileHostnames(
  policy: Pick<DeploymentPolicy, "tier">,
  env: Readonly<Record<string, string | undefined>> = process.env,
): string[] {
  const explicit = (env.TURNSTILE_ALLOWED_HOSTNAMES ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter((h) => HOSTNAME.test(h));
  if (explicit.length > 0) return [...new Set(explicit)];

  const derived: (string | null)[] = [];
  if (policy.tier === "production") {
    derived.push(
      hostOf(env.NEXT_PUBLIC_SITE_URL),
      hostOf(env.VERCEL_PROJECT_PRODUCTION_URL, true),
    );
  } else if (policy.tier === "preview") {
    derived.push(hostOf(env.VERCEL_URL, true), hostOf(env.VERCEL_BRANCH_URL, true));
  } else {
    derived.push("localhost", "127.0.0.1");
  }
  return [...new Set(derived.filter((h): h is string => Boolean(h)))];
}

/**
 * Configuration problems (variable names only) that make server-side
 * verification impossible or unsafe for this deployment.
 */
export function turnstileConfigIssues(
  policy: Pick<DeploymentPolicy, "tier">,
  env: Readonly<Record<string, string | undefined>> = process.env,
): string[] {
  const issues: string[] = [];
  const siteKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
  const secret = env.TURNSTILE_SECRET_KEY?.trim() ?? "";
  if (!siteKey) issues.push("NEXT_PUBLIC_TURNSTILE_SITE_KEY");
  if (!secret) issues.push("TURNSTILE_SECRET_KEY");
  const hosted = policy.tier === "production" || policy.tier === "preview";
  if (hosted && siteKey && isDummyTurnstileSiteKey(siteKey)) {
    issues.push("NEXT_PUBLIC_TURNSTILE_SITE_KEY");
  }
  if (hosted && secret && isDummyTurnstileSecret(secret))
    issues.push("TURNSTILE_SECRET_KEY");
  if (
    secret &&
    !isDummyTurnstileSecret(secret) &&
    allowedTurnstileHostnames(policy, env).length === 0
  ) {
    issues.push("TURNSTILE_ALLOWED_HOSTNAMES");
  }
  return issues;
}

const siteverifyResponse = z.object({
  success: z.boolean(),
  "error-codes": z.array(z.string().max(64)).max(16).optional().default([]),
  hostname: z.string().max(253).optional(),
  action: z.string().max(64).optional(),
  challenge_ts: z.string().max(64).optional(),
});

export type TurnstileOutcome =
  /** Verified for this deployment. */
  | { status: "verified" }
  /** The visitor's token is invalid, expired, spent, or for another context. */
  | { status: "rejected"; codes: string[] }
  /** Provider unreachable/erroring or verification misconfigured. */
  | { status: "unavailable"; codes: string[] };

const RETRYABLE_CODES = new Set(["internal-error"]);
const CONFIG_CODES = new Set(["missing-input-secret", "invalid-input-secret"]);

export async function verifyTurnstile(
  token: string,
  {
    policy,
    remoteIp,
    env = process.env,
    fetchImpl = fetch,
    timeoutMs = VERIFY_TIMEOUT_MS,
  }: {
    policy: Pick<DeploymentPolicy, "tier">;
    remoteIp?: string | null;
    env?: Readonly<Record<string, string | undefined>>;
    fetchImpl?: typeof fetch;
    timeoutMs?: number;
  },
): Promise<TurnstileOutcome> {
  const secret = env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret || turnstileConfigIssues(policy, env).length > 0) {
    return { status: "unavailable", codes: ["not-configured"] };
  }
  if (!token || token.length > TURNSTILE_TOKEN_MAX) {
    return { status: "rejected", codes: ["bad-token-length"] };
  }

  const dummy = isDummyTurnstileSecret(secret);
  const hostnames = allowedTurnstileHostnames(policy, env);
  const idempotencyKey = randomUUID();
  let lastCodes: string[] = [];

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const body = new URLSearchParams();
    body.set("secret", secret);
    body.set("response", token);
    body.set("idempotency_key", idempotencyKey);
    if (remoteIp) body.set("remoteip", remoteIp);

    let raw: unknown;
    try {
      const response = await fetchImpl(SITEVERIFY_URL, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body,
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        lastCodes = [`http-${response.status}`];
        if (response.status >= 500 || response.status === 429) continue;
        return { status: "unavailable", codes: lastCodes };
      }
      raw = await response.json();
    } catch {
      lastCodes = ["network-or-timeout"];
      continue;
    }

    const parsed = siteverifyResponse.safeParse(raw);
    if (!parsed.success) return { status: "unavailable", codes: ["malformed-response"] };
    const data = parsed.data;
    const codes = data["error-codes"];

    if (!data.success) {
      if (codes.some((c) => CONFIG_CODES.has(c))) return { status: "unavailable", codes };
      if (codes.some((c) => RETRYABLE_CODES.has(c))) {
        lastCodes = codes;
        continue;
      }
      return { status: "rejected", codes: codes.length ? codes : ["unsuccessful"] };
    }

    if (dummy) {
      // Testing secret: only ever reachable on local/CI (config issues above).
      return policy.tier === "local" || policy.tier === "ci"
        ? { status: "verified" }
        : { status: "unavailable", codes: ["dummy-secret"] };
    }
    const hostname = data.hostname?.toLowerCase();
    if (!hostname || !hostnames.includes(hostname)) {
      return { status: "rejected", codes: ["hostname-mismatch"] };
    }
    if (data.action !== TURNSTILE_ACTION) {
      return { status: "rejected", codes: ["action-mismatch"] };
    }
    return { status: "verified" };
  }

  return { status: "unavailable", codes: lastCodes };
}
