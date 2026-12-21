/**
 * Controlled environment shared by the local browser test (scripts/e2e/) and
 * the baseline-vs-candidate parity tools (scripts/parity/, visual-qa compare).
 *
 * Every provider and deployment-identity variable is set explicitly (blank or
 * synthetic). Next.js never overrides variables that are already present, so
 * neither the shell nor a .env.local file can enable real email, production
 * Redis, live widgets, or a hosted identity.
 */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** Variables that must never be inherited from the shell or .env.local. */
export const CONTROLLED = [
  "VERCEL",
  "VERCEL_ENV",
  "VERCEL_TARGET_ENV",
  "VERCEL_REGION",
  "VERCEL_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "VERCEL_PROJECT_ID",
  "DEPLOYMENT_ENV",
  "CI",
  "RESEND_API_KEY",
  "RESEND_BASE_URL",
  "DEV_EMAIL_OVERRIDE",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "RATE_LIMIT_SALT",
];

/** Browser-side stand-in for Cloudflare's Turnstile script. */
export const TURNSTILE_STUB = `
  window.__turnstileRenders = [];
  window.turnstile = {
    render(el, opts) {
      window.__turnstileRenders.push({ action: opts.action, sitekey: opts.sitekey });
      const box = document.createElement("div");
      box.textContent = "verification stub";
      el.appendChild(box);
      window.__turnstileOpts = opts;
      setTimeout(() => (window.__tokensIssued = (window.__tokensIssued || 0) + 1, opts.callback("e2e-token-" + Math.random().toString(36).slice(2))), 30);
      return "w" + window.__turnstileRenders.length;
    },
    reset() {
      const opts = window.__turnstileOpts;
      if (opts) setTimeout(() => (window.__tokensIssued = (window.__tokensIssued || 0) + 1, opts.callback("e2e-token-" + Math.random().toString(36).slice(2))), 30);
    },
    remove() {},
  };
`;

export const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";
export const EGRESS_GUARD = path.join(HERE, "..", "e2e", "egress-guard.mjs");

/** Synthetic canonical origin: lets one build serve indexable and noindex hosts. */
export const PARITY_SITE_URL = "https://www.clarkspine.example";
export const PARITY_CANONICAL_HOST = "www.clarkspine.example";
export const PARITY_DIST = ".next-parity";

/**
 * Environment for building and serving one side of a parity comparison.
 * Build and start must use the same values (NEXT_PUBLIC_* is inlined).
 */
export function parityEnv({ egressLog, alohaLive = false } = {}) {
  const env = { ...process.env };
  for (const name of CONTROLLED) env[name] = "";
  Object.assign(env, {
    NODE_ENV: "production",
    NEXT_DIST_DIR: PARITY_DIST,
    NEXT_TELEMETRY_DISABLED: "1",
    NEXT_PUBLIC_SITE_URL: PARITY_SITE_URL,
    EMAIL_DELIVERY: "capture",
    EMAIL_CAPTURE_DIR: "artifacts/parity/email-capture",
    INQUIRY_FROM_EMAIL: "website@clinic.example",
    INQUIRY_OWNER_EMAIL: "office@clinic.example",
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "parity-synthetic-site-key",
    TURNSTILE_SECRET_KEY: "parity-synthetic-secret-not-a-dummy-key",
    TURNSTILE_ALLOWED_HOSTNAMES: "127.0.0.1",
    ALOHA_WIDGETS: alohaLive ? "live" : "stub",
  });
  if (egressLog) {
    env.E2E_EGRESS_LOG = egressLog;
    env.E2E_SITEVERIFY_HOSTNAME = "127.0.0.1";
    env.NODE_OPTIONS =
      `${process.env.NODE_OPTIONS ?? ""} --import ${pathToFileURL(EGRESS_GUARD).href}`.trim();
  }
  return env;
}
