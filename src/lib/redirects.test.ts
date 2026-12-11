import { describe, expect, it } from "vitest";

import { legacyRedirects } from "./redirects";

/** Minimal matcher for the `/:locale(en|es)/…` patterns used here. */
function resolve(pathname: string): string | null {
  for (const rule of legacyRedirects) {
    const pattern = new RegExp(`^${rule.source.replace("/:locale(en|es)", "/(en|es)")}$`);
    const match = pattern.exec(pathname);
    if (match) return rule.destination.replace(":locale", match[1] ?? "");
  }
  return null;
}

describe("legacy inquiry redirects", () => {
  it("are permanent", () => {
    expect(legacyRedirects.every((rule) => rule.permanent)).toBe(true);
  });

  it("send the old request form to the localized scheduler", () => {
    expect(resolve("/en/inquiry")).toBe("/en/schedule");
    expect(resolve("/es/inquiry")).toBe("/es/schedule");
  });

  it("send old thank-you URLs to the neutral scheduler, not a confirmation", () => {
    expect(resolve("/en/inquiry/thank-you")).toBe("/en/schedule");
    expect(resolve("/es/inquiry/thank-you")).toBe("/es/schedule");
    for (const rule of legacyRedirects) {
      expect(rule.destination).not.toMatch(/thank|success|confirm/i);
    }
  });

  it("only match supported locales", () => {
    expect(resolve("/fr/inquiry")).toBeNull();
    expect(resolve("/en/inquiryx")).toBeNull();
  });
});
