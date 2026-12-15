import { describe, expect, it } from "vitest";

import { resolveDeploymentPolicy } from "./deployment";

/**
 * Deployment classification from realistic environment maps (what `next dev`,
 * a local `next build && next start`, CI, and Vercel actually provide) —
 * never from a supplied Boolean.
 */
const VERCEL_PREVIEW = {
  VERCEL: "1",
  VERCEL_ENV: "preview",
  VERCEL_REGION: "iad1",
  NODE_ENV: "production",
  VERCEL_URL: "clark-spine-abc123.vercel.app",
};
const VERCEL_PRODUCTION = {
  VERCEL: "1",
  VERCEL_ENV: "production",
  VERCEL_REGION: "iad1",
  NODE_ENV: "production",
  DEPLOYMENT_ENV: "production",
  VERCEL_PROJECT_ID: "prj_eXOKtsGqoZg7Hg0SLVvAT0vx0iKU",
};

describe("resolveDeploymentPolicy", () => {
  it("next dev with nothing configured: local, capture-only, stub widgets", () => {
    expect(resolveDeploymentPolicy({ NODE_ENV: "development" })).toEqual({
      tier: "local",
      onVercel: false,
      email: "capture",
      alohaWidgets: false,
      issues: [],
    });
  });

  it("a local production build (NODE_ENV=production) is still local", () => {
    const policy = resolveDeploymentPolicy({ NODE_ENV: "production" });
    expect(policy.tier).toBe("local");
    expect(policy.email).toBe("capture");
    expect(policy.alohaWidgets).toBe(false);
  });

  it("never sends live from a local production build, even with every flag claiming production", () => {
    const policy = resolveDeploymentPolicy({
      NODE_ENV: "production",
      DEPLOYMENT_ENV: "production",
      EMAIL_DELIVERY: "live",
      VERCEL_ENV: "production", // without VERCEL=1 this is not platform metadata
    });
    expect(policy.tier).toBe("local");
    expect(policy.email).toBe("off");
    expect(policy.issues).toEqual(
      expect.arrayContaining(["DEPLOYMENT_ENV", "EMAIL_DELIVERY"]),
    );
  });

  it("classifies CI", () => {
    expect(resolveDeploymentPolicy({ CI: "true", NODE_ENV: "production" }).tier).toBe(
      "ci",
    );
    expect(resolveDeploymentPolicy({ CI: "false" }).tier).toBe("local");
  });

  it("a Vercel preview sends nothing by default and loads no live widgets", () => {
    const policy = resolveDeploymentPolicy(VERCEL_PREVIEW);
    expect(policy).toMatchObject({ tier: "preview", email: "off", alohaWidgets: false });
  });

  it("a Vercel preview cannot be upgraded to live email or production", () => {
    for (const extra of [
      { EMAIL_DELIVERY: "live" },
      { EMAIL_DELIVERY: "live", DEPLOYMENT_ENV: "production" },
    ]) {
      const policy = resolveDeploymentPolicy({ ...VERCEL_PREVIEW, ...extra });
      expect(policy.tier).toBe("preview");
      expect(policy.email).toBe("off");
      expect(policy.issues.length).toBeGreaterThan(0);
    }
  });

  it("a Vercel preview may redirect everything to one controlled inbox", () => {
    const policy = resolveDeploymentPolicy({
      ...VERCEL_PREVIEW,
      EMAIL_DELIVERY: "redirect",
      DEV_EMAIL_OVERRIDE: "qa-inbox@example.com",
    });
    expect(policy.email).toBe("redirect");
    expect(policy.issues).toEqual([]);
  });

  it("redirect without a valid override address is off", () => {
    for (const DEV_EMAIL_OVERRIDE of [
      undefined,
      "",
      "not-an-address",
      "a@b.com, c@d.com",
    ]) {
      const policy = resolveDeploymentPolicy({
        ...VERCEL_PREVIEW,
        EMAIL_DELIVERY: "redirect",
        DEV_EMAIL_OVERRIDE,
      });
      expect(policy.email).toBe("off");
      expect(policy.issues).toContain("DEV_EMAIL_OVERRIDE");
    }
  });

  it("capture is never allowed on a hosted platform", () => {
    const policy = resolveDeploymentPolicy({
      ...VERCEL_PREVIEW,
      EMAIL_DELIVERY: "capture",
    });
    expect(policy.email).toBe("off");
    expect(policy.issues).toContain("EMAIL_DELIVERY");
  });

  it("real production requires platform metadata AND the explicit declaration", () => {
    const policy = resolveDeploymentPolicy({
      ...VERCEL_PRODUCTION,
      EMAIL_DELIVERY: "live",
    });
    expect(policy).toEqual({
      tier: "production",
      onVercel: true,
      email: "live",
      alohaWidgets: true,
      issues: [],
    });
  });

  it("production without EMAIL_DELIVERY sends nothing (explicit opt-in)", () => {
    expect(resolveDeploymentPolicy(VERCEL_PRODUCTION).email).toBe("off");
  });

  it.each([
    ["DEPLOYMENT_ENV missing", { DEPLOYMENT_ENV: undefined }, "DEPLOYMENT_ENV"],
    ["DEPLOYMENT_ENV=preview", { DEPLOYMENT_ENV: "preview" }, "DEPLOYMENT_ENV"],
    [
      "no runtime region (e.g. pulled env file)",
      { VERCEL_REGION: undefined },
      "VERCEL_REGION",
    ],
    ["development NODE_ENV", { NODE_ENV: "development" }, "VERCEL_REGION"],
    [
      "another Vercel project (fork or copy)",
      { VERCEL_PROJECT_ID: "prj_someoneElse" },
      "VERCEL_PROJECT_ID",
    ],
    ["no project id", { VERCEL_PROJECT_ID: undefined }, "VERCEL_PROJECT_ID"],
  ])("Vercel production with %s is restricted and flagged", (_label, override, issue) => {
    const policy = resolveDeploymentPolicy({
      ...VERCEL_PRODUCTION,
      EMAIL_DELIVERY: "live",
      ...override,
    });
    expect(policy.tier).toBe("preview");
    expect(policy.email).toBe("off");
    expect(policy.alohaWidgets).toBe(false);
    expect(policy.issues).toContain(issue);
  });

  it("unknown values resolve to the safe answer", () => {
    expect(
      resolveDeploymentPolicy({ ...VERCEL_PREVIEW, VERCEL_ENV: "staging" }),
    ).toMatchObject({
      tier: "preview",
      issues: ["VERCEL_ENV"],
    });
    expect(resolveDeploymentPolicy({ EMAIL_DELIVERY: "LIVE" })).toMatchObject({
      email: "off",
      issues: ["EMAIL_DELIVERY"],
    });
    expect(resolveDeploymentPolicy({ DEPLOYMENT_ENV: "prod" }).issues).toContain(
      "DEPLOYMENT_ENV",
    );
  });

  it("vercel dev counts as local", () => {
    expect(resolveDeploymentPolicy({ VERCEL: "1", VERCEL_ENV: "development" }).tier).toBe(
      "local",
    );
  });

  it("live Aloha widgets load outside production only on explicit opt-in", () => {
    expect(resolveDeploymentPolicy({ ALOHA_WIDGETS: "live" }).alohaWidgets).toBe(true);
    expect(resolveDeploymentPolicy({ ALOHA_WIDGETS: "yes" }).alohaWidgets).toBe(false);
    expect(
      resolveDeploymentPolicy({ ...VERCEL_PRODUCTION, ALOHA_WIDGETS: "stub" })
        .alohaWidgets,
    ).toBe(false);
  });
});
