import { describe, expect, it } from "vitest";

import {
  buildContentSecurityPolicy,
  isHttpsRequest,
  staticSecurityHeaders,
} from "./headers";

describe("isHttpsRequest", () => {
  it("trusts the edge's forwarded protocol", () => {
    expect(isHttpsRequest(new URL("http://example.com/en"), "https")).toBe(true);
    expect(isHttpsRequest(new URL("http://example.com/en"), "https, http")).toBe(true);
  });

  it("accepts a direct HTTPS URL", () => {
    expect(isHttpsRequest(new URL("https://example.com/en"), null)).toBe(true);
  });

  it("treats a plain-HTTP local server as insecure", () => {
    expect(isHttpsRequest(new URL("http://localhost:3000/en"), null)).toBe(false);
    expect(isHttpsRequest(new URL("http://localhost:3000/en"), "http")).toBe(false);
  });
});

describe("buildContentSecurityPolicy", () => {
  it("upgrades insecure requests only for production over HTTPS", () => {
    expect(buildContentSecurityPolicy("n", false, true)).toContain(
      "upgrade-insecure-requests",
    );
    // `npm start` over http://localhost: must not upgrade (breaks Safari).
    expect(buildContentSecurityPolicy("n", false, false)).not.toContain(
      "upgrade-insecure-requests",
    );
    expect(buildContentSecurityPolicy("n", true, false)).not.toContain(
      "upgrade-insecure-requests",
    );
  });

  it("keeps dev-only relaxations out of production", () => {
    const csp = buildContentSecurityPolicy("n", false, true);
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("'nonce-n'");
  });
});

describe("staticSecurityHeaders", () => {
  it("never sends HSTS statically (middleware sends it over HTTPS only)", () => {
    const keys = staticSecurityHeaders().map((h) => h.key);
    expect(keys).not.toContain("Strict-Transport-Security");
    expect(keys).toContain("X-Content-Type-Options");
  });
});
