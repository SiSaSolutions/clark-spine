// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type * as Deployment from "@/lib/deployment";
import type * as RateLimit from "@/lib/rate-limit";
import type * as SubmissionStore from "@/lib/submission-store";

/**
 * NODE_ENV feeds the REAL deployment classifier through this overlay: setting
 * it on the test process would swap React to its production server build.
 */
const platform = vi.hoisted(() => ({ env: {} as Record<string, string> }));
vi.mock("@/lib/deployment", async (importOriginal) => {
  const real = await importOriginal<typeof Deployment>();
  return {
    ...real,
    deploymentPolicy: () =>
      real.resolveDeploymentPolicy({ ...process.env, ...platform.env }),
  };
});

/**
 * Route-level tests for /api/inquiry through the REAL modules (deployment
 * policy, readiness, request guard, Turnstile verification, duplicate store,
 * delivery policy, Resend SDK). Only the network is replaced: a router stub
 * answers Cloudflare siteverify and the Resend API, and records every request,
 * so assertions are about what would actually leave the server.
 */

const OVERRIDE = "qa-inbox@example.com";
const TOKEN = "synthetic-turnstile-token";

const validBody = {
  firstName: "Ana",
  lastName: "Lopez",
  email: "ana.synthetic@example.net",
  phone: "9085551234",
  subject: "",
  message: "I have a question about insurance.",
  company: "",
  turnstileToken: TOKEN,
};

/** Local tier, redirect mode — the configuration a developer uses for real-inbox checks. */
const LOCAL_REDIRECT = {
  NODE_ENV: "production", // a local production build
  EMAIL_DELIVERY: "redirect",
  DEV_EMAIL_OVERRIDE: OVERRIDE,
  RESEND_API_KEY: "re_synthetic_test_key",
  INQUIRY_FROM_EMAIL: "website@mail.example.org",
  INQUIRY_OWNER_EMAIL: "frontdesk@example.org",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAA-synthetic-site-key",
  TURNSTILE_SECRET_KEY: "0x4AAAAAAA-synthetic-secret",
};

type Verdict = Record<string, unknown> | number;

interface Network {
  siteverify: URLSearchParams[];
  resend: {
    idempotencyKey: string | null;
    body: { to: string; reply_to?: string; subject: string };
  }[];
  other: string[];
}

function network({
  verdict = { success: true, hostname: "localhost", action: "contact" } as Verdict,
  resendStatus = [200] as number[],
  resendDelayMs = 0,
} = {}): Network {
  const log: Network = { siteverify: [], resend: [], other: [] };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === "https://challenges.cloudflare.com/turnstile/v0/siteverify") {
        log.siteverify.push(new URLSearchParams(init?.body as URLSearchParams));
        return typeof verdict === "number"
          ? new Response("{}", { status: verdict })
          : Response.json(verdict);
      }
      if (url === "https://api.resend.com/emails") {
        log.resend.push({
          idempotencyKey: new Headers(init?.headers).get("idempotency-key"),
          body: JSON.parse(String(init?.body)),
        });
        if (resendDelayMs) await new Promise((r) => setTimeout(r, resendDelayMs));
        const status = resendStatus.length > 1 ? resendStatus.shift()! : resendStatus[0]!;
        return status === 200
          ? Response.json({ id: "email_1" })
          : Response.json(
              { name: "internal_server_error", statusCode: status },
              { status },
            );
      }
      log.other.push(url);
      throw new Error(`unexpected request ${url}`);
    }),
  );
  return log;
}

async function loadRoute(env: Record<string, string> = LOCAL_REDIRECT) {
  vi.resetModules();
  const { NODE_ENV, ...rest } = env;
  platform.env = NODE_ENV ? { NODE_ENV } : {};
  for (const [key, value] of Object.entries(rest)) vi.stubEnv(key, value);
  return import("./route");
}

function request(
  body: unknown,
  {
    contentType = "application/json",
    headers = { "sec-fetch-site": "same-origin" } as Record<string, string>,
    method = "POST",
  } = {},
) {
  return new NextRequest("http://localhost:3000/api/inquiry?locale=es", {
    method,
    headers: { "content-type": contentType, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

let logs: ReturnType<typeof vi.spyOn>[] = [];
beforeEach(() => {
  logs = (["log", "warn", "error", "info"] as const).map((m) =>
    vi.spyOn(console, m).mockImplementation(() => {}),
  );
});
afterEach(() => {
  // Logs never carry submitted data, tokens, or secrets.
  const logged = JSON.stringify(logs.flatMap((s) => s.mock.calls));
  for (const secret of [
    TOKEN,
    validBody.email,
    validBody.message,
    "re_synthetic_test_key",
  ]) {
    expect(logged).not.toContain(secret);
  }
  platform.env = {};
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/inquiry — accepted submissions", () => {
  it("verifies, then sends both emails ONLY to the controlled inbox (local production build)", async () => {
    const net = network();
    const { POST } = await loadRoute();
    const response = await POST(request(validBody));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(response.headers.get("cache-control")).toBe("no-store");

    expect(net.siteverify).toHaveLength(1);
    expect(net.siteverify[0]?.get("response")).toBe(TOKEN);
    expect(net.siteverify[0]?.has("remoteip")).toBe(false); // untrusted off Vercel
    expect(net.resend.map((r) => r.body.to)).toEqual([OVERRIDE, OVERRIDE]);
    expect(net.resend.map((r) => r.body.reply_to)).toEqual([OVERRIDE, undefined]);
    const keys = net.resend.map((r) => r.idempotencyKey);
    expect(keys[0]).toMatch(/^inquiry-office\/[0-9a-f]{40}$/);
    expect(keys[1]).toMatch(/^inquiry-confirmation\/[0-9a-f]{40}$/);
    expect(net.other).toEqual([]);
  });

  it("a replay of a delivered submission returns success without sending again", async () => {
    const net = network();
    const { POST } = await loadRoute();
    expect((await POST(request(validBody))).status).toBe(200);
    const second = await POST(request(validBody));
    expect(second.status).toBe(200);
    expect(net.resend).toHaveLength(2);
  });

  it("concurrent identical submissions produce exactly one office notification", async () => {
    const net = network({ resendDelayMs: 30 });
    const { POST } = await loadRoute();
    const responses = await Promise.all([1, 2, 3].map(() => POST(request(validBody))));
    const statuses = responses.map((r) => r.status).sort();
    expect(statuses.filter((s) => s === 200)).toHaveLength(1);
    expect(statuses.filter((s) => s === 409)).toHaveLength(2);
    expect(
      net.resend.filter((r) => r.idempotencyKey?.startsWith("inquiry-office/")),
    ).toHaveLength(1);
  });

  it("after a provider failure, the retry reuses the same idempotency key", async () => {
    const net = network({ resendStatus: [500, 200] });
    const { POST } = await loadRoute();
    const first = await POST(request(validBody));
    expect(first.status).toBe(502);
    expect(await first.json()).toEqual({ ok: false, error: "send_failed" });
    expect((await POST(request(validBody))).status).toBe(200);
    expect(net.resend[0]?.idempotencyKey).toBe(net.resend[1]?.idempotencyKey);
  });

  it("partial success (confirmation fails) is still a success", async () => {
    const net = network({ resendStatus: [200, 500] });
    const { POST } = await loadRoute();
    expect((await POST(request(validBody))).status).toBe(200);
    expect(net.resend).toHaveLength(2);
  });

  it("a hosted preview redirects to the controlled inbox; claiming production disables it", async () => {
    vi.doMock("@/lib/rate-limit", async (orig) => ({
      ...(await orig<typeof RateLimit>()),
      checkRateLimit: vi.fn(async () => ({ status: "allowed" })),
      getRedis: () => null,
    }));
    vi.doMock("@/lib/submission-store", async (orig) => {
      const real = await orig<typeof SubmissionStore>();
      const store = real.memorySubmissionStore();
      return { ...real, submissionStore: () => store };
    });
    const PREVIEW = {
      ...LOCAL_REDIRECT,
      VERCEL: "1",
      VERCEL_ENV: "preview",
      VERCEL_REGION: "iad1",
      VERCEL_URL: "clark-spine-abc.vercel.app",
      UPSTASH_REDIS_REST_URL: "https://synthetic-redis.upstash.test",
      UPSTASH_REDIS_REST_TOKEN: "synthetic",
      RATE_LIMIT_SALT: "x".repeat(40),
    };
    const verdict = {
      success: true,
      hostname: "clark-spine-abc.vercel.app",
      action: "contact",
    };

    let net = network({ verdict });
    let { POST } = await loadRoute(PREVIEW);
    const ok = await POST(
      request(validBody, {
        headers: { "sec-fetch-site": "same-origin", "x-real-ip": "203.0.113.5" },
      }),
    );
    expect(ok.status).toBe(200);
    expect(net.resend.map((r) => r.body.to)).toEqual([OVERRIDE, OVERRIDE]);
    expect(net.siteverify[0]?.get("remoteip")).toBe("203.0.113.5");

    vi.unstubAllEnvs();
    net = network({ verdict });
    ({ POST } = await loadRoute({
      ...PREVIEW,
      DEPLOYMENT_ENV: "production",
      EMAIL_DELIVERY: "live",
    }));
    expect((await POST(request(validBody))).status).toBe(503);
    expect(net.resend).toHaveLength(0);
    vi.doUnmock("@/lib/rate-limit");
    vi.doUnmock("@/lib/submission-store");
  });
});

describe("POST /api/inquiry — rejected requests send nothing", () => {
  async function expectRejected(
    req: NextRequest,
    status: number,
    error: string,
    opts: Parameters<typeof network>[0] = {},
    env?: Record<string, string>,
  ) {
    const net = network(opts);
    const { POST } = await loadRoute(env);
    const response = await POST(req);
    expect(response.status).toBe(status);
    expect((await response.json()).error).toBe(error);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(net.resend).toHaveLength(0);
    return net;
  }

  it("unsupported media types → 415", async () => {
    for (const contentType of [
      "text/plain",
      "application/json-patch+json",
      "multipart/form-data",
    ]) {
      await expectRejected(
        request(validBody, { contentType }),
        415,
        "unsupported_media_type",
      );
    }
  });

  it("cross-site or header-less requests → 403", async () => {
    await expectRejected(
      request(validBody, { headers: { "sec-fetch-site": "cross-site" } }),
      403,
      "forbidden",
    );
    await expectRejected(
      request(validBody, {
        headers: { origin: "https://evil.example", host: "evil.example" },
      }),
      403,
      "forbidden",
    );
    await expectRejected(request(validBody, { headers: {} }), 403, "forbidden");
  });

  it("multibyte bodies over 16 KB of UTF-8 → 413 before any provider call", async () => {
    const net = await expectRejected(
      request({ ...validBody, message: "é".repeat(9000) }),
      413,
      "payload_too_large",
    );
    expect(net.siteverify).toHaveLength(0);
  });

  it("malformed JSON and non-object payloads → 400", async () => {
    for (const body of ["{not json", "[]", "null", '"string"', "42"]) {
      await expectRejected(request(body), 400, "invalid_request");
    }
  });

  it("invalid shapes, types, and oversized fields → 422", async () => {
    for (const body of [
      { ...validBody, email: ["a@b.co"] },
      { ...validBody, firstName: 42 },
      { ...validBody, firstName: "Ana\r\nBcc: x@y.z" },
      { ...validBody, email: "a@b.co\r\nBcc: victim@example.com" },
      { ...validBody, subject: "x".repeat(121) },
      { ...validBody, turnstileToken: "t".repeat(2049) },
    ]) {
      await expectRejected(request(body), 422, "validation");
    }
  });

  it("the honeypot is accepted silently without verification or email", async () => {
    const net = network();
    const { POST } = await loadRoute();
    const response = await POST(request({ ...validBody, company: "Spam Inc" }));
    expect(response.status).toBe(200);
    expect(net.siteverify).toHaveLength(0);
    expect(net.resend).toHaveLength(0);
  });

  it("CAPTCHA context mismatch → 400 captcha", async () => {
    await expectRejected(request(validBody), 400, "captcha", {
      verdict: { success: true, hostname: "evil.example", action: "contact" },
    });
    await expectRejected(request(validBody), 400, "captcha", {
      verdict: { success: true, hostname: "localhost", action: "other" },
    });
    await expectRejected(request(validBody), 400, "captcha", {
      verdict: { success: false, "error-codes": ["timeout-or-duplicate"] },
    });
  });

  it("CAPTCHA provider outage → 503 verification_unavailable", async () => {
    const net = await expectRejected(
      request(validBody),
      503,
      "verification_unavailable",
      {
        verdict: 500,
      },
    );
    expect(net.siteverify).toHaveLength(2);
  });

  it("contradictory configuration (local build claiming production + live) → 503, zero egress", async () => {
    const net = await expectRejected(
      request(validBody),
      503,
      "unavailable",
      {},
      {
        ...LOCAL_REDIRECT,
        DEPLOYMENT_ENV: "production",
        EMAIL_DELIVERY: "live",
      },
    );
    expect(net.siteverify).toHaveLength(0);
  });

  it("dummy Turnstile keys on a hosted deployment → 503", async () => {
    await expectRejected(
      request(validBody),
      503,
      "unavailable",
      {},
      {
        ...LOCAL_REDIRECT,
        VERCEL: "1",
        VERCEL_ENV: "preview",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
        TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
        UPSTASH_REDIS_REST_URL: "https://synthetic-redis.upstash.test",
        UPSTASH_REDIS_REST_TOKEN: "synthetic",
        RATE_LIMIT_SALT: "x".repeat(40),
      },
    );
  });

  it("a configured but unreachable rate limiter fails closed even locally", async () => {
    vi.doMock("@/lib/rate-limit", async (orig) => ({
      ...(await orig<typeof RateLimit>()),
      checkRateLimit: vi.fn(async () => ({ status: "unavailable" })),
    }));
    await expectRejected(
      request(validBody),
      503,
      "unavailable",
      {},
      {
        ...LOCAL_REDIRECT,
        UPSTASH_REDIS_REST_URL: "https://synthetic-redis.upstash.test",
        UPSTASH_REDIS_REST_TOKEN: "synthetic",
      },
    );
    vi.doUnmock("@/lib/rate-limit");
  });

  it("an exhausted limit → 429 with Retry-After", async () => {
    vi.doMock("@/lib/rate-limit", async (orig) => ({
      ...(await orig<typeof RateLimit>()),
      checkRateLimit: vi.fn(async () => ({ status: "limited", retryAfterSeconds: 42 })),
    }));
    network();
    const { POST } = await loadRoute();
    const response = await POST(request(validBody));
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("42");
    expect(await response.json()).toEqual({
      ok: false,
      error: "rate_limited",
      retryAfter: 42,
    });
    vi.doUnmock("@/lib/rate-limit");
  });

  it("every other method → 405 with Allow: POST and no CORS headers", async () => {
    network();
    const route = await loadRoute();
    for (const handler of [
      route.GET,
      route.HEAD,
      route.PUT,
      route.PATCH,
      route.DELETE,
      route.OPTIONS,
    ]) {
      const response = handler();
      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("POST");
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(response.headers.get("access-control-allow-origin")).toBeNull();
    }
  });
});
