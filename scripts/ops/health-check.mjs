#!/usr/bin/env node
/**
 * Read-only production health check (scheduled by
 * .github/workflows/production-health.yml; also runnable by hand).
 *
 * Detects configuration drift that tests cannot see — a Contact form that has
 * silently switched to its phone fallback (missing/contradictory Vercel
 * settings), lost security headers, a stale CSP nonce (lost dynamic
 * rendering), or an API that changed its method handling.
 *
 * It only sends GET/OPTIONS requests. It never submits the form, never calls
 * Aloha, and needs no secrets.
 *
 * Usage: PRODUCTION_URL=https://clark-spine.vercel.app node scripts/ops/health-check.mjs
 */
import { appendFileSync } from "node:fs";

const BASE = (process.env.PRODUCTION_URL || "").replace(/\/+$/, "");
if (!/^https:\/\/[a-z0-9.-]+$/i.test(BASE)) {
  console.error("Set PRODUCTION_URL to the https origin to check (no path).");
  process.exit(2);
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? "✓" : "✗"} ${name}${!ok && detail ? ` — ${detail}` : ""}`);
};

async function get(path, init = {}) {
  const response = await fetch(`${BASE}${path}`, {
    redirect: "manual",
    headers: { "user-agent": "clark-spine-health-check (read-only)" },
    signal: AbortSignal.timeout(20_000),
    ...init,
  });
  return { response, body: init.method === "OPTIONS" ? "" : await response.text() };
}

function csp(response) {
  const header = response.headers.get("content-security-policy") ?? "";
  const directives = Object.fromEntries(
    header
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter((p) => p[0])
      .map(([k, ...v]) => [k, v]),
  );
  const script = directives["script-src"] ?? [];
  const nonce = script.find((v) => v.startsWith("'nonce-"))?.slice(7, -1);
  return { directives, script, nonce };
}

async function page(path) {
  const first = await get(path);
  const r = first.response;
  check(`${path}: HTTP 200`, r.status === 200, `got ${r.status}`);
  check(
    `${path}: Contact form available (not the phone fallback)`,
    first.body.includes('data-contact-form="ready"') &&
      !first.body.includes('data-contact-form="unavailable"'),
    "form marker missing — check the [alert] contact_form_disabled log line in Vercel",
  );
  const policy = csp(r);
  check(
    `${path}: CSP nonce + strict-dynamic, no unsafe-*/wildcards in script-src`,
    policy.nonce &&
      policy.script.includes("'strict-dynamic'") &&
      !policy.script.some((v) => v.includes("unsafe") || v.includes("*")) &&
      (policy.directives["frame-ancestors"] ?? []).join(" ") === "'none'",
  );
  check(
    `${path}: page scripts carry the response nonce`,
    first.body.includes(`nonce="${policy.nonce}"`),
  );
  const second = await get(path);
  const again = csp(second.response).nonce;
  check(`${path}: nonce is fresh per request`, again && again !== policy.nonce);
  check(
    `${path}: HSTS, X-Frame-Options DENY, nosniff`,
    (r.headers.get("strict-transport-security") ?? "").includes("max-age=") &&
      r.headers.get("x-frame-options") === "DENY" &&
      r.headers.get("x-content-type-options") === "nosniff",
  );
}

async function main() {
  try {
    await page("/en/contact");
    await page("/es/contact");

    const { response: get405 } = await get("/api/inquiry");
    check(
      "/api/inquiry: GET → 405, Allow: POST, no-store",
      get405.status === 405 &&
        get405.headers.get("allow") === "POST" &&
        get405.headers.get("cache-control") === "no-store",
      `got ${get405.status}`,
    );
    const { response: preflight } = await get("/api/inquiry", {
      method: "OPTIONS",
      headers: {
        origin: "https://example.com",
        "access-control-request-method": "POST",
        "user-agent": "clark-spine-health-check (read-only)",
      },
    });
    check(
      "/api/inquiry: no CORS grant to other origins",
      !preflight.headers.get("access-control-allow-origin"),
    );
  } catch (error) {
    check(
      "health check completed",
      false,
      error instanceof Error ? error.message : String(error),
    );
  }

  const failed = results.filter((r) => !r.ok);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `## Production health: ${BASE}\n\n${results
        .map(
          (r) =>
            `- ${r.ok ? "✅" : "❌"} ${r.name}${!r.ok && r.detail ? ` — ${r.detail}` : ""}`,
        )
        .join("\n")}\n`,
    );
  }
  console.log(
    `\n${results.length - failed.length}/${results.length} checks passed for ${BASE}`,
  );
  process.exit(failed.length ? 1 : 0);
}

main();
