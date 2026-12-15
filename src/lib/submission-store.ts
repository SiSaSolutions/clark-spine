import "server-only";

import type { Redis } from "@upstash/redis";

import type { DeploymentPolicy } from "./deployment";
import { getRedis, UPSTASH_TIMEOUT_MS } from "./rate-limit";
import { withTimeout as bounded } from "./timeout";

/**
 * Duplicate-submission markers, keyed by an opaque digest of the submission
 * (see `submissionDigest` in the route). Values are only "pending" / "sent".
 *
 *  - claim():    atomically mark a submission in progress (SET NX). A second
 *                identical request — double click, retry after a lost
 *                response, parallel tab — sees "pending" or "sent" and does
 *                not send again.
 *  - markSent(): the office notification was accepted by the provider; keep the
 *                marker as long as the provider's idempotency window (24 h).
 *  - release():  a definite failure or an ambiguous one; let the visitor retry.
 *                Ambiguous provider outcomes are still deduplicated by the
 *                provider idempotency key on that retry.
 */

export type ClaimResult = "claimed" | "pending" | "sent" | "unavailable";

export interface SubmissionStore {
  claim(key: string): Promise<ClaimResult>;
  markSent(key: string): Promise<void>;
  release(key: string): Promise<void>;
}

export const PENDING_TTL_SECONDS = 120;
export const SENT_TTL_SECONDS = 24 * 60 * 60;

const KEY_PREFIX = "inq:sub:";

const withTimeout = <T>(promise: Promise<T>) =>
  bounded(promise, UPSTASH_TIMEOUT_MS + 500);

export function redisSubmissionStore(redis: Redis): SubmissionStore {
  return {
    async claim(key) {
      try {
        const set = await withTimeout(
          redis.set(KEY_PREFIX + key, "pending", { nx: true, ex: PENDING_TTL_SECONDS }),
        );
        if (set === "OK") return "claimed";
        const state = await withTimeout(redis.get<string>(KEY_PREFIX + key));
        // Expired between the two calls: let the visitor try again.
        if (state === null) return "pending";
        return state === "sent" ? "sent" : "pending";
      } catch {
        return "unavailable";
      }
    },
    async markSent(key) {
      try {
        await withTimeout(redis.set(KEY_PREFIX + key, "sent", { ex: SENT_TTL_SECONDS }));
      } catch {
        // Provider idempotency still deduplicates retries within 24 h.
      }
    },
    async release(key) {
      try {
        await withTimeout(redis.del(KEY_PREFIX + key));
      } catch {
        // The pending marker expires on its own.
      }
    },
  };
}

/** In-process store for local development and tests only. Bounded. */
export function memorySubmissionStore(maxEntries = 500): SubmissionStore {
  const entries = new Map<string, { state: "pending" | "sent"; expires: number }>();
  const live = (key: string) => {
    const entry = entries.get(key);
    if (entry && entry.expires <= Date.now()) entries.delete(key);
    return entries.get(key);
  };
  return {
    async claim(key) {
      const entry = live(key);
      if (entry) return entry.state;
      if (entries.size >= maxEntries) {
        const oldest = entries.keys().next().value;
        if (oldest !== undefined) entries.delete(oldest);
      }
      entries.set(key, {
        state: "pending",
        expires: Date.now() + PENDING_TTL_SECONDS * 1000,
      });
      return "claimed";
    },
    async markSent(key) {
      entries.set(key, { state: "sent", expires: Date.now() + SENT_TTL_SECONDS * 1000 });
    },
    async release(key) {
      entries.delete(key);
    },
  };
}

let localStore: SubmissionStore | null = null;

/**
 * Redis when configured (required on hosted deployments); otherwise an
 * in-process store, but only for local/CI. Null means "cannot deduplicate".
 */
export function submissionStore(
  policy: Pick<DeploymentPolicy, "tier">,
): SubmissionStore | null {
  const redis = getRedis();
  if (redis) return redisSubmissionStore(redis);
  if (policy.tier === "local" || policy.tier === "ci") {
    localStore ??= memorySubmissionStore();
    return localStore;
  }
  return null;
}

/** Test-only reset of the in-process store. */
export function resetSubmissionStoreForTests(): void {
  localStore = null;
}
