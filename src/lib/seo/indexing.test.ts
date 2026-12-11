import { describe, expect, it } from "vitest";

import {
  configuredSiteHost,
  isIndexableHost,
  noindexHeaderRule,
  normalizeHost,
} from "./indexing";

const CANONICAL = "https://www.example-practice.test";

describe("configuredSiteHost", () => {
  it("returns the lower-cased hostname of a valid origin", () => {
    expect(configuredSiteHost("https://WWW.Example-Practice.test/")).toBe(
      "www.example-practice.test",
    );
  });

  it("returns null when unset or invalid", () => {
    expect(configuredSiteHost(undefined)).toBeNull();
    expect(configuredSiteHost("")).toBeNull();
    expect(configuredSiteHost("not a url")).toBeNull();
    expect(configuredSiteHost("ftp://example.test")).toBeNull();
  });
});

describe("normalizeHost", () => {
  it("drops the port and lower-cases", () => {
    expect(normalizeHost("WWW.Example.test:443")).toBe("www.example.test");
    expect(normalizeHost(null)).toBeNull();
  });
});

describe("isIndexableHost", () => {
  it("indexes only the configured canonical host", () => {
    expect(isIndexableHost("www.example-practice.test", CANONICAL)).toBe(true);
    expect(isIndexableHost("www.example-practice.test:443", CANONICAL)).toBe(true);
  });

  it("never indexes vercel.app aliases, previews, other subdomains, or localhost", () => {
    for (const host of [
      "clark-spine.vercel.app",
      "clark-spine-git-feature-team.vercel.app",
      "example-practice.test",
      "www.example-practice.test.evil.test",
      "localhost:3000",
    ]) {
      expect(isIndexableHost(host, CANONICAL)).toBe(false);
    }
  });

  it("indexes nothing when no canonical origin is configured", () => {
    expect(isIndexableHost("clark-spine.vercel.app", undefined)).toBe(false);
    expect(isIndexableHost("localhost", "")).toBe(false);
  });

  it("does not trust a missing Host header", () => {
    expect(isIndexableHost(null, CANONICAL)).toBe(false);
  });
});

describe("noindexHeaderRule", () => {
  it("exempts only the canonical host, with regex metacharacters escaped", () => {
    const rule = noindexHeaderRule(CANONICAL);
    expect(rule.source).toBe("/:path*");
    expect(rule.headers).toEqual([{ key: "X-Robots-Tag", value: "noindex" }]);
    expect(rule.missing).toEqual([
      { type: "host", value: "www\\.example-practice\\.test" },
    ]);
    // Next anchors the value as ^value$; the escaped dots must not match
    // look-alike hosts.
    const matcher = new RegExp(`^${rule.missing?.[0]?.value}$`);
    expect(matcher.test("www.example-practice.test")).toBe(true);
    expect(matcher.test("wwwXexample-practice.test")).toBe(false);
  });

  it("applies to every host when no canonical origin is configured", () => {
    const rule = noindexHeaderRule(undefined);
    expect(rule.missing).toBeUndefined();
    expect(rule.headers[0]?.value).toBe("noindex");
  });
});
