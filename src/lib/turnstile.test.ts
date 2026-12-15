// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  allowedTurnstileHostnames,
  turnstileConfigIssues,
  verifyTurnstile,
} from "./turnstile";

const PASS_SECRET = "1x0000000000000000000000000000000AA";
const REAL_SECRET = "0x4AAAAAAA-synthetic-test-secret";
const TOKEN = "XXXX.DUMMY.TOKEN.XXXX";

const local = { tier: "local" } as const;
const preview = { tier: "preview" } as const;
const production = { tier: "production" } as const;

function siteverify(...responses: (Record<string, unknown> | number | Error)[]) {
  const calls: URLSearchParams[] = [];
  const fetchImpl = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
    calls.push(new URLSearchParams(init?.body as URLSearchParams));
    const next = responses.length > 1 ? responses.shift()! : responses[0]!;
    if (next instanceof Error) throw next;
    if (typeof next === "number") return new Response("{}", { status: next });
    return Response.json(next);
  }) as unknown as typeof fetch;
  return { fetchImpl, calls };
}

const realEnv = (extra: Record<string, string> = {}) => ({
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAA-synthetic-site-key",
  TURNSTILE_SECRET_KEY: REAL_SECRET,
  TURNSTILE_ALLOWED_HOSTNAMES: "www.clarkspine.com",
  ...extra,
});

afterEach(() => vi.restoreAllMocks());

describe("verifyTurnstile", () => {
  it("accepts a token issued for an allowed hostname and the contact action", async () => {
    const { fetchImpl, calls } = siteverify({
      success: true,
      hostname: "www.clarkspine.com",
      action: "contact",
    });
    const result = await verifyTurnstile(TOKEN, {
      policy: production,
      env: realEnv(),
      fetchImpl,
      remoteIp: "203.0.113.9",
    });
    expect(result).toEqual({ status: "verified" });
    expect(calls[0]?.get("secret")).toBe(REAL_SECRET);
    expect(calls[0]?.get("remoteip")).toBe("203.0.113.9");
    expect(calls[0]?.get("idempotency_key")).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("rejects a success for another hostname (context mismatch)", async () => {
    const { fetchImpl } = siteverify({
      success: true,
      hostname: "evil.example",
      action: "contact",
    });
    expect(
      await verifyTurnstile(TOKEN, { policy: production, env: realEnv(), fetchImpl }),
    ).toEqual({
      status: "rejected",
      codes: ["hostname-mismatch"],
    });
  });

  it("rejects a success for another action, or with no action", async () => {
    for (const action of ["login", undefined]) {
      const { fetchImpl } = siteverify({
        success: true,
        hostname: "www.clarkspine.com",
        action,
      });
      expect(
        (await verifyTurnstile(TOKEN, { policy: production, env: realEnv(), fetchImpl }))
          .status,
      ).toBe("rejected");
    }
  });

  it("does not let the dummy response shape (example.com, no action) pass with a real secret", async () => {
    const { fetchImpl } = siteverify({ success: true, hostname: "example.com" });
    expect(
      (await verifyTurnstile(TOKEN, { policy: production, env: realEnv(), fetchImpl }))
        .status,
    ).toBe("rejected");
  });

  it("accepts Cloudflare's dummy secret only on local/CI", async () => {
    const env = {
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      TURNSTILE_SECRET_KEY: PASS_SECRET,
    };
    const { fetchImpl } = siteverify({ success: true, hostname: "example.com" });
    expect(await verifyTurnstile(TOKEN, { policy: local, env, fetchImpl })).toEqual({
      status: "verified",
    });
    const hosted = siteverify({ success: true, hostname: "example.com" });
    for (const policy of [preview, production]) {
      expect(
        await verifyTurnstile(TOKEN, { policy, env, fetchImpl: hosted.fetchImpl }),
      ).toEqual({
        status: "unavailable",
        codes: ["not-configured"],
      });
    }
    expect(hosted.fetchImpl).not.toHaveBeenCalled();
  });

  it("rejects spent/expired tokens", async () => {
    const { fetchImpl } = siteverify({
      success: false,
      "error-codes": ["timeout-or-duplicate"],
    });
    expect(
      await verifyTurnstile(TOKEN, { policy: production, env: realEnv(), fetchImpl }),
    ).toEqual({
      status: "rejected",
      codes: ["timeout-or-duplicate"],
    });
  });

  it("bounds the token before any provider call", async () => {
    const { fetchImpl } = siteverify({ success: true });
    for (const token of ["", "x".repeat(2049)]) {
      expect(
        (await verifyTurnstile(token, { policy: production, env: realEnv(), fetchImpl }))
          .status,
      ).toBe("rejected");
    }
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("retries once on provider errors with the SAME idempotency key, then fails closed", async () => {
    const { fetchImpl, calls } = siteverify(500, 503);
    expect(
      await verifyTurnstile(TOKEN, { policy: production, env: realEnv(), fetchImpl }),
    ).toEqual({ status: "unavailable", codes: ["http-503"] });
    expect(calls).toHaveLength(2);
    expect(calls[0]?.get("idempotency_key")).toBe(calls[1]?.get("idempotency_key"));
  });

  it("recovers when the retry succeeds", async () => {
    const { fetchImpl } = siteverify(
      { success: false, "error-codes": ["internal-error"] },
      { success: true, hostname: "www.clarkspine.com", action: "contact" },
    );
    expect(
      (await verifyTurnstile(TOKEN, { policy: production, env: realEnv(), fetchImpl }))
        .status,
    ).toBe("verified");
  });

  it("treats network failure, timeouts, and malformed responses as unavailable", async () => {
    const network = siteverify(new Error("ECONNRESET"));
    expect(
      (
        await verifyTurnstile(TOKEN, {
          policy: production,
          env: realEnv(),
          fetchImpl: network.fetchImpl,
        })
      ).status,
    ).toBe("unavailable");
    expect(network.calls).toHaveLength(2);

    for (const body of [{ success: "yes" }, { success: true, hostname: 42 }, []]) {
      const { fetchImpl } = siteverify(body as Record<string, unknown>);
      expect(
        await verifyTurnstile(TOKEN, { policy: production, env: realEnv(), fetchImpl }),
      ).toEqual({
        status: "unavailable",
        codes: ["malformed-response"],
      });
    }
  });

  it("aborts a hanging verification request", async () => {
    const signals: AbortSignal[] = [];
    const fetchImpl = vi.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_, reject) => {
          signals.push(init!.signal!);
          init!.signal!.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    ) as unknown as typeof fetch;
    const result = await verifyTurnstile(TOKEN, {
      policy: production,
      env: realEnv(),
      fetchImpl,
      timeoutMs: 20,
    });
    expect(result).toEqual({ status: "unavailable", codes: ["network-or-timeout"] });
    expect(signals).toHaveLength(2);
    expect(signals.every((signal) => signal.aborted)).toBe(true);
  });

  it("reports secret problems as unavailable, not as the visitor's fault", async () => {
    const { fetchImpl } = siteverify({
      success: false,
      "error-codes": ["invalid-input-secret"],
    });
    expect(
      (await verifyTurnstile(TOKEN, { policy: production, env: realEnv(), fetchImpl }))
        .status,
    ).toBe("unavailable");
  });

  it("never logs the token or secret", async () => {
    const spies = (["log", "warn", "error", "info"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    const { fetchImpl } = siteverify(500);
    await verifyTurnstile("secret-token-value", {
      policy: production,
      env: realEnv(),
      fetchImpl,
    });
    const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls));
    expect(logged).not.toContain("secret-token-value");
    expect(logged).not.toContain(REAL_SECRET);
  });
});

describe("turnstile configuration", () => {
  it("rejects dummy keys on hosted deployments", () => {
    const env = {
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
      TURNSTILE_SECRET_KEY: PASS_SECRET,
    };
    expect(turnstileConfigIssues(local, env)).toEqual([]);
    expect(turnstileConfigIssues(preview, env)).toEqual(
      expect.arrayContaining(["NEXT_PUBLIC_TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY"]),
    );
    expect(turnstileConfigIssues(production, env).length).toBeGreaterThan(0);
  });

  it("derives allowed hostnames from trusted configuration per tier", () => {
    expect(allowedTurnstileHostnames(local, {})).toEqual(["localhost", "127.0.0.1"]);
    expect(
      allowedTurnstileHostnames(production, {
        NEXT_PUBLIC_SITE_URL: "https://www.clarkspine.com",
        VERCEL_PROJECT_PRODUCTION_URL: "clark-spine.vercel.app",
        VERCEL_URL: "clark-spine-abc.vercel.app",
      }),
    ).toEqual(["www.clarkspine.com", "clark-spine.vercel.app"]);
    expect(
      allowedTurnstileHostnames(preview, {
        VERCEL_URL: "clark-spine-abc.vercel.app",
        VERCEL_BRANCH_URL: "clark-spine-git-x.vercel.app",
      }),
    ).toEqual(["clark-spine-abc.vercel.app", "clark-spine-git-x.vercel.app"]);
    expect(
      allowedTurnstileHostnames(production, {
        TURNSTILE_ALLOWED_HOSTNAMES: " WWW.ClarkSpine.com ,bad host",
      }),
    ).toEqual(["www.clarkspine.com"]);
  });

  it("requires hostnames for a real secret", () => {
    expect(
      turnstileConfigIssues(production, {
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAA-site",
        TURNSTILE_SECRET_KEY: REAL_SECRET,
      }),
    ).toContain("TURNSTILE_ALLOWED_HOSTNAMES");
  });
});
