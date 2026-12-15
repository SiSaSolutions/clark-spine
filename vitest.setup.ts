import "@testing-library/jest-dom/vitest";

import { afterEach } from "vitest";

/**
 * Test isolation for providers and deployment identity.
 *
 * 1. Inherited configuration is removed, so a developer's shell or CI
 *    environment can never give a test real credentials, a hosted identity,
 *    or a live delivery mode. (Vitest does not load .env.local into
 *    process.env; this also covers variables exported in the shell.)
 * 2. `fetch` is replaced by a guard that refuses every request. Tests that
 *    exercise a provider stub `fetch` explicitly (vi.stubGlobal); restoring
 *    globals returns to this guard, not to the real network. Any request that
 *    reaches the guard fails the test — even if the code under test swallowed
 *    the error — so unexpected provider egress cannot pass silently.
 */
const INHERITED = [
  "RESEND_API_KEY",
  "RESEND_BASE_URL",
  "INQUIRY_FROM_EMAIL",
  "INQUIRY_OWNER_EMAIL",
  "DEV_EMAIL_OVERRIDE",
  "EMAIL_DELIVERY",
  "EMAIL_CAPTURE_DIR",
  "TURNSTILE_SECRET_KEY",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_ALLOWED_HOSTNAMES",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "RATE_LIMIT_SALT",
  "DEPLOYMENT_ENV",
  "ALOHA_WIDGETS",
  "VERCEL",
  "VERCEL_ENV",
  "VERCEL_TARGET_ENV",
  "VERCEL_REGION",
  "VERCEL_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
  "VERCEL_PROJECT_ID",
  "CI",
];
for (const name of INHERITED) delete process.env[name];

const unexpectedRequests: string[] = [];

function describeRequest(input: unknown): string {
  try {
    const url =
      typeof input === "string"
        ? new URL(input)
        : input instanceof URL
          ? input
          : new URL((input as Request).url);
    return `${url.origin}${url.pathname}`;
  } catch {
    return String(input);
  }
}

globalThis.fetch = (async (input: unknown) => {
  const target = describeRequest(input);
  unexpectedRequests.push(target);
  throw new Error(`Blocked unexpected network request in a test: ${target}`);
}) as typeof fetch;

afterEach(() => {
  if (unexpectedRequests.length > 0) {
    const list = unexpectedRequests.splice(0).join(", ");
    throw new Error(`Unexpected network request(s) during test: ${list}`);
  }
});
