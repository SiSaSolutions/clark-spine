// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  contactFormSiteKey,
  contactReadiness,
  resetContactWarningForTests,
} from "./contact-config";
import { resetServerEnvForTests } from "./env";
import { resetAlertsForTests } from "./ops-alert";

const LOCAL_CAPTURE = {
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
  TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
};

function env(values: Record<string, string>) {
  for (const [k, v] of Object.entries(values)) vi.stubEnv(k, v);
  resetServerEnvForTests();
}

beforeEach(() => {
  resetContactWarningForTests();
  resetAlertsForTests();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetServerEnvForTests();
});

describe("contactReadiness", () => {
  it("local with Cloudflare dummy keys and the capture sink is ready", () => {
    env(LOCAL_CAPTURE);
    expect(contactReadiness()).toMatchObject({ available: true, reasons: [] });
    expect(contactFormSiteKey()).toBe("1x00000000000000000000AA");
  });

  it("is unavailable without Turnstile keys (phone fallback)", () => {
    env({});
    expect(contactReadiness().available).toBe(false);
    expect(contactFormSiteKey()).toBe("");
  });

  it("a hosted preview needs explicit delivery, Upstash, a real salt, and real keys", () => {
    env({ ...LOCAL_CAPTURE, VERCEL: "1", VERCEL_ENV: "preview" });
    const { available, reasons } = contactReadiness();
    expect(available).toBe(false);
    expect(reasons).toEqual(
      expect.arrayContaining([
        "EMAIL_DELIVERY",
        "UPSTASH_REDIS_REST_URL",
        "RATE_LIMIT_SALT",
        "TURNSTILE_SECRET_KEY",
        "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
      ]),
    );
    expect(contactFormSiteKey()).toBe("");
  });

  it("raises one [alert] line with variable names only", () => {
    const warn = vi.mocked(console.error);
    env({
      ...LOCAL_CAPTURE,
      EMAIL_DELIVERY: "redirect",
      DEV_EMAIL_OVERRIDE: "",
      RESEND_API_KEY: "re_secret_value",
    });
    contactReadiness();
    contactReadiness();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/^\[alert\] contact_form_disabled /);
    expect(JSON.stringify(warn.mock.calls)).not.toContain("re_secret_value");
  });
});

describe("empty configuration values", () => {
  it("treats empty strings as unset instead of breaking validation", () => {
    env({
      ...LOCAL_CAPTURE,
      INQUIRY_OWNER_EMAIL: "",
      DEV_EMAIL_OVERRIDE: "",
      RESEND_API_KEY: "",
    });
    expect(contactReadiness()).toMatchObject({ available: true });
  });
});
