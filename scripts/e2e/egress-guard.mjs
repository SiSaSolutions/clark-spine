/**
 * Server-side egress guard for the local browser/API test (preloaded into
 * `next start` with `node --import`). Browser request interception cannot see
 * what the SERVER sends, so this runs inside the server process:
 *
 *  - Loopback requests pass through.
 *  - Cloudflare siteverify is answered locally with a synthetic verdict
 *    shaped like a real-key response (hostname + action), so the app's full
 *    hostname/action enforcement runs. No request reaches Cloudflare.
 *  - EVERY other outbound request (fetch, http/https) is refused and appended
 *    to E2E_EGRESS_LOG as JSON lines. The test fails if the log is non-empty.
 *
 * Test-only; it is never imported by the application.
 */
import { appendFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";

const LOG = process.env.E2E_EGRESS_LOG;
const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const VERDICT = {
  success: true,
  hostname: process.env.E2E_SITEVERIFY_HOSTNAME || "127.0.0.1",
  action: process.env.E2E_SITEVERIFY_ACTION || "contact",
  challenge_ts: new Date().toISOString(),
};

function record(kind, target) {
  const line = JSON.stringify({ kind, target, at: new Date().toISOString() });
  if (LOG) appendFileSync(LOG, `${line}\n`);
}

function isLoopback(hostname) {
  return ["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname);
}

const realFetch = globalThis.fetch;
globalThis.fetch = async function guardedFetch(input, init) {
  const url = new URL(
    typeof input === "string" || input instanceof URL ? input : input.url,
  );
  if (isLoopback(url.hostname)) return realFetch(input, init);
  if (`${url.origin}${url.pathname}` === SITEVERIFY) {
    record("siteverify-stubbed", url.origin);
    return new Response(JSON.stringify(VERDICT), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }
  record("blocked-fetch", `${url.origin}${url.pathname}`);
  throw new TypeError(`e2e egress guard: blocked ${url.origin}`);
};

for (const [name, mod] of [
  ["http", http],
  ["https", https],
]) {
  for (const method of ["request", "get"]) {
    const original = mod[method];
    mod[method] = function guardedRequest(...args) {
      const first = args[0];
      const host =
        typeof first === "string" || first instanceof URL
          ? new URL(first).hostname
          : (first?.hostname ?? first?.host ?? "localhost");
      if (!isLoopback(String(host).replace(/:\d+$/, ""))) {
        record(`blocked-${name}`, String(host));
        throw new Error(`e2e egress guard: blocked ${name} request to ${host}`);
      }
      return original.apply(this, args);
    };
  }
}
