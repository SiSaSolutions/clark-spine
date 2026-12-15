// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { resetServerEnvForTests } from "./env";
import { checkRateLimit, resetRateLimitForTests, UPSTASH_TIMEOUT_MS } from "./rate-limit";

/**
 * Regression against the INSTALLED @upstash/ratelimit: when Redis does not
 * answer, the SDK resolves `limit()` after its timeout with `success: true,
 * reason: "timeout"`. Catching exceptions alone would let that through.
 */
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  resetServerEnvForTests();
  resetRateLimitForTests();
});

describe("installed Upstash SDK timeout", () => {
  it("is denied, not treated as an allowance", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://synthetic-redis.upstash.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "synthetic-token");
    resetServerEnvForTests();
    resetRateLimitForTests();
    // Redis REST calls hang and ignore abort, so the SDK's own timeout wins.
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    vi.useFakeTimers();
    const pending = checkRateLimit("global", "all");
    await vi.advanceTimersByTimeAsync(UPSTASH_TIMEOUT_MS + 10);
    expect(await pending).toEqual({ status: "unavailable" });
    expect(fetchMock).toHaveBeenCalled();
  });
});
