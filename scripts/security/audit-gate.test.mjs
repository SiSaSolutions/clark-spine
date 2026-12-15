// @vitest-environment node
import { describe, expect, it } from "vitest";

import { evaluateAudit } from "./audit-gate.mjs";

const audit = {
  vulnerabilities: {
    postcss: {
      via: [
        {
          url: "https://github.com/advisories/GHSA-high-1",
          severity: "high",
          title: "t",
        },
        {
          url: "https://github.com/advisories/GHSA-mod-1",
          severity: "moderate",
          title: "t",
        },
      ],
    },
    next: { via: ["postcss"] },
    evil: {
      via: [
        {
          url: "https://github.com/advisories/GHSA-crit-1",
          severity: "critical",
          title: "t",
        },
      ],
    },
  },
};
const today = new Date("2026-12-15T12:00:00Z");
const entry = (over = {}) => ({
  id: "GHSA-high-1",
  package: "postcss",
  reason: "Reviewed: build-time only, not reachable.",
  expires: "2027-03-01",
  ...over,
});

describe("evaluateAudit", () => {
  it("blocks unreviewed high/critical advisories and reports lower ones", () => {
    const r = evaluateAudit(audit, { entries: [] }, today);
    expect(r.blocking.map((a) => a.id).sort()).toEqual(["GHSA-crit-1", "GHSA-high-1"]);
    expect(r.info.map((a) => a.id)).toEqual(["GHSA-mod-1"]);
  });

  it("accepts a reviewed, unexpired entry for that package only", () => {
    const r = evaluateAudit(audit, { entries: [entry()] }, today);
    expect(r.accepted.map((a) => a.id)).toEqual(["GHSA-high-1"]);
    expect(r.blocking.map((a) => a.id)).toEqual(["GHSA-crit-1"]);
    const other = evaluateAudit(audit, { entries: [entry({ package: "other" })] }, today);
    expect(other.blocking.map((a) => a.id)).toContain("GHSA-high-1");
  });

  it("fails expired, far-future, and unexplained entries", () => {
    for (const bad of [
      entry({ expires: "2026-12-14" }),
      entry({ expires: "2027-12-15" }),
      entry({ reason: "" }),
      entry({ expires: "soon" }),
    ]) {
      const r = evaluateAudit(audit, { entries: [bad] }, today);
      expect(r.invalid).toHaveLength(1);
      expect(r.blocking.map((a) => a.id)).toContain("GHSA-high-1");
    }
  });

  it("lists entries that are no longer needed", () => {
    const r = evaluateAudit({ vulnerabilities: {} }, { entries: [entry()] }, today);
    expect(r.stale).toHaveLength(1);
    expect(r.blocking).toHaveLength(0);
  });
});
