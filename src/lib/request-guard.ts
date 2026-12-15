import "server-only";

import type { DeploymentPolicy } from "./deployment";
import { withTimeout } from "./timeout";

/**
 * Request-boundary checks for first-party JSON endpoints. Reusable by any
 * future endpoint that needs the Contact form's controls.
 */

/** Exactly `application/json`, optionally `; charset=utf-8`. Nothing else. */
export function isJsonMediaType(value: string | null): boolean {
  if (!value) return false;
  const [type, ...params] = value.split(";").map((part) => part.trim().toLowerCase());
  if (type !== "application/json") return false;
  return params.every((param) => {
    if (!param) return true;
    const [key, raw] = param.split("=").map((s) => s.trim());
    const v = raw?.replace(/^"(.*)"$/, "$1");
    return key === "charset" && (v === "utf-8" || v === "utf8");
  });
}

/**
 * Origins this deployment serves pages from, from trusted configuration only
 * (never the Host or X-Forwarded-Host header).
 */
export function trustedOrigins(
  policy: Pick<DeploymentPolicy, "tier">,
  env: Readonly<Record<string, string | undefined>> = process.env,
): string[] {
  const origins = new Set<string>();
  const add = (value: string | undefined, assumeHttps = false) => {
    const raw = value?.trim();
    if (!raw) return;
    try {
      origins.add(
        new URL(assumeHttps && !raw.includes("://") ? `https://${raw}` : raw).origin,
      );
    } catch {
      // ignore malformed configuration
    }
  };
  add(env.NEXT_PUBLIC_SITE_URL);
  add(env.VERCEL_PROJECT_PRODUCTION_URL, true);
  if (policy.tier !== "production") {
    add(env.VERCEL_URL, true);
    add(env.VERCEL_BRANCH_URL, true);
  }
  return [...origins];
}

const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

export type BoundaryDecision = "allowed" | "cross-site" | "missing";

/**
 * Browser request boundary (CSRF-style abuse from other sites):
 *  1. `Sec-Fetch-Site` present (all current browsers): must be "same-origin".
 *     Browsers set it; a web page cannot forge it.
 *  2. Otherwise `Origin` (older browsers always send it on POST): must be a
 *     trusted origin (plus loopback http origins on local/CI).
 *  3. Neither header: rejected — no supported browser omits both on a
 *     same-origin fetch POST.
 * Non-browser clients can send any headers; this is not an abuse control (rate
 * limits and Turnstile are), and the endpoint sends no CORS headers.
 */
export function checkBrowserBoundary(
  headers: Headers,
  policy: Pick<DeploymentPolicy, "tier">,
  env: Readonly<Record<string, string | undefined>> = process.env,
): BoundaryDecision {
  const site = headers.get("sec-fetch-site");
  if (site) return site.trim().toLowerCase() === "same-origin" ? "allowed" : "cross-site";
  const origin = headers.get("origin")?.trim().toLowerCase();
  if (!origin) return "missing";
  if (trustedOrigins(policy, env).includes(origin)) return "allowed";
  if ((policy.tier === "local" || policy.tier === "ci") && LOCAL_ORIGIN.test(origin)) {
    return "allowed";
  }
  return "cross-site";
}

export type BodyResult =
  { ok: true; text: string } | { ok: false; reason: "too_large" | "unreadable" };

/**
 * Read a request body as UTF-8 text, enforcing `maxBytes` on the BYTES
 * actually received (a missing or false Content-Length cannot bypass it),
 * stopping as soon as the limit is crossed, and failing on invalid UTF-8,
 * read errors, aborted uploads, or a stalled stream.
 */
export async function readBoundedText(
  request: Request,
  maxBytes: number,
  deadlineMs = 10_000,
): Promise<BodyResult> {
  const declared = request.headers.get("content-length");
  if (declared !== null) {
    const trimmed = declared.trim();
    if (!/^\d{1,15}$/.test(trimmed)) return { ok: false, reason: "unreadable" };
    if (Number(trimmed) > maxBytes) return { ok: false, reason: "too_large" };
  }
  if (!request.body) return { ok: true, text: "" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  const drain = async (): Promise<"done" | "too_large"> => {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return "done";
      total += value.byteLength;
      if (total > maxBytes) return "too_large";
      chunks.push(value);
    }
  };

  let result: "done" | "too_large";
  try {
    result = await withTimeout(drain(), deadlineMs);
  } catch {
    await reader.cancel().catch(() => {});
    return { ok: false, reason: "unreadable" };
  }
  if (result === "too_large") {
    await reader.cancel().catch(() => {});
    return { ok: false, reason: "too_large" };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}
