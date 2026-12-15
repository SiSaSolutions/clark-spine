// @vitest-environment node
import { describe, expect, it } from "vitest";

import { checkBrowserBoundary, isJsonMediaType, readBoundedText } from "./request-guard";

const local = { tier: "local" } as const;
const production = { tier: "production" } as const;

describe("isJsonMediaType", () => {
  it.each([
    ["application/json", true],
    ["application/json; charset=utf-8", true],
    ['Application/JSON; Charset="UTF-8"', true],
    ["application/json; charset=latin1", false],
    ["application/json-patch+json", false],
    ["text/plain; application/json", false],
    ["text/plain", false],
    ["multipart/form-data", false],
    ["application/json; boundary=x", false],
    ["", false],
  ])("%s → %s", (value, expected) => {
    expect(isJsonMediaType(value)).toBe(expected);
  });
  it("rejects a missing header", () => expect(isJsonMediaType(null)).toBe(false));
});

describe("checkBrowserBoundary", () => {
  const h = (init: Record<string, string>) => new Headers(init);
  const env = { NEXT_PUBLIC_SITE_URL: "https://www.clarkspine.com" };

  it("allows same-origin Fetch Metadata", () => {
    expect(
      checkBrowserBoundary(h({ "sec-fetch-site": "same-origin" }), production, env),
    ).toBe("allowed");
  });

  it("rejects cross-site, same-site, and user-initiated requests", () => {
    for (const site of ["cross-site", "same-site", "none"]) {
      expect(
        checkBrowserBoundary(
          h({ "sec-fetch-site": site, origin: "https://www.clarkspine.com" }),
          production,
          env,
        ),
      ).toBe("cross-site");
    }
  });

  it("falls back to Origin for older browsers, against trusted config only", () => {
    expect(
      checkBrowserBoundary(h({ origin: "https://www.clarkspine.com" }), production, env),
    ).toBe("allowed");
    expect(
      checkBrowserBoundary(h({ origin: "https://evil.example" }), production, env),
    ).toBe("cross-site");
    // A forged Host header does not make its own origin trusted.
    expect(
      checkBrowserBoundary(
        h({
          origin: "https://evil.example",
          host: "evil.example",
          "x-forwarded-host": "evil.example",
        }),
        production,
        env,
      ),
    ).toBe("cross-site");
  });

  it("accepts loopback origins on local/CI only", () => {
    const loop = h({ origin: "http://localhost:3100" });
    expect(checkBrowserBoundary(loop, local, {})).toBe("allowed");
    expect(checkBrowserBoundary(loop, production, env)).toBe("cross-site");
  });

  it("rejects requests with neither header", () => {
    expect(checkBrowserBoundary(h({}), production, env)).toBe("missing");
  });
});

function streamRequest(
  chunks: (Uint8Array | Error)[],
  headers: Record<string, string> = {},
  onPull?: () => void,
): Request {
  let i = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      onPull?.();
      const next = chunks[i++];
      if (next === undefined) controller.close();
      else if (next instanceof Error) controller.error(next);
      else controller.enqueue(next);
    },
  });
  return new Request("http://localhost/api/inquiry", {
    method: "POST",
    headers,
    body,
    // @ts-expect-error -- required by Node for streaming request bodies
    duplex: "half",
  });
}

const enc = new TextEncoder();

describe("readBoundedText", () => {
  it("counts UTF-8 bytes, not characters", async () => {
    const ok = "é".repeat(8000); // 16,000 bytes
    expect(
      await readBoundedText(
        new Request("http://x", { method: "POST", body: ok }),
        16 * 1024,
      ),
    ).toEqual({
      ok: true,
      text: ok,
    });
    const tooBig = "é".repeat(9000); // 9,000 chars but 18,000 bytes
    expect(
      await readBoundedText(
        new Request("http://x", { method: "POST", body: tooBig }),
        16 * 1024,
      ),
    ).toEqual({ ok: false, reason: "too_large" });
  });

  it("enforces the limit on a stream without Content-Length and stops reading early", async () => {
    let pulls = 0;
    const chunk = new Uint8Array(4096);
    const request = streamRequest(
      Array.from({ length: 100 }, () => chunk),
      {},
      () => pulls++,
    );
    expect(await readBoundedText(request, 16 * 1024)).toEqual({
      ok: false,
      reason: "too_large",
    });
    expect(pulls).toBeLessThan(10);
  });

  it("is not fooled by an understated Content-Length", async () => {
    const request = streamRequest([new Uint8Array(20_000)], { "content-length": "10" });
    expect(await readBoundedText(request, 16 * 1024)).toEqual({
      ok: false,
      reason: "too_large",
    });
  });

  it("rejects a declared oversize body without reading it", async () => {
    let pulls = 0;
    const request = streamRequest(
      [enc.encode("{}")],
      { "content-length": "999999" },
      () => pulls++,
    );
    expect(await readBoundedText(request, 16 * 1024)).toEqual({
      ok: false,
      reason: "too_large",
    });
    // Streams pre-pull one chunk when constructed; nothing beyond that is read.
    expect(pulls).toBeLessThanOrEqual(1);
  });

  it("rejects malformed Content-Length, invalid UTF-8, read errors, and stalls", async () => {
    expect(
      await readBoundedText(
        streamRequest([enc.encode("{}")], { "content-length": "12abc" }),
        1024,
      ),
    ).toEqual({ ok: false, reason: "unreadable" });
    expect(
      await readBoundedText(streamRequest([new Uint8Array([0x7b, 0xff, 0x7d])]), 1024),
    ).toEqual({
      ok: false,
      reason: "unreadable",
    });
    expect(
      await readBoundedText(
        streamRequest([enc.encode('{"a":'), new Error("aborted by client")]),
        1024,
      ),
    ).toEqual({ ok: false, reason: "unreadable" });
    const stalled = new Request("http://x", {
      method: "POST",
      body: new ReadableStream({ pull: () => new Promise(() => {}) }),
      // @ts-expect-error -- required by Node for streaming request bodies
      duplex: "half",
    });
    expect(await readBoundedText(stalled, 1024, 50)).toEqual({
      ok: false,
      reason: "unreadable",
    });
  });
});
