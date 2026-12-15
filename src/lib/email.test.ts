import { describe, expect, it } from "vitest";

import { emailLogoSource, pickRecipient } from "./email";

describe("pickRecipient (dev-safe email routing)", () => {
  const patient = "real.patient@example.com";
  const owner = "frontdesk@practice.com";
  const override = "dev@example.com";

  it("sends to the intended recipient in production", () => {
    expect(pickRecipient(patient, true, override)).toBe(patient);
    expect(pickRecipient(owner, true, undefined)).toBe(owner);
  });

  it("redirects to the dev override outside production", () => {
    expect(pickRecipient(patient, false, override)).toBe(override);
    expect(pickRecipient(owner, false, override)).toBe(override);
  });

  it("SKIPS sending (null) in non-prod when no override is set", () => {
    // The critical guarantee: a real patient is never emailed from dev/preview.
    expect(pickRecipient(patient, false, undefined)).toBeNull();
  });
});

describe("emailLogoSource", () => {
  it("uses the hosted PNG on a public https origin", () => {
    const logo = emailLogoSource("https://clark-spine.vercel.app");
    expect(logo.src).toBe(
      "https://clark-spine.vercel.app/brand/clark-spine-email-logo.png",
    );
    expect(logo.attachments).toBeUndefined();
  });

  it("attaches the logo inline when the origin is not publicly reachable", () => {
    for (const origin of ["http://localhost:3000", "https://localhost:3000"]) {
      const logo = emailLogoSource(origin);
      expect(logo.src).toBe("cid:clark-spine-logo");
      expect(logo.attachments?.[0]?.contentId).toBe("clark-spine-logo");
      expect(logo.attachments?.[0]?.content.subarray(1, 4).toString()).toBe("PNG");
    }
  });
});
