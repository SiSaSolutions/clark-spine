// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Outcome mapping for checkRateLimit with the Upstash SDK class replaced
 * (`limit` is an instance field, so it cannot be spied on the prototype).
 * The installed SDK's real timeout behavior is covered, unmocked, in
 * rate-limit.sdk.test.ts.
 */
const limit = vi.hoisted(() => vi.fn());
vi.mock("@upstash/ratelimit", () => {
  class Ratelimit {
    limit = limit;
    static slidingWindow = () => ({});
  }
  return { Ratelimit };
});

import { resetServerEnvForTests } from "./env";
import { checkRateLimit, resetRateLimitForTests } from "./rate-limit";

const response = (over: Record<string, unknown>) => ({
  success: true,
  limit: 5,
  remaining: 4,
  reset: Date.now() + 1000,
  pending: Promise.resolve(),
  ...over,
});

function configure(configured: boolean) {
  if (configured) {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://synthetic-redis.upstash.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "synthetic-token");
  }
  resetServerEnvForTests();
  resetRateLimitForTests();
}

beforeEach(() => {
  limit.mockReset();
  configure(false);
});
afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvForTests();
  resetRateLimitForTests();
});

describe("checkRateLimit", () => {
  it("is unavailable (fail closed) when Upstash is not configured", async () => {
    expect(await checkRateLimit("ip", "id")).toEqual({ status: "unavailable" });
    expect(limit).not.toHaveBeenCalled();
  });

  it("allows within the limit", async () => {
    configure(true);
    limit.mockResolvedValue(response({}));
    expect(await checkRateLimit("ip", "id")).toEqual({ status: "allowed" });
  });

  it("reports a genuinely exhausted limit with a bounded Retry-After", async () => {
    configure(true);
    limit.mockResolvedValue(
      response({ success: false, remaining: 0, reset: Date.now() + 30_500 }),
    );
    const outcome = await checkRateLimit("recipient", "id");
    expect(outcome.status).toBe("limited");
    if (outcome.status === "limited") {
      expect(outcome.retryAfterSeconds).toBeGreaterThanOrEqual(30);
      expect(outcome.retryAfterSeconds).toBeLessThanOrEqual(31);
    }
  });

  it("treats a cache block as a genuine limit", async () => {
    configure(true);
    limit.mockResolvedValue(
      response({ success: false, reason: "cacheBlock", reset: Date.now() + 5000 }),
    );
    expect((await checkRateLimit("ip", "id")).status).toBe("limited");
  });

  it("treats the SDK's timeout pass (success: true, reason: 'timeout') as unavailable", async () => {
    configure(true);
    limit.mockResolvedValue(response({ success: true, reason: "timeout", reset: 0 }));
    expect(await checkRateLimit("ip", "id")).toEqual({ status: "unavailable" });
  });

  it("is unavailable when Upstash errors", async () => {
    configure(true);
    limit.mockRejectedValue(new Error("WRONGPASS"));
    expect(await checkRateLimit("ip", "id")).toEqual({ status: "unavailable" });
  });

  it("maps concurrent outcomes independently", async () => {
    configure(true);
    let remaining = 2;
    limit.mockImplementation(async () => response({ success: remaining-- > 0 }));
    const outcomes = await Promise.all(
      Array.from({ length: 5 }, () => checkRateLimit("ip", "same")),
    );
    expect(outcomes.filter((o) => o.status === "allowed")).toHaveLength(2);
    expect(outcomes.filter((o) => o.status === "limited")).toHaveLength(3);
  });
});
