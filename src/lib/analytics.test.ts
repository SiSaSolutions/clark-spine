import { describe, expect, it } from "vitest";

import { pathOnly, stripQueryAndHash } from "./analytics";

describe("stripQueryAndHash", () => {
  it("keeps a plain URL unchanged", () => {
    expect(stripQueryAndHash("https://example.com/es/schedule")).toBe(
      "https://example.com/es/schedule",
    );
  });

  it("drops the query string", () => {
    expect(
      stripQueryAndHash("https://example.com/en/contact?name=Ana&phone=9085550123"),
    ).toBe("https://example.com/en/contact");
  });

  it("drops the fragment, including one before a query-like string", () => {
    expect(stripQueryAndHash("https://example.com/en/services#neck")).toBe(
      "https://example.com/en/services",
    );
    expect(stripQueryAndHash("https://example.com/en#a?b=1")).toBe(
      "https://example.com/en",
    );
  });
});

describe("pathOnly", () => {
  it("strips the URL and keeps the other event fields", () => {
    expect(
      pathOnly({ type: "pageview", url: "https://example.com/es?utm_source=x" }),
    ).toEqual({
      type: "pageview",
      url: "https://example.com/es",
    });
  });
});
