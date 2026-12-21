/**
 * HTTP parity probe: the same request matrix against both servers, each
 * response reduced to a normalized snapshot (status, headers, head metadata,
 * nonce discipline, body digests), then compared field by field.
 *
 * Normalization only removes values that differ between two identical
 * requests to the same server (Date, the per-request nonce, cookie expiry
 * dates, sitemap lastmod); an A/A run must produce no differences.
 */
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";

import { diffJson } from "./diff.mjs";
import { PARITY_CANONICAL_HOST } from "./env.mjs";

const PAGES = [
  "",
  "/services",
  "/auto-accidents",
  "/patient-center",
  "/contact",
  "/schedule",
  "/patient-forms",
  "/about",
  "/privacy",
];
const DROP_HEADERS = new Set(["date", "connection", "keep-alive", "transfer-encoding"]);

const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/161.0.0.0 Safari/537.36";

/**
 * Raw HTTP request (no redirects followed). Sends a browser User-Agent unless
 * the caller sets one; `"user-agent": null` sends none at all.
 */
export function request(baseUrl, pathname, { method = "GET", headers = {}, body } = {}) {
  const url = new URL(baseUrl);
  headers = { "user-agent": BROWSER_UA, ...headers };
  if (headers["user-agent"] === null) delete headers["user-agent"];
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: url.hostname, port: url.port, path: pathname, method, headers },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () =>
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks),
          }),
        );
      },
    );
    req.on("error", reject);
    req.setTimeout(30_000, () => req.destroy(new Error(`timeout ${pathname}`)));
    if (body) req.write(body);
    req.end();
  });
}

export function cspNonce(csp = "") {
  return csp.match(/'nonce-([^']+)'/)?.[1] ?? null;
}

/** Normalize response headers; returns { headers, nonce }. */
export function normalizeHeaders(raw, origin) {
  const headers = {};
  let nonce = null;
  for (const [name, value] of Object.entries(raw).sort(([x], [y]) =>
    x.localeCompare(y),
  )) {
    if (DROP_HEADERS.has(name)) continue;
    let v = Array.isArray(value) ? value.join(" | ") : String(value);
    if (name === "content-security-policy") {
      nonce = cspNonce(v);
      v = v.replace(/'nonce-[^']+'/g, "'nonce-<nonce>'");
    }
    if (name === "set-cookie") v = v.replace(/Expires=[^;|]+/gi, "Expires=<date>");
    // Preload Link headers carry the per-request nonce too.
    v = v.replace(/nonce="[^"]*"/g, 'nonce="<nonce>"');
    // Next.js may answer with localhost instead of 127.0.0.1 for the same server.
    const { port } = new URL(origin);
    for (const scheme of ["http", "https"]) {
      for (const host of ["127.0.0.1", "localhost"]) {
        v = v.replaceAll(
          `${scheme}://${host}:${port}`,
          scheme === "http" ? "<origin>" : "<https-origin>",
        );
      }
    }
    headers[name] = v;
  }
  return { headers, nonce };
}

function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z_:-]+)(?:="([^"]*)")?/g)) {
    if (m[1] === tag.match(/^<(\w+)/)?.[1]) continue;
    out[m[1].toLowerCase()] = m[2] ?? true;
  }
  return out;
}

const asset = (v) =>
  typeof v === "string"
    ? v.replace(/\/_next\/static\/[^"?\s]+/g, "/_next/static/<asset>")
    : v;

/** Head metadata and nonce discipline from an HTML document. */
export function analyzeHtml(html, cspNonceValue) {
  const headEnd = html.indexOf("</head>");
  const head = headEnd >= 0 ? html.slice(0, headEnd) : "";
  const meta = [...head.matchAll(/<meta\b[^>]*>/g)]
    .map((m) => attrs(m[0]))
    .filter((a) => a.name || a.property)
    .map((a) => ({ key: a.name ?? a.property, content: a.content }))
    // Tag order inside <head> carries no meaning for these; compare as a set.
    .sort((x, y) => `${x.key} ${x.content}`.localeCompare(`${y.key} ${y.content}`));
  const links = [...head.matchAll(/<link\b[^>]*>/g)]
    .map((m) => attrs(m[0]))
    .filter((a) => !["stylesheet", "preload", "modulepreload", "expect"].includes(a.rel))
    .map((a) => ({
      rel: a.rel,
      href: asset(a.href),
      hreflang: a.hreflang,
      sizes: a.sizes,
      type: a.type,
    }))
    .sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y)));
  // Case-insensitive: a script tag counts whatever its casing.
  const scripts = [...html.matchAll(/<script\b[^>]*>/gi)].map((m) => attrs(m[0]));
  const executable = scripts.filter((s) => s.type !== "application/ld+json");
  const jsonLd = [
    ...html.matchAll(
      /<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script\s*>/gi,
    ),
  ].map((m) => JSON.parse(m[1]));
  return {
    lang: html.match(/<html[^>]*\slang="([^"]+)"/)?.[1] ?? null,
    htmlAttrs: Object.keys(attrs(html.match(/<html\b[^>]*>/)?.[0] ?? "<html>")).sort(),
    title: head.match(/<title>([^<]*)<\/title>/)?.[1] ?? null,
    meta,
    links,
    jsonLd,
    scriptsWithoutNonce: executable.filter((s) => s.nonce !== cspNonceValue).length,
    hasExecutableScripts: executable.length > 0,
  };
}

function digest(buffer) {
  return createHash("sha256").update(buffer).digest("hex").slice(0, 16);
}

/** The request matrix. Each entry: [id, path, init, kind]. */
function matrix() {
  const out = [];
  const canonical = { host: PARITY_CANONICAL_HOST };
  for (const locale of ["en", "es"]) {
    for (const page of PAGES) {
      out.push([`page ${locale}${page}`, `/${locale}${page}`, {}, "html"]);
      out.push([
        `page ${locale}${page} @canonical`,
        `/${locale}${page}`,
        { headers: canonical },
        "html",
      ]);
    }
  }
  out.push([
    "page en googlebot",
    "/en/contact",
    {
      headers: {
        "user-agent":
          "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      },
    },
    "html",
  ]);
  out.push(["page en no user-agent", "/en", { headers: { "user-agent": null } }, "html"]);
  out.push([
    "page en https proxy",
    "/en",
    { headers: { "x-forwarded-proto": "https" } },
    "html",
  ]);
  const redirects = [
    ["/", {}],
    ["/", { "accept-language": "es-MX,es;q=0.9,en;q=0.8" }],
    ["/", { "accept-language": "fr-FR,fr;q=0.9" }],
    ["/", { cookie: "NEXT_LOCALE=es", "accept-language": "en-US" }],
    ["/", { cookie: "NEXT_LOCALE=xx" }],
    ["/", { "x-forwarded-proto": "https" }],
    ["/services", {}],
    ["/inquiry", {}],
    ["/en/inquiry", {}],
    ["/es/inquiry/thank-you", {}],
    ["/contact-us", {}],
    ["/home", {}],
    ["/es/about-our-practice", {}],
    ["/jamesgarabochiropractor", {}],
    ["//evil.example", {}],
    ["//evil.example/x", {}],
    ["/%2F%2Fevil.example", {}],
    ["/\\evil.example", {}],
    ["/%5Cevil.example", {}],
    ["/en//evil.example", {}],
  ];
  for (const [p, headers] of redirects) {
    out.push([`redirect ${p} ${JSON.stringify(headers)}`, p, { headers }, "raw"]);
  }
  for (const p of [
    "/en/no-such-page",
    "/es/no-such-page",
    "/xx/no-such-page",
    "/no-such-page",
  ]) {
    out.push([`404 ${p}`, p, {}, "html"]);
  }
  for (const p of [
    "/robots.txt",
    "/sitemap.xml",
    "/manifest.webmanifest",
    "/favicon.ico",
    "/icon0.svg",
    "/icon1.png",
    "/apple-icon.png",
  ]) {
    out.push([`static ${p}`, p, {}, "body"]);
    if (p === "/robots.txt")
      out.push([`static ${p} @canonical`, p, { headers: canonical }, "body"]);
  }
  for (const method of ["GET", "PUT", "DELETE", "OPTIONS", "PATCH"]) {
    out.push([`api ${method}`, "/api/inquiry", { method }, "body"]);
  }
  const json = JSON.stringify({ firstName: "A" });
  out.push([
    "api POST text/plain",
    "/api/inquiry",
    {
      method: "POST",
      headers: { "content-type": "text/plain", "sec-fetch-site": "same-origin" },
      body: json,
    },
    "body",
  ]);
  out.push([
    "api POST cross-site",
    "/api/inquiry",
    {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "cross-site" },
      body: json,
    },
    "body",
  ]);
  out.push([
    "api POST no boundary headers",
    "/api/inquiry",
    { method: "POST", headers: { "content-type": "application/json" }, body: json },
    "body",
  ]);
  out.push([
    "api POST invalid",
    "/api/inquiry?locale=es",
    {
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "same-origin" },
      body: json,
    },
    "body",
  ]);
  return out;
}

async function snapshotSide(baseUrl) {
  const origin = new URL(baseUrl).origin;
  const snapshot = {};
  const imageUrls = new Set();
  for (const [id, p, init, kind] of matrix()) {
    const res = await request(baseUrl, p, init);
    const { headers, nonce } = normalizeHeaders(res.headers, origin);
    const entry = { status: res.status, headers };
    if (kind === "html" && String(res.headers["content-type"]).includes("text/html")) {
      const html = res.body.toString("utf8");
      entry.html = analyzeHtml(html, nonce);
      for (const m of html.matchAll(/\/_next\/image\?url=([^&"]+)/g)) imageUrls.add(m[1]);
      if (entry.html.hasExecutableScripts) {
        const again = await request(baseUrl, p, init);
        const second = cspNonce(again.headers["content-security-policy"]);
        entry.nonceFreshPerRequest = Boolean(nonce && second && nonce !== second);
      }
    } else if (kind === "body") {
      let body = res.body.toString("utf8");
      if (p === "/sitemap.xml")
        body = body.replace(/<lastmod>[^<]+<\/lastmod>/g, "<lastmod/>");
      entry.body = String(res.headers["content-type"]).match(/json|text|xml/)
        ? body.slice(0, 4000)
        : digest(res.body);
    }
    snapshot[id] = entry;
  }
  for (const u of [...imageUrls].sort()) {
    for (const w of [640, 1080]) {
      const p = `/_next/image?url=${u}&w=${w}&q=75`;
      const res = await request(baseUrl, p, {
        headers: { accept: "image/avif,image/webp,*/*" },
      });
      snapshot[
        `image ${decodeURIComponent(u).replace(/\/_next\/static\/media\//, "")} w${w}`
      ] = {
        status: res.status,
        type: res.headers["content-type"],
        bytes: res.body.length,
        sha: digest(res.body),
        cacheControl: res.headers["cache-control"],
      };
    }
  }
  return snapshot;
}

export async function run({
  "baseline-url": baselineUrl,
  "candidate-url": candidateUrl,
  outDir,
  plant,
}) {
  const baseline = await snapshotSide(baselineUrl);
  const candidate = await snapshotSide(candidateUrl);
  if (plant) candidate["page en"].headers["x-parity-plant"] = "1";
  const expected = Object.keys(baseline).length;
  const differences = diffJson(baseline, candidate);
  // Invariants that must hold on the candidate regardless of the baseline.
  const invariants = [];
  for (const [id, e] of Object.entries(candidate)) {
    if (e.html?.hasExecutableScripts && e.html.scriptsWithoutNonce > 0)
      invariants.push(
        `${id}: ${e.html.scriptsWithoutNonce} script(s) without the CSP nonce`,
      );
    if (e.nonceFreshPerRequest === false)
      invariants.push(`${id}: nonce not fresh per request`);
    const location = e.headers?.location;
    if (
      location &&
      !/^<(https-)?origin>\//.test(location) &&
      !/^\/(?!\/)/.test(location)
    ) {
      invariants.push(`${id}: off-site redirect ${location}`);
    }
  }
  mkdirSync(outDir, { recursive: true });
  const result = {
    probe: "http",
    expected,
    baselineCount: expected,
    candidateCount: Object.keys(candidate).length,
    differences,
    invariants,
  };
  writeFileSync(
    path.join(outDir, "http.json"),
    `${JSON.stringify({ ...result, baseline, candidate }, null, 2)}\n`,
  );
  console.log(
    `http: ${expected} requests per side, ${differences.length} difference(s), ${invariants.length} invariant failure(s) → ${path.join(outDir, "http.json")}`,
  );
  for (const d of differences.slice(0, 40))
    console.log(
      `  ${d.path}\n    baseline:  ${JSON.stringify(d.baseline)}\n    candidate: ${JSON.stringify(d.candidate)}`,
    );
  for (const i of invariants) console.log(`  INVARIANT ${i}`);
  if (expected === 0) return 2;
  return differences.length || invariants.length ? 1 : 0;
}
