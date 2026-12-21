// @vitest-environment node
import { describe, expect, it } from "vitest";

import { compareTraces, normalizeIds } from "./behavior.mjs";
import { diffJson } from "./diff.mjs";
import { analyzeHtml, cspNonce, normalizeHeaders } from "./http.mjs";
import { stats } from "./perf.mjs";

describe("diffJson", () => {
  it("returns nothing for equal snapshots", () => {
    expect(diffJson({ a: [1, { b: "x" }] }, { a: [1, { b: "x" }] })).toEqual([]);
  });

  it("names every differing, added, and removed leaf", () => {
    expect(diffJson({ a: 1, b: [1, 2], gone: true }, { a: 2, b: [1], added: 0 })).toEqual(
      [
        { path: "$.a", baseline: 1, candidate: 2 },
        { path: "$.added", baseline: undefined, candidate: 0 },
        { path: "$.b[1]", baseline: 2, candidate: undefined },
        { path: "$.gone", baseline: true, candidate: undefined },
      ],
    );
  });
});

describe("normalizeHeaders", () => {
  const origin = "http://127.0.0.1:3201";

  it("masks only per-request values and keeps everything else", () => {
    const { headers, nonce } = normalizeHeaders(
      {
        date: "Mon, 21 Dec 2026 05:00:00 GMT",
        "content-security-policy": "script-src 'self' 'nonce-abc123==' 'strict-dynamic'",
        link: '</f.woff2>; rel=preload; nonce="abc123=="',
        "set-cookie": [
          "NEXT_LOCALE=es; Path=/; Expires=Tue, 21 Dec 2027 05:00:00 GMT; SameSite=lax",
        ],
        location: "http://localhost:3201/en",
        "x-frame-options": "DENY",
      },
      origin,
    );
    expect(nonce).toBe("abc123==");
    expect(headers).toEqual({
      "content-security-policy": "script-src 'self' 'nonce-<nonce>' 'strict-dynamic'",
      link: '</f.woff2>; rel=preload; nonce="<nonce>"',
      "set-cookie": "NEXT_LOCALE=es; Path=/; Expires=<date>; SameSite=lax",
      location: "<origin>/en",
      "x-frame-options": "DENY",
    });
  });

  it("does not mask an off-site redirect target", () => {
    const { headers } = normalizeHeaders({ location: "https://evil.example/" }, origin);
    expect(headers.location).toBe("https://evil.example/");
  });
});

describe("analyzeHtml", () => {
  const html =
    '<!DOCTYPE html><html lang="en-US" class="x"><head><title>T</title>' +
    '<meta name="description" content="D"/><link rel="canonical" href="https://s.example/en"/>' +
    '<link rel="stylesheet" href="/_next/static/css/a.css"/>' +
    '<script src="/_next/static/chunks/a.js" nonce="n1"></script></head><body>' +
    '<script type="application/ld+json">{"@type":"MedicalClinic"}</script>' +
    "<script>self.__next_f=1</script></body></html>";

  it("extracts head metadata and counts scripts missing the CSP nonce", () => {
    expect(cspNonce("script-src 'nonce-n1'")).toBe("n1");
    expect(analyzeHtml(html, "n1")).toMatchObject({
      lang: "en-US",
      title: "T",
      meta: [{ key: "description", content: "D" }],
      links: [{ rel: "canonical", href: "https://s.example/en" }],
      jsonLd: [{ "@type": "MedicalClinic" }],
      scriptsWithoutNonce: 1,
      hasExecutableScripts: true,
    });
  });

  it("counts script tags regardless of case", () => {
    const upper = html
      .replace("<script>self", '<SCRIPT nonce="x">self')
      .replace("</script></body>", "</SCRIPT></body>");
    expect(analyzeHtml(upper, "n1").scriptsWithoutNonce).toBe(1);
    expect(analyzeHtml(upper.replace('nonce="x"', ""), "n1").scriptsWithoutNonce).toBe(1);
  });
});

describe("behavior helpers", () => {
  it("masks React useId values only", () => {
    expect(
      normalizeIds({ id: "_R_52npfkivb_-email", other: "a:b", legacy: ":r1:-x" }),
    ).toEqual({
      id: "<rid>-email",
      other: "a:b",
      legacy: "<rid>-x",
    });
  });

  it("accepts motion within tolerance and rejects a different curve or end state", () => {
    const base = { t: [null, 0, 0.5, 1] };
    expect(compareTraces(base, { t: [null, 0.05, 0.55, 1] })).toEqual([]);
    expect(compareTraces(base, { t: [null, 0, 0.25, 1] })).toHaveLength(1);
    expect(compareTraces(base, { t: [null, 0, 0.5, 0.99] })).toHaveLength(1);
    expect(compareTraces(base, {})).toHaveLength(1);
  });

  it("tolerates a one-bucket phase offset but not a slower animation", () => {
    const slide = { t: [null, 1, 0.966, 0.865, 0.7, 0.487, 0.282, 0.121, 0.027, 0, 0] };
    const shifted = {
      t: [null, 0.977, 0.889, 0.734, 0.53, 0.32, 0.148, 0.041, 0.001, 0, 0],
    };
    const slower = { t: [null, 1, 1, 0.98, 0.95, 0.9, 0.8, 0.7, 0.5, 0.3, 0] };
    expect(compareTraces(slide, shifted)).toEqual([]);
    expect(compareTraces(slide, slower)).toHaveLength(1);
  });
});

describe("perf stats", () => {
  it("computes median and quartiles, ignoring missing values", () => {
    expect(stats([5, 1, null, 3, 2, 4])).toEqual({
      n: 5,
      median: 3,
      p25: 2,
      p75: 4,
      min: 1,
      max: 5,
    });
    expect(stats([null])).toBeNull();
  });
});
