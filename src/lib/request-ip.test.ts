// @vitest-environment node
import { describe, expect, it } from "vitest";

import { digestSecret, keyedDigest } from "./keyed-digest";
import { clientIdentifier, trustedClientIp } from "./request-ip";

const SECRET = "s".repeat(40);

describe("trustedClientIp", () => {
  const forged = new Headers({
    "x-forwarded-for": "198.51.100.7, 10.0.0.1",
    "x-real-ip": "198.51.100.8",
  });

  it("ignores forwarding headers off Vercel (client-controlled there)", () => {
    expect(trustedClientIp(forged, { onVercel: false })).toBeNull();
  });

  it("uses Vercel's x-real-ip, then the first x-forwarded-for entry", () => {
    expect(trustedClientIp(forged, { onVercel: true })).toBe("198.51.100.8");
    expect(
      trustedClientIp(new Headers({ "x-forwarded-for": "2001:db8::1, 10.0.0.1" }), {
        onVercel: true,
      }),
    ).toBe("2001:db8::1");
  });

  it("discards values that are not IP addresses", () => {
    expect(
      trustedClientIp(
        new Headers({ "x-real-ip": "<script>", "x-forwarded-for": "evil" }),
        { onVercel: true },
      ),
    ).toBeNull();
  });
});

describe("keyed identifiers", () => {
  it("are opaque and depend on the secret and purpose", () => {
    const a = clientIdentifier("203.0.113.1", SECRET);
    expect(a).toMatch(/^[0-9a-f]{40}$/);
    expect(a).not.toContain("203");
    expect(clientIdentifier("203.0.113.1", "t".repeat(40))).not.toBe(a);
    expect(keyedDigest(SECRET, "rate-limit:recipient", "203.0.113.1")).not.toBe(a);
  });

  it("require a real secret on hosted deployments", () => {
    expect(digestSecret({ tier: "production", onVercel: true }, undefined)).toBeNull();
    expect(digestSecret({ tier: "preview", onVercel: true }, "short")).toBeNull();
    expect(
      digestSecret(
        { tier: "preview", onVercel: true },
        "change-me-to-a-long-random-string",
      ),
    ).toBeNull();
    expect(digestSecret({ tier: "production", onVercel: true }, SECRET)).toBe(SECRET);
  });

  it("use a random per-process secret locally when none is configured", () => {
    const first = digestSecret({ tier: "local", onVercel: false }, undefined);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(digestSecret({ tier: "ci", onVercel: false }, "")).toBe(first);
  });
});
