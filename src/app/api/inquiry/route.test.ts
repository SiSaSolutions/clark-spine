// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Route-level tests for /api/inquiry. Email delivery and the rate limiter are
 * mocked (no real mail is ever sent); Cloudflare siteverify is mocked with the
 * responses documented for Turnstile's official test secrets.
 */
const sendInquiryEmails = vi.fn();
vi.mock("@/lib/email", () => ({ sendInquiryEmails }));
vi.mock("@/lib/rate-limit", () => ({
  checkInquiryRateLimit: vi.fn(async () => ({ success: true })),
}));

// Cloudflare's documented dummy secrets (always pass / always fail / spent).
const PASS_SECRET = "1x0000000000000000000000000000000AA";
const FAIL_SECRET = "2x0000000000000000000000000000000AA";
const SPENT_SECRET = "3x0000000000000000000000000000000AA";

const validBody = {
  firstName: "Ana",
  lastName: "Lopez",
  email: "ana@example.com",
  phone: "9085551234",
  subject: "",
  message: "I have a question about insurance.",
  company: "",
  turnstileToken: "XXXX.DUMMY.TOKEN.XXXX",
};

function siteverifyFor(secret: string) {
  return vi.fn(async (_url: string, init: RequestInit) => {
    const sent = new URLSearchParams(init.body as URLSearchParams);
    expect(sent.get("secret")).toBe(secret);
    const result =
      secret === PASS_SECRET
        ? { success: true }
        : secret === SPENT_SECRET
          ? { success: false, "error-codes": ["timeout-or-duplicate"] }
          : { success: false, "error-codes": ["invalid-input-response"] };
    return new Response(JSON.stringify(result), { status: 200 });
  });
}

async function post(
  body: unknown,
  { secret, contentType = "application/json" }: { secret?: string; contentType?: string },
) {
  vi.resetModules();
  vi.stubEnv("TURNSTILE_SECRET_KEY", secret ?? "");
  if (!secret) delete process.env.TURNSTILE_SECRET_KEY;
  const { POST } = await import("./route");
  const request = new NextRequest("http://localhost/api/inquiry?locale=es", {
    method: "POST",
    headers: { "content-type": contentType },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const response = await POST(request);
  return { status: response.status, json: await response.json(), response };
}

beforeEach(() => {
  sendInquiryEmails.mockReset();
  sendInquiryEmails.mockResolvedValue({ ok: true });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/inquiry", () => {
  it("sends (mocked) email only after a valid verification", async () => {
    vi.stubGlobal("fetch", siteverifyFor(PASS_SECRET));
    const { status, json, response } = await post(validBody, { secret: PASS_SECRET });
    expect(status).toBe(200);
    expect(json.ok).toBe(true);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(sendInquiryEmails).toHaveBeenCalledTimes(1);
    expect(sendInquiryEmails.mock.calls[0]?.[1]).toBe("es");
  });

  it("rejects an invalid token with a generic captcha error", async () => {
    vi.stubGlobal("fetch", siteverifyFor(FAIL_SECRET));
    const { status, json } = await post(validBody, { secret: FAIL_SECRET });
    expect(status).toBe(400);
    expect(json).toEqual({ ok: false, error: "captcha" });
    expect(sendInquiryEmails).not.toHaveBeenCalled();
  });

  it("rejects an expired or already-spent token", async () => {
    vi.stubGlobal("fetch", siteverifyFor(SPENT_SECRET));
    const { status, json } = await post(validBody, { secret: SPENT_SECRET });
    expect(status).toBe(400);
    expect(json.error).toBe("captcha");
    expect(sendInquiryEmails).not.toHaveBeenCalled();
  });

  it("fails closed with verification_unavailable when the secret is missing", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { status, json } = await post(validBody, {});
    expect(status).toBe(503);
    expect(json).toEqual({ ok: false, error: "verification_unavailable" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendInquiryEmails).not.toHaveBeenCalled();
  });

  it("fails closed when siteverify is unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    const { status, json } = await post(validBody, { secret: PASS_SECRET });
    expect(status).toBe(400);
    expect(json.error).toBe("captcha");
    expect(sendInquiryEmails).not.toHaveBeenCalled();
  });

  it("requires a token before calling siteverify", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { status, json } = await post(
      { ...validBody, turnstileToken: "" },
      { secret: PASS_SECRET },
    );
    expect(status).toBe(422);
    expect(json.fieldErrors).toHaveProperty("turnstileToken");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("silently accepts honeypot submissions without verifying or sending", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { status } = await post(
      { ...validBody, company: "Spam Inc" },
      { secret: PASS_SECRET },
    );
    expect(status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendInquiryEmails).not.toHaveBeenCalled();
  });

  it("keeps the content-type and size controls", async () => {
    expect(
      (await post("x", { secret: PASS_SECRET, contentType: "text/plain" })).status,
    ).toBe(415);
    const huge = { ...validBody, message: "a".repeat(17 * 1024) };
    expect((await post(huge, { secret: PASS_SECRET })).status).toBe(413);
  });
});

describe("contactFormSiteKey", () => {
  async function siteKeyWith(env: Record<string, string | undefined>) {
    vi.resetModules();
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[key];
      else vi.stubEnv(key, value);
    }
    const { contactFormSiteKey } = await import("@/lib/turnstile");
    return contactFormSiteKey();
  }

  it("returns the runtime site key when site key and secret are both set", async () => {
    expect(
      await siteKeyWith({
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
        TURNSTILE_SECRET_KEY: PASS_SECRET,
      }),
    ).toBe("1x00000000000000000000AA");
  });

  it("returns empty (form shows the phone fallback) when either is missing", async () => {
    expect(
      await siteKeyWith({
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
        TURNSTILE_SECRET_KEY: PASS_SECRET,
      }),
    ).toBe("");
    expect(
      await siteKeyWith({
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
        TURNSTILE_SECRET_KEY: undefined,
      }),
    ).toBe("");
  });
});
