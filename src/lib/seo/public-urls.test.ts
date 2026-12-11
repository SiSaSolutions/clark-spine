import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Every public URL (canonical, hreflang, x-default, Open Graph, sitemap,
 * JSON-LD) must come from the configured origin. Modules read the origin at
 * import time, so each case stubs the env and re-imports.
 */
async function loadWithOrigin(origin: string | undefined) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin ?? "");
  vi.stubEnv("NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL", "");
  vi.stubEnv("NEXT_PUBLIC_VERCEL_URL", "");
  const [{ buildPageMetadata }, { default: sitemap }, structured] = await Promise.all([
    import("./metadata"),
    import("@/app/sitemap"),
    import("./structured-data"),
  ]);
  return { buildPageMetadata, sitemap, structured };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("public URL generation", () => {
  const ORIGIN = "https://www.example-practice.test";

  it("builds canonical, hreflang, x-default, and Open Graph URLs from the configured origin", async () => {
    const { buildPageMetadata } = await loadWithOrigin(`${ORIGIN}/`);
    const meta = buildPageMetadata({
      locale: "es",
      page: "autoAccidents",
      title: "t",
      description: "d",
      siteName: "s",
      ogImageAlt: "a",
    });
    expect(meta.alternates?.canonical).toBe(`${ORIGIN}/es/auto-accidents`);
    expect(meta.alternates?.languages).toEqual({
      en: `${ORIGIN}/en/auto-accidents`,
      es: `${ORIGIN}/es/auto-accidents`,
      "x-default": `${ORIGIN}/en/auto-accidents`,
    });
    expect(meta.openGraph?.url).toBe(`${ORIGIN}/es/auto-accidents`);
  });

  it("lists every page in both locales in the sitemap, all on the configured origin", async () => {
    const { sitemap } = await loadWithOrigin(ORIGIN);
    const entries = sitemap();
    expect(entries).toHaveLength(18);
    expect(new Set(entries.map((e) => e.url)).size).toBe(18);
    for (const entry of entries) {
      expect(entry.url.startsWith(`${ORIGIN}/`)).toBe(true);
      const languages = Object.values(entry.alternates?.languages ?? {});
      expect(languages).toHaveLength(3);
      for (const url of languages)
        expect(String(url).startsWith(`${ORIGIN}/`)).toBe(true);
    }
  });

  it("keys JSON-LD identifiers and URLs to the configured origin", async () => {
    const { structured } = await loadWithOrigin(ORIGIN);
    const practice = structured.localBusinessJsonLd("en");
    expect(practice["@id"]).toBe(`${ORIGIN}/#practice`);
    expect(practice.url).toBe(`${ORIGIN}/en`);
    expect(practice.logo.startsWith(`${ORIGIN}/`)).toBe(true);
  });
});
