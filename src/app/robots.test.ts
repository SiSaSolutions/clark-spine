import { afterEach, describe, expect, it, vi } from "vitest";

let requestHost: string | null = null;
vi.mock("next/headers", () => ({
  headers: async () => new Headers(requestHost ? { host: requestHost } : {}),
}));

async function robotsFor(host: string | null, origin: string | undefined) {
  requestHost = host;
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin ?? "");
  const { default: robots } = await import("./robots");
  return robots();
}

afterEach(() => {
  vi.unstubAllEnvs();
});

const ORIGIN = "https://www.example-practice.test";
const crawlable = [{ userAgent: "*", allow: "/", disallow: ["/api/"] }];

describe("robots.txt", () => {
  it("advertises the configured sitemap only on the canonical host", async () => {
    expect(await robotsFor("www.example-practice.test", ORIGIN)).toEqual({
      rules: crawlable,
      sitemap: `${ORIGIN}/sitemap.xml`,
      host: ORIGIN,
    });
  });

  it("stays crawlable (no blanket disallow) on non-canonical hosts so noindex can be read", async () => {
    for (const result of [
      await robotsFor("clark-spine.vercel.app", ORIGIN),
      await robotsFor("clark-spine.vercel.app", undefined),
    ]) {
      expect(result).toEqual({ rules: crawlable });
    }
  });
});
