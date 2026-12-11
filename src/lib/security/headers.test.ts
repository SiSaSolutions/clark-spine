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

  it("allows the Aloha embeds with precise origins and keeps strict scripts", () => {
    const csp = buildContentSecurityPolicy("n", false, true);
    const directive = (name: string) =>
      csp
        .split("; ")
        .find((d) => d.startsWith(`${name} `))
        ?.split(" ")
        .slice(1) ?? [];

    expect(directive("script-src")).toEqual(
      expect.arrayContaining(["'self'", "'nonce-n'", "'strict-dynamic'"]),
    );
    expect(directive("script-src")).not.toContain("'unsafe-inline'");
    expect(directive("style-src")).toContain("https://cdn.reviewwave.com");
    expect(directive("connect-src")).toContain("https://app.reviewwave.com");
    expect(directive("img-src")).toContain("https://cdn.reviewwave.com");
    expect(directive("frame-src")).toEqual(
      expect.arrayContaining(["https://www.google.com", "https://cdn.reviewwave.com"]),
    );
    expect(directive("frame-ancestors")).toEqual(["'none'"]);
    expect(directive("form-action")).toEqual(["'self'"]);
    // The vendor's hard-coded http image origin is never allowed over HTTPS
    // (upgrade-insecure-requests upgrades it there); only on plain-HTTP servers.
    expect(csp).not.toContain("http://cdn.reviewwave.com");
    expect(buildContentSecurityPolicy("n", false, false)).toContain(
      "http://cdn.reviewwave.com",
    );
    // Turnstile for the Contact form: frame + CSP2 script fallback.
    expect(directive("frame-src")).toContain("https://challenges.cloudflare.com");
    expect(directive("script-src")).toContain("https://challenges.cloudflare.com");
    // No blanket wildcards.
    expect(csp).not.toMatch(/(^|\s)\*|https:\/\/\*/);
    expect(csp).not.toMatch(/(?:^|; )script-src [^;]*https:(?:\s|;|$)/);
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
