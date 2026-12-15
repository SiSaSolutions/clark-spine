import "server-only";

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

import { isRateLimitConfigured, serverEnv } from "./env";

/**
 * Serverless-safe rate limiting backed by Upstash Redis (sliding windows
 * shared across all serverless instances). Three independent limits:
 *
 *  - ip:        per client (keyed digest of the trusted client IP). Checked
 *               before the body is parsed, so junk requests count too.
 *  - recipient: per visitor email address (keyed digest). Caps how often any
 *               one address can be sent a confirmation, whatever IPs are used.
 *  - global:    whole-deployment ceiling on verified submissions. Bounds the
 *               cost of a distributed attack; legitimate visitors beyond it get
 *               the "try again later / call the office" message.
 *
 * Fails CLOSED: unconfigured, unreachable, erroring, or slow (the SDK resolves
 * a timeout as `success: true, reason: "timeout"`) all count as unavailable.
 * The only bypass is local/CI with no limiter configured (route decides).
 */

export type LimitScope = "ip" | "recipient" | "global";

export const RATE_LIMITS: Readonly<
  Record<LimitScope, { tokens: number; window: `${number} ${"m" | "h"}` }>
> = Object.freeze({
  ip: { tokens: 5, window: "10 m" },
  recipient: { tokens: 3, window: "24 h" },
  global: { tokens: 40, window: "1 h" },
});

/** Upper bound on any single Upstash round trip. */
export const UPSTASH_TIMEOUT_MS = 2_000;

export type RateLimitOutcome =
  | { status: "allowed" }
  | { status: "limited"; retryAfterSeconds: number }
  | { status: "unavailable" };

let redis: Redis | null = null;
const limiters = new Map<LimitScope, Ratelimit>();

/** Shared Upstash client (also used for duplicate-submission markers). */
export function getRedis(): Redis | null {
  if (redis) return redis;
  if (!isRateLimitConfigured()) return null;
  const env = serverEnv();
  redis = new Redis({
    url: env.UPSTASH_REDIS_REST_URL!,
    token: env.UPSTASH_REDIS_REST_TOKEN!,
    // Bounded: at most one quick retry, each request aborted after the timeout.
    retry: { retries: 1, backoff: () => 100 },
    signal: () => AbortSignal.timeout(UPSTASH_TIMEOUT_MS),
    enableTelemetry: false,
  });
  return redis;
}

function limiterFor(scope: LimitScope): Ratelimit | null {
  const existing = limiters.get(scope);
  if (existing) return existing;
  const client = getRedis();
  if (!client) return null;
  const { tokens, window } = RATE_LIMITS[scope];
  const limiter = new Ratelimit({
    redis: client,
    limiter: Ratelimit.slidingWindow(tokens, window),
    prefix: `rl:inquiry:${scope}`,
    analytics: false,
    timeout: UPSTASH_TIMEOUT_MS,
  });
  limiters.set(scope, limiter);
  return limiter;
}

export async function checkRateLimit(
  scope: LimitScope,
  identifier: string,
): Promise<RateLimitOutcome> {
  const limiter = limiterFor(scope);
  if (!limiter) return { status: "unavailable" };
  try {
    const result = await limiter.limit(identifier);
    // The SDK reports its own timeout as a pass; that is NOT an allowance.
    if (result.reason === "timeout") return { status: "unavailable" };
    if (result.success) return { status: "allowed" };
    const seconds = Math.ceil((result.reset - Date.now()) / 1000);
    return {
      status: "limited",
      retryAfterSeconds: Number.isFinite(seconds)
        ? Math.min(Math.max(seconds, 1), 86_400)
        : 60,
    };
  } catch {
    return { status: "unavailable" };
  }
}

/** Test-only: drop cached clients so a test can change configuration. */
export function resetRateLimitForTests(): void {
  redis = null;
  limiters.clear();
}
